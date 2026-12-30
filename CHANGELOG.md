# Changelog

## 0.32.1 — Admin content workflows (2026-12-29)

- Admin opens on a searchable post list. Categories, people and access, and service health each have a dedicated section.
- Administrators can start a new revision from a published post and preview prepared draft videos with the authenticated, watermarked player.

## 0.32.0 — Show an optional open pilot on the status page (2026-12-06)

### Added

- The status page can list an open pilot below the Office rows. Set `PILOT_WEBSITE_URL`, `PILOT_ACCOUNTS_HEALTH_URL` and `PILOT_API_HEALTH_URL` on the status Worker, and the page checks the pilot's website, sign-in and content service every minute and shows its machine, memory guard and backup from the pilot's heartbeat. The sign-in check passes only on `{"status":"ok"}` and the content check only on `{"ready":true}`. Pilot rows never decide overall availability. Without `PILOT_WEBSITE_URL` the page lists only the Office rows, and recent changes list only the services the page shows.
- The pilot sends its heartbeat to its own endpoint, `/api/pilot/heartbeat`, with its own secret, `PILOT_HEARTBEAT_TOKEN`. Each endpoint accepts only its own IDs, so neither secret can change the other's rows. The pilot endpoint refuses every request while the pilot is off, its secret is unset, or its secret is the same as the Office one.
- The heartbeat sender accepts `fresh/<minutes>m/<absolute path>` targets for a backup stamp file. The target reads operational while the file changed within that many minutes and outage once it is older. It reads unknown when the file is missing, unreadable or dated in the future. Paths with empty, `.` or `..` parts are refused. The sender also accepts the pilot's three IDs in place of the Office set, and `docs/runbooks/status.md` describes the pilot setup.
- `docs/designs/positioning-and-launch-copy.md` has launch-day versions of every "sign-up is closed" line, for the day the open pilot opens.

### Fixed

- A Linux host whose environment was made from a uv-managed interpreter can run conversions. uv records that interpreter in the environment through a link, and the sandbox mounted only the folder the link resolves to, so the converter found no standard library and the install preflight's sandbox rows failed. The sandbox now also mounts the base interpreter under the name the environment records, and only when that name resolves to the same folder.

### Upgrade

- Restart the API to apply the Linux sandbox fix; macOS conversions are unchanged. The database, the Python dependencies and the native wheel are unchanged, so a rollback to 0.31.1 needs no restore.
- Deploy the status Worker to update the page. Until the pilot settings and `PILOT_HEARTBEAT_TOKEN` are set, the only visible change is the notice sentence; the Office heartbeat, its secret and its rows are unchanged.

## 0.31.1 — Finish conversions on btrfs hosts (2026-11-29)

### Fixed

- Attachments converted on a Linux host whose data folder is on btrfs now reach the derivative cache. A folder descriptor may not list entries created after it was opened, and btrfs does not list them on kernels that pin a folder's listing when it is opened. The converter's outputs were listed through a descriptor opened before the job wrote them, so nothing was moved, the item was marked ready with no pages, and every page request queued it again. Postern now lists every held folder through a new descriptor for the same folder, including staging cleanup, so a failed job no longer leaves converted pages in staging.
- An item is no longer marked ready unless its cache folder holds exactly the files its manifest promises (every page and the thumbnail, or the video). Anything else is a converter fault: it leaves no partial derivative and marks the attachment failed with the retry message. Nothing retries a failed attachment automatically; an admin retries it or uploads it again.
- The opt-in file viewer for private Posterns opens documents and videos again. It read the resource details in a shape the service had never sent, so every open was refused; a malformed reply now reports an incomplete response instead of an access message.
- When the browser blocks the clipboard, the copy buttons for a post link, the page link on the in-app-browser screen and a report's unopened readers now show the text in a box to select and copy by hand, as the invitation code button does. That box no longer disappears when the click lands just after the button appears. The message for a file that cannot be opened no longer claims that access changed.

### Upgrade

- Restart the API to apply. Items stuck between ready and preparing convert again on the next page view or video request, or at restart if they were left queued. The database, Python dependencies and native wheel version are unchanged.
- 0.31.0 was merged but never published as a release; this release includes it.
- On a btrfs host that ran an earlier version, failed jobs may have left converted output under `staging/derive-*`. With the API stopped, remove those `derive-*` folders once. Keep the rest of `staging/`: it holds uploaded originals that may not be in Drive yet.

## 0.31.0 — Read protected content in private Posterns (2026-11-19)

### Added

- Open protected document pages and videos from the native resource catalog when an operator explicitly enables the content service and browser reader. Document pages are stamped for the current reader; video displays a viewer label and uses short-lived media tickets. Requests recheck current access, record required audits and refuse missing or changed content. Originals are not exposed.
- Connect explicitly bound native training resources to existing progress, quizzes and certificates. Both the native and legacy sessions must authorize the same bound person. Retrying a quiz submission or certificate-name change with its original operation ID does not repeat a committed effect. Native document and video reading does not grant legacy learning credit.
- Run the isolated native-content acceptance command with owned synthetic databases and real sandboxed conversion. It verifies the complete test inventory and unchanged source, rejects incomplete results, and stops its child processes when interrupted. See the [native content runbook](docs/runbooks/native-content.md) for setup, contracts and recovery limits.

### Upgrade

- Existing installations keep their current entrypoint and behavior. Native content requires explicit capability wiring, a restricted PostgreSQL runtime role, core migrations through `010`, private object storage and an appropriate content policy. The browser feature is off by default. This release does not enable hosted accounts, migrate production data or provide the native training interface.
- Preserve PostgreSQL, object inventories and bound training databases together before enabling the adapter. Restore into quarantine and reconcile later revocations before reopening a space. Per-Postern encryption, a persistent pilot and real-owner acceptance remain separate rollout work. The existing Python dependencies and optional Rust wheel version are unchanged.

## 0.30.2 — Honor the configured client-address trust policy (2026-11-17)

### Fixed

- The running API now leaves forwarded client addresses to Postern's explicit `trust_loopback_proxy` policy. Uvicorn previously rewrote the socket peer before that policy ran, accepting forwarded addresses even with trust disabled and bypassing validation of malformed addresses with trust enabled. With trust disabled, Postern records the socket peer. With trust enabled, a loopback proxy must supply one valid IP address; missing, malformed or multiple addresses are refused before sign-in creates a session or audit event.

### Upgrade

- Restart the API to apply. A host behind a verified proxy must set `trust_loopback_proxy: true` to record the original client address; leaving it false records the loopback peer. Follow the [proxy setup](ops/postern/README.md#proxy-and-https-ingress) before enabling trust: the proxy must replace client-supplied forwarding headers with one verified address. The checked-in Caddyfile already does this. Custom proxies that send a chain of addresses must be adjusted before upgrading.
- The database, Python dependencies and native wheel version (0.2.0) are unchanged. Rolling back needs no database restore; preserve current data and remember that older code has the forwarding-header bug.

## 0.30.1 — Keep returning to Python when the Linux watchdog cannot read the API service (2026-11-14)

### Fixed

- A Rust API that breached its memory, CPU or parity limits now still returns to Python when the Linux watchdog can no longer read the API service's environment. Before, a fallback waiting to write Python dropped to alert-only as soon as the unit lookup expired or the unit gained an environment file, so a breaching Rust API kept serving. The watchdog now keeps writing Python and restarts the verified API, within the existing limit of three restarts, and keeps retrying a failed write. A health fallback whose write failed keeps retrying the same way while health keeps failing. A confirmed backend setting in the unit, or a live API whose record says its backend came from the environment, still cancels the pending write and stays alert-only.
- Never restart the API when its unit is not loaded (masked or not found, for example) or misnamed, or was when the lookup expired, because systemd may not start it again. The watchdog writes Python and the alert says to restart the API by hand.

### Upgrade

- Restart the watchdog to apply; the API needs no restart. macOS behavior, alert subjects, the selection file and the guard heartbeat are unchanged. The database, the Python dependencies and the native wheel (0.2.0) are unchanged, so a rollback needs no restore.

## 0.30.0 — Start a fresh macOS install on the Rust progress backend, under its watchdog (2026-11-13)

### Added

- A fresh macOS install now selects the Rust progress backend when its verified native wheel is installed, the configuration production has run since November 9. `postern.serve install` starts the API and its watchdog on Python, writes `progress-backend.json` with `rust` (owned by the account the API runs as, also under sudo) and waits up to 75 seconds for the running watchdog to check that file. Only then does it restart the API onto Rust. Without that check it removes the file and Python keeps serving. Without the wheel, or when the wheel does not load, nothing is written and Python serves. `postern.serve backend python` keeps Python, and the code default stays Python.
- See which backend an install will select in its preflight's `rust progress` line. The line fails when an existing selection would stop the next API start, such as a `rust` file without a loadable wheel or a file the API refuses, so the rollout's `install --check-only` stops before the restart.
- An install never changes an existing `progress-backend.json`, `--force` included, and keeps a selection the owner makes while it runs. Under sudo it selects nothing in a config folder the service account cannot write. A Linux install never selects a backend; select Rust there with `postern.serve backend rust` once the wheel is installed.

### Upgrade

- An upgrade does not rerun the install, so every host keeps its current selection, and a host already on Rust stays on Rust. The new preflight line runs in the rollout's `install --check-only` and fails only on a selection the API would refuse at its next start anyway. The database, the Python dependencies and the native wheel (0.2.0) are unchanged, so a rollback to 0.29.2 needs no restore and keeps any selection file an install wrote.

## 0.29.2 — See why the Linux backend guard cannot check the API service (2026-11-13)

### Fixed

- See the real reason when the Linux watchdog cannot verify the API service's environment. `postern.serve backend` now says the unit environment cannot be verified and why (the service is not loaded or is masked, `POSTERN_API_UNIT` names an invalid unit, the unit reads an `EnvironmentFile`, or `systemctl show` failed), and gives the `systemctl show` command to check it. It used to report a backend setting the operator never made. The guard stays alert-only, as before, and a live API whose own record says its backend came from the environment is still reported as that setting.
- Count a systemd service that is `refreshing` as up in the status heartbeat, like `active` and `reloading`.
- Say "Invalid agent targets" on every platform when the heartbeat's agents map is wrong; it used to say "launchd" on Linux too.
- Name Ubuntu's user-namespace restriction when it blocks the sandbox in the install preflight, and say to load the checked-in AppArmor rule.

### Upgrade

- Restart the watchdog with the API so the guard writes the new state; until then a record from the older watchdog still shows as a backend setting. macOS output and behavior are unchanged. The database, the Python dependencies and the native wheel (0.2.0) are unchanged, so a rollback to 0.29.1 needs no restore.

## 0.29.1 — Never serve a converted file that points outside its conversion job (2026-11-13)

### Fixed

- Never cache or serve a converted file that points outside its conversion job. A converted page, thumbnail or video that is a symlink, a hard link or anything other than a regular file now fails the conversion, and the cache keeps nothing from it. Converted files are moved into the cache, never copied, and checked again after the move. Serving a cached file also refuses a symlink.
- Refuse a macOS conversion whose job replaced its own output folder, for example with a link to another folder. The server now reads, lists and moves the output through the folder it created, so the other folder is never read, moved or deleted.
- Clean up after every conversion without ever following a link. The conversion's working folder used to be removed by path, and when the job left a folder it could not enter, that cleanup could follow a link swapped in on macOS and delete files in another folder. It is now removed one entry at a time through the folders the server holds open. Whatever the job leaves behind, the conversion keeps its own result or error.

### Upgrade

- Restart the API to apply. Conversions that write ordinary files behave as before. The data folder's `staging` and `derived` folders must be real folders on one volume, as they are by default. A link at `staging` now makes every conversion fail, and a move between volumes is a conversion fault. A conversion job that deliberately leaves folders the server cannot remove (for example with macOS file flags, or nested more than 64 deep) leaves its working folder in `staging`. The database, the Python dependencies and the native wheel (0.2.0) are unchanged, so a rollback to 0.29.0 needs no restore.

## 0.29.0 — Install and watch the Linux services more safely, and show them on the status page (2026-11-12)

### Added

- Show a Linux host's services on the status page. The heartbeat sender now takes `systemd/UNIT.service` targets and reads each one with `systemctl --system is-active`: active or reloading is operational, inactive, failed or a transition is an outage, and a permission error, a timeout or an unfamiliar reply is unknown. Only the four state values and the send time leave the host, macOS launchd targets work as before, and the status page itself needs no change. `docs/runbooks/status.md` gives the Linux target map and a service and timer for the sender.

### Changed

- The installer refuses to install over drop-ins it can see on disk or over a unit systemd has not reloaded. A `<unit>.d` directory or symlink in any of the five unit directories, or `NeedDaemonReload=yes`, stops `postern.serve install`, `--force` included, and the printed root command checks for those drop-in directories again before it changes anything.
- The watchdog's Rust guard treats an API unit that systemd has not loaded (missing, masked, or an invalid `POSTERN_API_UNIT`) as unknown and stays alert-only, where it used to read it as "no override". A failed `systemctl show` keeps the last answer for nine checks; the tenth expires it, sends one alert that the unit environment cannot be read, and keeps the guard alert-only until a lookup answers again.
- The converter's `manifest.json` must be a regular file. A symlink or a pipe in its place is a converter fault, found without waiting on the pipe. A preflight probe that times out inside the sandbox now names the tool.
- `docs/runbooks/linux.md` documents `POSTERN_API_UNIT` and Linux recovery (data, config and unit paths), and `docs/runbooks/release.md` shows a macOS `--native-wheel` example.

### Upgrade

- macOS services and the macOS sandbox behave as before, apart from the manifest check above. On Linux, drop-ins other than a unit's own `<unit>.d/` in the five checked directories (a type-wide `service.d/`, `system.control`, transient, generator or hyphen-prefix drop-ins) are refused only once systemd has loaded the unit, so a first install lists them before running the root command (`docs/runbooks/linux.md`, step 4), and `systemctl cat` confirms each unit afterwards. The database, the Python dependencies and the native wheel (0.2.0) are unchanged, so a rollback to 0.28.1 needs no restore.

## 0.28.1 — Check the staff list without signing in to Google every 30 seconds (2026-11-12)

### Changed

- The server checks the staff list in Google Sheets every 30 seconds, and each check used to sign in to Google from scratch. Each worker thread now keeps its Google sign-in until the credential file changes, so a check no longer repeats that exchange; that exchange was most of the server's idle CPU on the office Mac. Every call still opens a new connection to Google, and the file's 0600 permission is still checked every time.

### Upgrade

- Replacing a credential file takes effect on the next call, including a copy that keeps the file's size and time (`cp -p`). Revoking a credential in Google now stops it working when its current access token expires, at most an hour later. The database, the Python dependencies and the native wheel are unchanged, so a rollback to 0.28.0 needs no restore.

## 0.28.0 — Share a native Postern's resources with groups and members (2026-11-12)

### Added

- Owners and administrators of a native Postern can now choose who sees each resource. A new Groups and sharing page creates audience groups, adds and removes members, renames groups and archives them, which removes their members and revokes every grant to them. A resource can be shared with a group, one member or all members, for discover only or discover and view, with an optional expiry. Every change is reviewed in a confirmation that names the member, group and resource before it is sent, and a lost response can be retried without applying the change twice.
- See why a member can or cannot open a resource. Pick a member and a resource to see the member's effective access and every grant behind it, including access that comes from their role.
- Retire stale grants in audited batches of up to 500: grants that expired, lack discover, point at a draft or archived resource, or belong to an ended membership or an archived group. The records and audit history stay. Finding them follows the stale grants themselves, so a space with 100,000 usable grants previewed in about 45 ms in a local run.
- Member catalog pages stay fast when a space holds many grants that never reach the member. A page now reads only the member's own grant paths instead of checking every resource.

### Changed

- Expiry dates on native Postern pages (invitations, ownership transfers and the new grants) show in American format with Gregorian years on every device. A phone set to Thai showed Thai month names and Buddhist-era years before.

### Upgrade

- The native Postern schema gains migrations `007` and `008`. Both build indexes inside the migration transaction, so apply them in a quiet window once spaces hold data. Native Posterns are not yet deployed, and the office server, its database and the native wheel are unchanged, so a rollback to 0.27.0 needs no restore.

## 0.27.0 — Run the server on a Linux host under systemd (2026-11-12)

### Added

- Install, update and remove the server on a Debian or Ubuntu host as three system services (API, watchdog and proxy) that start at boot without a login. As the service account, `postern.serve install` renders the units and prints one root command. That command runs only the install script you reviewed, whose SHA-256 digest it carries, from a directory root owns, and it stops if a unit, a staged file or the script changed after review. `status` and `uninstall` work on Linux too, and `ops/postern/reboot-check-linux.sh` checks the services after a reboot.
- Return from Rust to Python under systemd. The watchdog reads the API unit's environment to see whether the unit sets the backend, keeps the guard alert-only when an environment file could, and rides out a failed lookup on its last answer. On Linux, the backend selection and config files reach the disk before the watchdog restarts the API.
- Build a Linux release bundle with `scripts/package_release.py --platform linux`. It carries `requirements-linux.lock`, with the same pinned versions as macOS, and the unit template, and it can include an approved native wheel. `docs/runbooks/linux.md` covers install, update, restart, fallback, rollback and uninstall.
- On Linux the preflight checks for `lsof` and `ps`, gives Caddy's own reason when it rejects the proxy configuration, and names apt packages. Private health reports that `fullfsync` has no effect there.

### Upgrade

- macOS services and the macOS sandbox are unchanged. There, too, the preflight now gives Caddy's reason when it rejects the proxy configuration, and a macOS bundle can carry an approved native wheel with `--native-wheel`. A Linux host needs Caddy 2.8 or later from the Caddy project's repository, because Debian's own package is too old. Before a Linux host serves staff, rehearse it on that host with a real reboot, journald and public ingress; a disposable Debian 13 systemd container passed install, restart, boot, update, uninstall and the Rust-to-Python fallback.

## 0.26.0 — Convert uploads on Linux inside bubblewrap (2026-11-12)

### Added

- Convert documents, photos, videos and selfies on Linux. Each conversion runs inside bubblewrap with the rules in `config/sandbox/derive.bwrap`, the counterpart of the macOS Seatbelt profile: no network, no view of the host's secrets or other files, and only its own job folder writable. The memory limit covers every process a conversion starts, a conversion killed by its own limit still counts against the upload, and a sandbox that cannot start is reported as a server fault, never charged to the upload.
- Check a Linux host before installing. The preflight checks for bubblewrap 0.8 or later, runs the real sandbox and each conversion tool inside it with the conversion's own environment, and names the AppArmor rule Ubuntu 23.10 and later need (`config/sandbox/postern-bwrap.apparmor`) when the user-namespace restriction is what stops it. A host without bubblewrap gets failed rows instead of a crash.

### Upgrade

- Nothing changes on macOS, where conversions still run under `sandbox-exec` with the same profile. The database, Python dependencies, native wheel and watchdog are unchanged, so a rollback to 0.25.2 needs no restore. Linux service supervision and packaging come in a later release; until then Linux is not a supported production host.

## 0.25.2 — See why progress reads use the full event history (2026-11-09)

### Added

- See which history progress reads use, without the API. `postern.serve backend` now prints a `progress reads` line: `ok` on the compact progress table, or `WARN` with the reason reads fall back to the full event history (the table is still being built, rows are waiting to be classified, or rows the compact table cannot hold, such as a payload over 64 KiB). Results are the same either way; only read cost differs.
- See a failing rebuild in an admin's private health. `/api/admin/health` adds `progress_reads` with the same counts, the rebuild's last error and its consecutive failed batches, which before showed only in the API log.

### Upgrade

- Restart the API to apply. The database, Python dependencies, native wheel and watchdog are unchanged, so a rollback to 0.25.1 needs no restore.

## 0.25.1 — Keep the API running through progress faults it can recover from (2026-11-09)

### Fixed

- Keep the API up when the Staff progress report's Rust checkpoint cannot be built at startup. A native fault or Rust panic while warming it used to stop the API, and launchd restarted it into the same fault. The API now starts anyway and logs `postern: progress checkpoint priming deferred`; the report builds the checkpoint on its next request, and native errors there still count toward the watchdog's return to Python.
- Finish building the compact progress table without a restart. A failed rebuild batch used to pause rebuilding until the API restarted, leaving reads on the full event history. The API now retries after 30 seconds, doubling the wait to at most 30 minutes, and logs when rebuilding resumes. A batch whose commit fails is retried too.

### Upgrade

- Restart the API to apply. The database, Python dependencies, native wheel and watchdog are unchanged, so a rollback to 0.25.0 needs no restore.

## 0.25.0 — Let the serving API check its own Rust progress (2026-11-09)

### Added

- Catch Rust progress drift where it happens. The watchdog's parity check runs in its own process, so it could not see the serving API's staff-report checkpoint. When the staff report extends that checkpoint, the API now compares the result with a full Python replay of the same snapshot, first at once and then at most every 15 minutes. If they differ, it serves Python's result, drops the checkpoint and records the difference.
- Count native errors on reader progress and the Staff progress report. Database errors, which Python would meet too, do not count.
- Return Rust to Python when the serving API reports trouble about itself. The API records its comparisons and native errors in `progress-backend-check.json`; the watchdog treats any difference, or three native errors, from the verified serving process as a breach.
- See the serving process's own checks in `postern.serve backend`: its comparisons, native errors, and comparisons that could not run.

### Upgrade

- Restart the watchdog job after installing this release so it reads the new record. A release before 0.25.0 writes no record, so `postern.serve backend` prints `FAIL` for the in-process check until the API restarts on 0.25.0.

## 0.24.2 — Trust the Rust guard's status and alerts during the pilot (2026-11-08)

### Fixed

- Know when Python has really taken over. After `postern.serve backend python`, the status now says `FAIL` until the API stops serving Rust. `backend rust` also reports a launchd override straight away, because the file will not apply until that setting is removed.
- Start the guard's health, memory and CPU counts again when the serving source changes, so checks from a launchd override period never count against the process that serves from the selection file.
- Stop old records from misleading the guard. A serving record left by a process that has exited is no longer treated as a launchd override or as Rust still serving, so failed health checks return Rust to Python again.
- Get alerts that say what actually happened. Under a launchd override, alerts no longer promise a return to Python. When the watchdog cannot confirm the serving process, it says it did not restart it, and it alerts once more if three later checks still cannot confirm it. When the media conversions of a stuck API cannot be listed, the alert says so.

### Upgrade

- Restart the watchdog job after installing this release so the new checks run. The heartbeat format is unchanged.

## 0.24.1 — Make the automatic return to Python reliable before the Rust pilot (2026-11-08)

### Fixed

- See whether the Rust guard is really protecting you. `postern.serve backend` now judges the watchdog by the current selection. It says no guard is needed while Python is selected, reports a launchd job that forces a backend, and prints `FAIL` when Rust is selected but the watchdog has not checked it, is older than this release, or cannot confirm which process serves Rust.
- Return to Python even when the first attempt goes wrong. The watchdog keeps a memory, CPU or parity breach until it has written Python, retries a restart it could not finish while the same process still serves Rust (up to three times), and alerts after three checks in which it cannot confirm the serving process.
- Recover from a selection the API refuses, such as `"backend": "Rust"`, the same way as from an unreadable one. An API start that fails while reading the selection now records the failure, so an old launchd-override record is never trusted.
- Stop a stuck API without cutting a media conversion short. The watchdog waits 120 seconds before SIGKILL and then ends the conversions that API was running. A guard error keeps the confirmed process for the restart, and an alert that cannot be sent never stops the fallback.
- Keep the default for an absurdly large `limits` value, and run the parity check without loading the whole history into memory.

### Upgrade

- Restart the watchdog job after installing this release: `postern.serve backend` reports a heartbeat from an older watchdog as `FAIL`.

## 0.24.0 — Switch the progress backend without administrator rights (2026-11-08)

### Added

- Switch staff progress between Python and the optional Rust backend without administrator rights. `python -m postern.serve backend rust` (or `python`) saves an owner-only selection beside the configuration file, and the next ordinary API restart uses it. `postern.serve backend` shows the selection, the backend the serving process started with and why, and whether the watchdog is guarding it. Python stays the default.
- Return to Python automatically when Rust misbehaves. While Rust is selected, the watchdog checks health, API memory and CPU. Every 15 minutes it also replays the live history with both backends in a read-only snapshot. Three failed health checks, memory or CPU above its limits for several checks, or any parity difference make it select Python, restart only the verified API process and send one alert that says what happened. It never selects Rust. See [cutover and rollback](docs/runbooks/rust-server.md#cutover-and-rollback).

### Upgrade

- A backend set in the launchd job's environment still overrides the selection file. Remove `POSTERN_PROGRESS_BACKEND` from the API job once, with administrator rights, and restart the watchdog so the new guard runs; see [step 3](docs/runbooks/rust-server.md#cutover-and-rollback).

### Rollback

- Releases before 0.24.0 ignore the selection file and serve Python unless the launchd job sets a backend. Their watchdog does not guard Rust.

## 0.23.0 — Faster staff progress with optional incremental Rust evidence (2026-11-07)

### Changed

- Load reading progress and the Staff progress report from a compact copy of the progress events. Both backends use it once it is built. The full audit log stays authoritative and is still exported unchanged. On an existing database, the writer builds the copy in idle time after the first start, and reads use the full log until it is ready. If the copy's tables or triggers go missing, startup discards and rebuilds it. It never trusts an incomplete copy.
- Keep a bounded, per-person evidence checkpoint for the Staff progress report when the optional Rust backend is selected, so each report reads only new activity. Catalog, roster or history changes make it rebuild from the full record. In the representative 50-reader test, the Rust report's p95 was 42 ms, against 3.14 s for Python, with 33% less CPU. Python remains the default and the rollback path; see the [capacity protocol](docs/runbooks/capacity.md#incremental-dashboard-candidate-protocol) for the bars and the retained failures.
- Require version 0.2.0 of the optional native wheel. It adds the checkpoint interface, and selecting Rust with an older wheel now fails at startup instead of serving.

### Added

- Validate capacity and sustained faults on disposable hosted Macs. Capacity reports now label memory by startup, workload and verification. The fault rehearsal holds report disclosures while session, role and consent change, and covers missing media and a failed and retried export, all under reader traffic. After traffic stops, it checks raw-replay parity and a same-database Python rollback.

### Rollback

- Rolling serving code back to v0.22.1 keeps the current database, including the compact tables and triggers, which go on mirroring writes. That release's offline checkpoint exporter rejects upgraded databases, so keep the v0.23.0 exporter; see [checkpoint compatibility](docs/runbooks/postgres-rehearsal.md).

## 0.22.1 — Pending-backup health performance (2026-11-05)

### Fixed

- Check backup health without scanning already confirmed activity. Health retains the exact pending count and oldest-event time, while audit export still seals at most 500 selected events and retries the same bytes. Startup builds derived metadata once; the [rollout runbook](docs/runbooks/rust-server.md#pending-health-query-candidate-november-5) records measurements, startup checks and rollback limits.
- Keep existing offline migration checkpoints readable after the health optimization. New checkpoints retain the original format and omit rebuildable health metadata. After rolling serving code back to v0.22.0, use the newer offline exporter for upgraded snapshots and retain the live metadata; see [checkpoint compatibility](docs/runbooks/postgres-rehearsal.md).

## 0.22.0 — Health diagnostics and isolated Rust rehearsals (2026-11-05)

### Added

- Diagnose slow health checks with optional private timing records for request handling, worker queues, database reads and event-loop delays. Tracing is off by default, bounds active traces and file storage, and preserves the existing health response and deadline.
- Rehearse document reading, quiz unlocking and Python-to-Rust rollback on disposable local data through real HTTP requests. Controlled delay probes check the timing diagnostics without using production data or changing production routing. See the [rehearsal runbook](docs/runbooks/pilot-rehearsal.md) for commands and acceptance limits.

## 0.21.1 — Health and backup query performance (2026-11-04)

- Check service health and find pending audit backups with less work as retained history grows. Additive SQLite indexes reduce measured query cost while preserving pending-backup status, export order and existing activity. Startup creates the indexes automatically; code rollback can keep them and the current database. See the [measurements and rollout limits](docs/runbooks/rust-server.md#health-and-export-index-candidate-november-4).

## 0.21.0 — Staff progress filter, sorting and reports (2026-11-04)

- See who still owes required training with **Incomplete required progress** under Progress status. It lists everyone short of a confirmed 100%, including missing history and unavailable coverage, so a gap in the records never reads as finished.
- Sort Staff progress by any column. Select a heading to sort by it, and again to reverse; **Sort by** offers the same orders on a phone, where the headings are hidden.
- Save what is on screen with **Export report**: the selected tab with its search, filter and sort, as a CSV file for a spreadsheet or as a printable report through the print window. Exports keep the table's wording, including Unknown and “At least”, and show times in Eastern. See [what each file contains](dashboard/web/README.md#finding-posts-and-staff-progress).
- Read on the privacy page that administrators can save these reports to their own devices. The monitoring notice is unchanged, so nobody has to accept it again.
- This release changes only the web app; the API, data and configuration stay as they are.

## 0.20.0 — Optional Rust progress replay (2026-11-01)

- Enable faster training-history replay with an optional Rust component. The paired synthetic workload used about half the CPU while preserving page coverage, quiz completion and certificate behavior. Python remains the default and rollback option; production activation requires the [controlled pilot checks](docs/runbooks/rust-server.md#cutover-and-rollback).
- Build the optional component from locked sources and check compatibility on macOS and Linux. The release includes its source and build metadata; Python continues to own database access, authorization, audit admission and durable writes.

## 0.19.2 — Required training progress (2026-11-01)

- See Required progress before Overall progress in Staff progress. It measures published Chapter 1–9 content, chapter quiz passes and the Final Exam, excluding optional modules. Each location's summary and each person's row show the new measure, with missing history and unavailable coverage clearly marked.

## 0.19.1 — Security and test reliability (2026-11-01)

- Run Vitest with an explicit Node 24 runtime and one worker, reduce quiz-test DOM lookup work, await mocked React updates, and give independent reading scenarios fresh fixtures. Preserve scoring and unlock assertions, and give the complete chapter journey a measured ten-second completion budget; see the [reliability record](docs/reports/launch-readiness.md#quiz-test-follow-up--november-1-2026).
- Update the pilot's pyasn1 dependency to 0.6.5, which fixes four ASN.1 decoder denial-of-service advisories. See the [verification record](docs/reports/launch-readiness.md#security-follow-up--november-1-2026) for the scan scope and deployment checks.

## 0.19.0 — Certificate checks and private-space foundations (2026-10-30)

- Check printed certificates by number or saved-name history from Staff progress. Admins can search the whole current roster; readers retain name corrections, and incomplete restored history is clearly marked.
- Preserve joined names and shorten suggested names at complete words or graphemes. Certificate checks show retryable feedback, and newly saved names remain current after clock corrections without extending the daily correction limit.
- Recover interrupted selfie reservations across writer deadlines and restarts without duplicate refunds or losing retained photos.
- Rehearse private Posterns with PostgreSQL storage, quarantined imports, account-bound resource access, operator-approved space creation, invitations, membership management and ownership transfer requiring recipient acceptance. These features require separate service configuration and remain disabled in the existing production installation. See the [private-space guide](docs/private-spaces.md).

## 0.18.0 — Hosted Terms and launch readiness (2026-10-29)

- Read the approved hosted account [Terms of Service](https://postern.fyi/legal/terms/2026-10-29.html) without signing in or running JavaScript. The account interface supports explicit acceptance of each revision, recovery when Terms are unavailable, and account deletion without accepting. Registration and private-service activation remain separate launch gates.
- Read Thai explanations and recovery controls when access, staff-list verification, audit recording or enrollment photos are unavailable.
- View and print staff certificates even with no published training content. A delayed page refresh can no longer replace a newly saved certificate name.
- Restrict image decoding to supported formats and update security-sensitive dependencies. Quiz test selection is faster while preserving the same scoring assertions and timeouts.

## 0.17.1 — Long-running API reliability (2026-10-27)

- Keep the reading room accepting staff after days of uptime. The API now closes each read-only database connection when a read finishes, including refused reads, so open files no longer pile up until macOS's default limit of 256 refuses new connections. Upgrading needs only the code update and an API restart; data, configuration and dependencies are unchanged.

## 0.17.0 — Accounts and profiles (2026-10-27)

- With an independently configured account service, sign in with Google, reach private Posterns from My Posterns, and edit a profile with an optional public address. Profiles start unpublished; accounts do not grant access to private resources. See [account setup](docs/accounts.md).
- Keep account access available when a private Postern refuses access or is temporarily unavailable. Private entry verifies the same Google identity and retains existing invitation, agreement and enrollment requirements.
- Preserve old training links and browser Back navigation inside private Posterns. Sign out clears account and private state across open tabs and attempts to revoke their sessions.
- Update the pilot certificate bundle used by authenticated connections. Account registration and production rollout still require the documented deployment and compatibility checks; standalone installations remain the default.

## 0.16.0 — Public-release preparation

- Keep operator identity, privacy contact, intellectual-property notice, roster fallback and certificate identity in a private branding file.
- Supply generic installation examples, configurable service labels and independently configured monitoring URLs.
- Publish first-party code under MIT OR Apache-2.0, with separate brand rules, third-party notices, contribution sign-off guidance and private security reporting.
- Remove customer deployment records, historical design artifacts and developer-machine integrations from the public source tree.

This public source starts from the private pilot's v0.15.0 behavior: private training migration, bilingual assessments and certificates, optional selfie enrollment, recovery and bounded selfie retries. Private pilot history, releases and customer content are not included in the public repository.
