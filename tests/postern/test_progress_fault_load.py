"""Deliberate serving/cleanup regressions must prevent a successful probe report."""
import json
import time
import threading
from types import SimpleNamespace

import psutil
import pytest

from postern.auth import Refusal
from postern import service as service_module
from scripts import progress_fault_load as probe


@pytest.fixture(autouse=True)
def isolated_guard(monkeypatch):
    """A real probe runs alone on a quiet host, and its guard protects that host. Here the probe shares pytest's
    process and the CI runner: count only the memory it adds, and read the host as idle, unless a test sets
    its own reading. The guard itself is unchanged."""
    baseline = psutil.Process().memory_info().rss

    class ProbeProcess(psutil.Process):
        def memory_info(self):
            info = super().memory_info()
            return info._replace(rss=max(0, info.rss - baseline))

    monkeypatch.setattr(probe.psutil, 'Process', ProbeProcess)
    monkeypatch.setattr(probe.psutil, 'cpu_percent', lambda *args, **kwargs: 0.)


@pytest.mark.parametrize('pending_summary', [False, True])
def test_export_pause_with_existing_batch_can_recover(tmp_path, monkeypatch, pending_summary):
    original = probe.Running.call
    injected = False
    def call(app, coroutine, timeout=15):
        nonlocal injected
        is_pause = coroutine.__qualname__.endswith('pause_export_loop')
        result = original(app, coroutine, timeout)
        if is_pause and not injected:
            injected = True
            for _ in range(10):
                remaining = app.service.db.read(lambda db: db.execute(
                    'SELECT (SELECT count(*) FROM events WHERE batch_id IS NULL)+'
                    '(SELECT count(*) FROM batches WHERE confirmed_at IS NULL OR summary_confirmed=0)').fetchone()[0])
                if not remaining:
                    break
                original(app, app.service.export())
            assert not remaining
            app.service.db.submit(lambda db: probe.event(db, 'prior_batch', detail={'synthetic': True})).result(5)
            name = 'append_summary' if pending_summary else 'put_file'
            saved = getattr(app.service.store, name)
            def failed(*args, **kwargs):
                raise OSError('injected pre-import pending batch')
            setattr(app.service.store, name, failed)
            try:
                with pytest.raises(OSError):
                    original(app, app.service.export())
            finally:
                setattr(app.service.store, name, saved)
            assert app.service.db.read(lambda db: db.execute(
                'SELECT count(*) FROM batches WHERE confirmed_at IS NULL OR summary_confirmed=0').fetchone()[0]) == 1
        return result
    monkeypatch.setattr(probe.Running, 'call', call)
    report = probe.run(tmp_path/'pending-batch')
    assert injected and report['status'] == 'completed'


def test_reader_page_in_flight_across_the_media_window_cannot_requeue_the_item(tmp_path, monkeypatch):
    """A reader page that meets the injected missing derivative may finish its re-queue after the probe has
    restored the page and marked it ready. Force that order: hold the reader's re-queue until the restore."""
    apps, reader_hit, held = [], threading.Event(), []
    original_start, original_get, original_write = probe.Running.start, probe.httpx.Client.get, service_module.Service.write
    def start(app):
        apps.append(app)
        return original_start(app)
    def in_media_window():
        return bool(apps) and getattr(apps[0].service.__dict__.get('composite'), '__name__', '') == 'missing'
    def get(client, url, **kwargs):
        if (threading.current_thread() is threading.main_thread() and str(url).endswith('/page/0.jpg')
                and in_media_window()):
            assert reader_hit.wait(5), 'No reader page met the injected missing derivative'
        return original_get(client, url, **kwargs)
    async def write(service, operation, timings=None):
        code = getattr(operation, '__code__', None)
        if code and "UPDATE items SET derive_status='queued' WHERE id=? AND derive_status='ready'" in code.co_consts \
                and not held:
            held.append(True)
            reader_hit.set()
            def restored():
                deadline = time.monotonic()+5
                while in_media_window() and time.monotonic() < deadline:
                    time.sleep(.01)  # gstack-timing-ok: poll for the probe's restore of the missing derivative.
                # Give a restore that marks the item ready at once (the race) up to one second to commit.
                deadline = time.monotonic()+1
                while time.monotonic() < deadline and service.db.read(lambda db: db.execute(
                        'SELECT derive_status FROM items WHERE id=?', (probe.capacity.PDF,)).fetchone()[0]) != 'ready':
                    time.sleep(.01)  # gstack-timing-ok: poll for the ready mark the reader's re-queue must not undo.
            await probe.asyncio.to_thread(restored)
        return await original_write(service, operation, timings)
    monkeypatch.setattr(probe.Running, 'start', start)
    monkeypatch.setattr(probe.httpx.Client, 'get', get)
    monkeypatch.setattr(service_module.Service, 'write', write)
    output = tmp_path/'media-window'
    try:
        report = probe.run(output)
    except AssertionError:
        report = json.loads((output/'report.json').read_text())
    assert held, 'The forced interleaving did not happen'
    assert report['status'] == 'completed', (report['failures'], report.get('reader_errors'))
    assert report['requests']['expected_media_refusals'] >= 2


@pytest.mark.parametrize('tamper', [None, {'audit': 'unavailable'}, {'storage': 'low'}])
def test_historical_import_backup_delay_during_export_fault_is_expected(tmp_path, monkeypatch, tamper):
    observed = threading.Event()
    original_get, original_call = probe.httpx.Client.get, probe.Running.call
    states = []
    def get(client, url, **kwargs):
        response = original_get(client, url, **kwargs)
        if str(url).startswith('http://127.0.0.1:') and str(url).endswith('/health'):
            if tamper and response.json().get('backup') == 'delayed':
                response = probe.httpx.Response(200, json={**response.json(), **tamper}, request=response.request)
            states.append(response.json())
            if response.json().get('backup') == 'delayed':
                observed.set()
        return response
    def call(app, coroutine, timeout=15):
        try:
            return original_call(app, coroutine, timeout)
        except OSError:
            assert observed.wait(8), 'Expected a health observation while the export remains failed'
            raise
    monkeypatch.setattr(probe.httpx.Client, 'get', get)
    monkeypatch.setattr(probe.Running, 'call', call)
    output = tmp_path/'historical-backup'
    if tamper is None:
        assert probe.run(output)['status'] == 'completed'
        assert {**probe.capacity.HEALTH, 'backup': 'delayed'} in states
    else:
        with pytest.raises(AssertionError):
            probe.run(output)
        report = json.loads((output/'report.json').read_text())
        assert report['status'] == 'failed' and 'health contract' in report['failures']


def test_backup_delay_outside_import_export_window_fails(tmp_path, monkeypatch):
    original = probe.httpx.Client.get
    def delayed(client, url, **kwargs):
        response = original(client, url, **kwargs)
        if str(url).startswith('http://127.0.0.1:') and str(url).endswith('/health'):
            return probe.httpx.Response(200, json={**response.json(), 'backup': 'delayed'}, request=response.request)
        return response
    monkeypatch.setattr(probe.httpx.Client, 'get', delayed)
    output = tmp_path/'unexpected-backup'
    with pytest.raises(AssertionError):
        probe.run(output)
    report = json.loads((output/'report.json').read_text())
    assert report['status'] == 'failed' and 'health contract' in report['failures'], report.get('reader_errors')


def test_final_disclosure_bypass_fails_the_sustained_probe(tmp_path, monkeypatch):
    original = service_module.Service.execute
    async def bypass(service, *args, **kwargs):
        try:
            return await original(service, *args, **kwargs)
        except Refusal:
            if kwargs.get('event_name') == 'training_progress_viewed':
                return None
            raise
    monkeypatch.setattr(service_module.Service, 'execute', bypass)
    output = tmp_path/'refusal'
    with pytest.raises(AssertionError):
        probe.run(output)
    report = json.loads((output/'report.json').read_text())
    assert report['status'] == 'failed'
    assert [phase['phase'] for phase in report['phases']] == ['normal']


def test_acknowledged_but_unwritten_page_fails_the_sustained_probe(tmp_path, monkeypatch):
    original = service_module.event
    def missing(db, kind, *args, **kwargs):
        if kind == 'page_served':
            return 'synthetic-unwritten-page'
        return original(db, kind, *args, **kwargs)
    monkeypatch.setattr(service_module, 'event', missing)
    output = tmp_path/'missing'
    with pytest.raises(AssertionError):
        probe.run(output)
    report = json.loads((output/'report.json').read_text())
    assert report['status'] == 'failed'
    assert [phase['phase'] for phase in report['phases']] == ['normal', 'role', 'revoke', 'consent', 'quiz', 'media', 'export']


def test_final_cleanup_failure_cannot_leave_success_receipt(tmp_path, monkeypatch):
    original = probe.Running.close
    closed = []
    def broken(app):
        original(app)
        closed.append(app)
        if len(closed) == 2:
            raise RuntimeError('injected final cleanup failure')
    monkeypatch.setattr(probe.Running, 'close', broken)
    output = tmp_path/'cleanup'
    with pytest.raises(RuntimeError, match='cleanup failed'):
        probe.run(output)
    report = json.loads((output/'report.json').read_text())
    assert report['status'] == 'failed' and report['cleanup_errors'] == ['RuntimeError']
    assert len(closed) == 2
    assert all(not app.thread.is_alive() and not app.service.db.thread.is_alive() for app in closed)


def test_sustained_cpu_guard_fails_the_fault_probe(tmp_path, monkeypatch):
    monkeypatch.setattr(probe.psutil, 'cpu_percent', lambda *args, **kwargs: 100.)
    output = tmp_path/'cpu'
    with pytest.raises(AssertionError):
        probe.run(output)
    report = json.loads((output/'report.json').read_text())
    assert report['status'] == 'failed'
    assert 'host CPU exceeded70% for five seconds' in report['failures'], report.get('reader_errors')


def test_wrong_reader_progress_after_rollback_fails(tmp_path, monkeypatch):
    monkeypatch.setenv('POSTERN_PROGRESS_BACKEND', 'rust')
    pytest.importorskip('postern_progress_native')
    original = service_module.annotate
    def broken(db, posts, email):
        result = original(db, posts, email)
        if probe.progress_backend.selected() == 'python':
            for post in result:
                for item in post['items']:
                    item['progress']['opened_pages'] = []
        return result
    monkeypatch.setattr(service_module, 'annotate', broken)
    output = tmp_path/'rollback'
    with pytest.raises(AssertionError):
        probe.run(output)
    assert json.loads((output/'report.json').read_text())['status'] == 'failed'


def test_rollback_start_failure_keeps_cleanup_ownership(tmp_path, monkeypatch):
    original = probe.Running.start
    started = []
    def broken(app):
        started.append(app)
        original(app)
        if len(started) == 2:
            raise RuntimeError('injected rollback start failure')
        return app
    monkeypatch.setattr(probe.Running, 'start', broken)
    output = tmp_path/'startup'
    with pytest.raises(RuntimeError, match='injected rollback start failure'):
        probe.run(output)
    report = json.loads((output/'report.json').read_text())
    assert report['status'] == 'failed' and report['phase'] == 'rollback-start'
    assert len(started) == 2
    assert all(not app.thread.is_alive() and not app.service.db.thread.is_alive() for app in started)


def test_late_successful_health_response_fails(tmp_path, monkeypatch):
    original = probe.httpx.Client.get
    def delayed(client, url, **kwargs):
        if str(url).startswith('http://127.0.0.1:') and str(url).endswith('/health'):
            time.sleep(2.05)  # gstack-timing-ok: exceed the unchanged two-second wall-health deadline with a successful response.
        return original(client, url, **kwargs)
    monkeypatch.setattr(probe.httpx.Client, 'get', delayed)
    output = tmp_path/'health'
    with pytest.raises(AssertionError):
        probe.run(output)
    report = json.loads((output/'report.json').read_text())
    assert report['status'] == 'failed' and 'health contract' in report['failures']
    assert any(sample.get('health_ms', 0) > 2000 for sample in report['guard_samples'])


def test_rollback_memory_breach_fails(tmp_path, monkeypatch):
    original_start = probe.Running.start
    original_memory = probe.psutil.virtual_memory
    starts = []
    sampled = threading.Event()
    def memory():
        if len(starts) != 2:
            return original_memory()
        sampled.set()
        return SimpleNamespace(available=512*1024**2)
    def start(app):
        starts.append(app)
        original_start(app)
        if len(starts) == 2:
            # Wait until the guard has read the injected rollback-only breach. A fixed pause of one sampling
            # interval was not always enough on a slow runner, and the breach then went unseen.
            assert sampled.wait(30)
        return app
    monkeypatch.setattr(probe.Running, 'start', start)
    monkeypatch.setattr(probe.psutil, 'virtual_memory', memory)
    output = tmp_path/'rollback-memory'
    with pytest.raises(AssertionError):
        probe.run(output)
    report = json.loads((output/'report.json').read_text())
    assert report['status'] == 'failed' and 'memory guard' in report['failures']
    assert all(not app.thread.is_alive() and not app.service.db.thread.is_alive() for app in starts)
