# Postern roadmap

Postern is becoming a resource hub where owners share access with people and AI
agents. Profiles identify participants; private spaces organize resources and
audiences; permissions govern what each participant may do. Resources can live on
a hosted service, an organization's server or a connected device.

This is the master-plan implementation checklist, created on Oct 26, 2026.
[TODOS.md](TODOS.md) remains the maintenance backlog. The current system is
described in [Architecture](docs/architecture.md).

## Direction and tracking

- **First release:** any supported, verified Google user can create a Postern
  account and profile. Existing private spaces remain invitation-only. A new
  account starts with no private access.
- **Hosting boundary:** managed cloud signup/account orchestration and future
  billing remain private and separate from the existing resource host. Define
  the reusable open-source interfaces and package boundaries before coding.
- **UI design and marketing:** the project owner explored the interface in
  [Ploy.ai](https://ploy.ai/) and chose the Workbench direction on Nov 29, 2026
  ([design record](docs/designs/ui-direction.md)). Positioning, landing page
  copy and launch copy are drafted
  ([drafts](docs/designs/positioning-and-launch-copy.md)); the owner chose
  positioning A on Dec 5, 2026, and the launch waits for the open pilot.
  Nothing is built yet; bringing the design and copy into the app is DM-03 in
  the parallel track below.
- **Product vocabulary:** each private resource space is a **Postern**. The
  navigation label is **Posterns**, the dashboard is **My Posterns**, and
  **Profile** remains the separate place for a person's identity.
- **Current milestone:** M1, accounts and profiles. The production account
  service passed a controlled pilot on Oct 28, 2026 from a separate pilot
  frontend; registration stays closed outside watched pilot windows. Opening
  registration waits for M0 launch preparation, which runs alongside it.
- **Next engineering priority:** [Linux support](#linux-support), then M2
  content integration. The Rust pilot (RS-07), first in this order, finished on
  Nov 16, 2026. The owner set this order on Nov 10, 2026: content inside
  Posterns is the only road to an outside customer, and every way of hosting
  the server needs Linux. RS-08 and RS-09 resume after the first outside
  Postern, or earlier where measurement shows a cost. This replaces the Nov 1
  order, which put the whole Rust server migration ahead of M2 content because
  of office-Mac overload. Urgent production/security fixes and required launch
  checks retain precedence.
- **Tenancy:** one shared platform and database for every Postern, and later a
  dedicated deployment of the same software for a customer who needs their data
  kept apart. Reasons and references are in the
  [storage design](docs/designs/storage.md#tenancy-shared-by-default-a-dedicated-copy-on-request).
- **Cloud provider choice:** the last step on this roadmap (owner, Nov 25,
  2026). Until it is made, the resource server stays on the project's own
  machines, and earlier work targets plain Linux so that it does not depend
  on a provider. See [Cloud provider choice](#cloud-provider-choice).
- **Later milestones:** ordered proposals, with implementation details to settle
  at each milestone. Their order is not a release-date commitment.
- **Tracking:** task IDs remain stable. Check a task only after its outcome is
  verified, and add the relevant PR, issue or validation reference beside it.
  Keep unresolved choices visible in the task; use the milestone's exit criteria
  to decide whether it is ready to release.

| Milestone | Status | Dependency |
|---|---|---|
| M0 Launch preparation | In progress; parallel with M1 | Current deployment baseline |
| M1 Accounts and profiles | Production pilot passed; registration closed | M0 launch checks before release |
| Rust server migration | P1; RS-07 done Nov 16: the pilot check passed, v0.30.0 selects Rust at a fresh macOS install with the verified wheel, and v0.30.1 serves production from Rust under the watchdog; Python remains the code default and the Linux selection | RS-08–RS-09 after Linux support and M2 content |
| Linux support | Next: LX-01 done, so conversions run under bubblewrap and CI runs the full suite on Ubuntu; LX-02's host layer shipped in v0.27.0 and was rehearsed in a Debian 13 systemd container; the first real-host run passed on the project's physical Linux standby host on Nov 29 (v0.31.1), after it found a conversion bug on btrfs | The same run on a Debian or Ubuntu host, and the Rust fallback there, before a Linux host serves production |
| UI design and marketing | DM-01 done Dec 3: the Workbench direction is chosen and the screens are drawn as mock-ups; DM-02 drafted, option A chosen Dec 5, launch waits for the open pilot; DM-03 not started | Product direction and current user flows |
| M2 Private spaces and resource catalog | Isolated metadata/onboarding and opt-in content implemented; migration and hosting pending | M1 identity and access boundaries |
| M3 Read-only agent access | Later | M2 resource API and permissions |
| M4 Rust folder client | Later | M2 resource API and permissions |
| M5 Screen sharing | Research, then implementation | M2 permissions and a validated integration |
| M6 Bounded compute | Research, then implementation | M2 permissions and a selected workload |
| Cloud provider choice | Last step; not started | The milestones above |

M3 and M4 can proceed independently after M2. Screen-sharing research can run
earlier; it does not require rewriting the upstream application in Rust.

## Rust server migration

**Outcome:** reduce the office resource server's measured operating cost while
preserving its API and durable behavior. This workstream migrates the Python
server in `postern/`; M4 remains a separate Rust folder client.

- [ ] **RS-01** Establish the v0.19.1 baseline: per-process CPU and memory,
  disk I/O, request p50/p95 and error rates, database query cost, audit queue
  latency and background-job load. Distinguish the API from development/build
  processes and whole-host contention. Use short read-only production sampling
  and isolated synthetic workloads; run heavy rehearsals away from the serving
  Mac or in an agreed quiet window. Start with the existing
  [capacity harness](docs/runbooks/capacity.md) and record its client/server
  measurement limits. Include the health/audit-query path observed during the
  rollout; its dominant cost still needs profiling.
  **Partial evidence, Nov 1:** API/PostgreSQL/development CPU and RSS, disk I/O,
  bounded SQLite aggregates, health timings and synthetic reducer profiling are
  recorded in the [first-slice runbook](docs/runbooks/rust-server.md). Representative
  request p95/error rates, audit queue latency and job attribution remain open.
  **November 2 follow-up:** a passive sample averaged 20.3% whole-host CPU.
  The unchanged health query scans all 230,727 events; three read-only samples
  measured 164 ms median query time versus 237 ms for three health requests.
  These small sequential samples identify a query cost, not representative p95
  or a complete explanation of host overload. Query/index experiments should
  measure audit-write cost as well as reads before selecting a change.
  **November 4 candidate:** three additive indexes reduce the same synthetic
  health query from 130 to 62 ms and idle exporter lookups to about 0.15–0.20 ms.
  Exact query results, existing-database startup and rollback compatibility pass;
  write costs and limits are recorded in the
  [query investigation](docs/runbooks/rust-server.md#health-and-export-index-candidate-november-4).
  This addresses measured scan cost, not a proven cause of the live timeout.
- [x] **RS-02** Select one bounded server path for the first Rust implementation
  from that evidence. Record the API/storage boundary, numeric CPU/memory/latency
  acceptance targets and rollback route before coding. Address query or
  scheduling costs revealed by the baseline. Keep a single owner for database
  writes, audit ordering and background jobs during coexistence.
  **Selected:** read-only training history reduction. Targets: at least 30%
  lower roster wall/CPU, reader regression no more than max(10%, 2 ms), and
  peak RSS within Python +32 MiB. Health-query and development-load work remain
  explicit follow-ups; neither is solved by changing the reducer language.
- [x] **RS-03** Implement that slice and compare Python and Rust on the same
  fixtures and workload. Add HTTP parity coverage for authorization, revocation,
  audit-before-disclosure, recovery and the migrated path's durable effects.
  Preserve training progress, certificate attribution and existing refusal
  behavior; retain the existing regression assertions and test deadlines.
  **Released November 1:** [v0.20.0 / PR #13](https://github.com/nerdymatters/postern/pull/13)
  includes the optional PyO3 wheel, Python default/rollback, differential fixtures
  and HTTP disclosure/restart checks. Shared-host synthetic roster replay wall
  and CPU both fell 49.9%; this is not a production capacity result.
  [Merged-commit CI](https://github.com/nerdymatters/postern/actions/runs/41362837319)
  passed: macOS Python 892 tests with six expected optional-native skips, Rust
  967 tests, Linux native 70 tests per Python version and frontend 372 tests,
  plus Rust and status-worker checks. Production Rust acceptance remains open.
- [ ] **RS-04** Rehearse cutover and rollback with disposable data, then stage
  the verified slice on the office Mac with backups and health checks. Preserve
  current activity, private training and configuration. Plan the next migration
  slice from measured results before expanding feature work.
  **Disposable rehearsal passed:** Python → Rust → Python restarts preserve
  newly recorded progress, first-pass certificate identity/name, event bytes
  and schema. **Office staging completed November 1:** the exact merged release
  and CI-tested wheel were installed with private backups, 15 passing preflight
  checks and ready local/public API health. Python remains the serving backend;
  the native binary checksum and separate-process Rust import were verified.
  **November 2 benchmark passed:** after bounded attempts found no quiet window,
  a user-requested retry passed the unchanged rule and all four resource gates.
  Roster wall/CPU fell 48.5%, reader wall fell 48.1%, peak worker RSS fell 10.5 MiB
  and all paired digests matched. The operator confirmed the Python reading
  room opens with correct progress and quiz locks. See the
  [quiet-host result](docs/runbooks/rust-server.md#quiet-host-acceptance-november-2).
  **First live pilot stopped:** local administrator authentication and a checked
  backup enabled Rust on the existing job. A health probe then hit its unchanged
  two-second timeout; the helper restored Python against the current database.
  Python identity and local/public health are verified, with private settings
  and training retained. This rehearsed activation and rollback mechanics, but
  the Rust staff-result and new-activity comparison were not recorded before
  the stop. Investigate the health delay before repeating the live acceptance
  checks; the [pilot record](docs/runbooks/rust-server.md#first-live-pilot-november-2)
  distinguishes verified rollback from incomplete compatibility acceptance.
  Broader load attribution remains in RS-01.
  **November 5 update:** v0.21.1's indexes are deployed with Python serving.
  A fresh quiet-host benchmark passed. After earlier CPU/health guard stops,
  the final controlled document-reading pilot passed all three staff checks
  and retained 34 events, including five document-page reads, across Python
  rollback. Thirteen health samples passed (182 ms median, 252 ms maximum).
  This closes that smoke/rollback check, not sustained Rust acceptance; the
  previous intermittent health timeout remains unexplained. The next boundary
  is a [disposable resource backend and health-stage tracing](docs/runbooks/pilot-rehearsal.md),
  with representative load and remaining compatibility checks before rollout.
  **November 5 traced v0.22.0 pilot passed:** timing capture is enabled; the
  disposable rehearsal, fresh quiet benchmark and all three live staff checks
  passed. Roster wall/CPU fell about 49%; reader results matched. Python rollback
  preserved 77 events, including 23 document-page events, and their hashes were
  rechecked afterward. All 18 sampled Rust guard checks passed (141–184 ms,
  maximum observed host CPU 44.9%). The wider trace also captured seven simultaneous
  health requests each minute taking 2.25–2.71 seconds inside the database-query
  stage on both backends. This narrows the next work to concurrent health-query
  cost; it does not prove the source of those requests or every historical timeout.
  A read-only backup replay measured the full audit-history aggregate at 122 ms
  median versus about 0.05 ms for the latest-export lookup. A seven-reader replay
  stopped at the unchanged CPU guard and is not passing performance evidence.
  Python remains active with timing capture on. Optimize and validate this query
  path with exact result parity and write/rollback checks, then complete broader
  representative acceptance before changing the serving default.

### Remaining migration checklist

The released Rust code is currently a native training-history reducer called by
Python. A successful reducer pilot is not a replacement of the HTTP server or
its background workers. Python remains the code default.

- [x] Implement and release the first reducer with Python/Rust parity tests.
- [x] Meet the reducer CPU/time targets and rehearse actual-document cutover and
  rollback, preserving staff activity (latest November 6: 40 events and eight
  document-page events, rechecked after Python restoration).
- [x] Enable bounded health timings and localize the recurring delay to the
  shared health database queries.
- [x] **RS-05 — Finish the health-query fix.** Released in v0.22.1 after
  parity, startup, write-cost, checkpoint/rollback checks, review and clean CI.
  The Python rollout preserved 234,691 events. A three-minute live capture
  included 108 complete requests and three bursts of 8–10 requests: query time
  at most 8.9 ms and server response at most 81.3 ms. The fresh Rust document
  pilot preserved all 40 events, including eight page reads, across rollback;
  all 28 traced Rust health requests completed, maximum response 25.4 ms.
  Python remains the serving default; sustained acceptance remains open.
- [x] **RS-06 — Complete representative acceptance.** The owner chose to apply
  the two-second dashboard target to Rust, with Python kept as the measured
  correctness and rollback control. All earlier failed campaigns stay failed.
  On candidate `b18b6b2`, all 30 paired attempts passed
  ([run](https://github.com/nerdymatters/postern/actions/runs/42403436385)).
  At 50 readers:
  - Rust's dashboard p95 was 42 ms, against 3.14 s for Python.
  - Comparable CPU was 33% lower (45% at 25 readers).
  - Rust's startup-plus-workload memory peak was 33–85 MiB below Python's.
  - Raw-replay parity, durable progress, health and every guard held.

  Memory was compared over startup and workload, a window set before that run
  because the post-load raw Python check had raised Rust's all-phase peak. The
  accepted run also met the original all-phase bar: the largest Rust excess was
  30.6 MiB.

  After one narrow miss, the owner made catalog a no-regression family. At
  50 readers its median ratio had come in at 0.813, against a 0.80 target.
  Rust stayed faster: ratios 0.82 and 0.69 in the accepted run.

  Sustained fault-load at representative size passed on both backends:
  - held report disclosures, then session, role and consent refusals;
  - quiz import, missing media, and failed export with retry;
  - same-database Python rollback preserving all 493,214 events and every
    reader's standing.

  Independent review found no blocker. Its two confirmed defects are fixed and
  tested: a removed projection table or trigger is now rebuilt, and rowid-alias
  moves are mirrored. See the
  [capacity protocol](docs/runbooks/capacity.md#incremental-dashboard-candidate-protocol).
- [x] **RS-07 — Make the first reducer the serving default.** Use the reviewed
  release, backup, single-writer checks and fresh benchmark; confirm real staff
  behavior, observe sustained operation, and retain a tested Python fallback.
  v0.23.0 was installed on November 7 with Python serving, after a startup and
  rebuild rehearsal on a fresh snapshot. The live compact table built in 9.2
  minutes with no health misses, and a read-only check matched the audit-log
  replay. On a copy of production data the Rust checkpoint used 10.5% of its
  budget, with 12–13 ms reports after the first. The 0.2.0 wheel is installed
  but not loaded. v0.24.0 lets the owner switch backends through
  `progress-backend.json` with an ordinary restart, and the watchdog returns to
  Python on a health, memory, CPU or parity breach. v0.24.1, installed November 8,
  and v0.24.2 harden that guard, and the [cutover runbook](docs/runbooks/rust-server.md#cutover-and-rollback)
  needs its watchdog for the pilot. The live pilot started on November 9: the owner
  removed the launchd setting, Rust has served production since 11:10 AM EST with
  the watchdog guarding, and a staff document check on a phone passed. v0.25.0 adds
  the in-process check that changing the default needs; sustained observation
  continues before the default changes. v0.30.0 makes the piloted configuration
  the default for fresh macOS installs ([plan](docs/designs/rs07-rust-default.md)).
  With the verified wheel, the install
  writes a `rust` selection the watchdog guards, after the watchdog starts.
  The code default and Linux installs stay on Python. By owner decision on
  November 13, it merges on November 16 if a read-only check shows the pilot
  stayed clean.
  **Done Nov 16:** the read-only pilot check passed (Rust serving on one process
  since the November 9 restart, three matching staff-report comparisons, the
  selection with no fallback), then v0.30.0 (#34) and v0.30.1 (#35) merged and
  v0.30.1 was installed on the office Mac. On November 27 the same check showed
  Rust serving on the process started at that install, the watchdog guarding,
  two further comparisons with a full Python replay all matching and no native
  errors. A Linux install selects Rust once the Linux bundle ships the wheel
  (tracked in TODOS.md under the Linux real-host item).
- [ ] **RS-08 — Migrate the remaining server responsibilities.** Inventory and
  rank the next slice using measured cost before each port. The remaining areas
  are HTTP routing and sessions/authorization; catalog and reports; durable audit
  writes and recovery; cloud storage/export; document/video/selfie processing;
  and publication, retention and other background jobs. Each slice needs API
  parity, fault tests, performance targets, packaging and a rollback rehearsal.
- [ ] **RS-09 — Complete the runtime transition.** Prove end-to-end operation and
  restore/recovery with Rust owning the agreed server responsibilities, complete
  a sustained production observation window, then retire Python serving
  dependencies when the rollback policy permits. Test/benchmark scripts may
  remain Python; they are not the serving runtime.

The separately planned cloud move and the M4 Rust folder client are separate workstreams.
This checklist does not imply that every remaining component should be ported
before its cost and ownership boundary have been measured.

**First deliverable:** an attributed baseline, one selected Rust migration slice
and explicit performance/compatibility acceptance criteria. The first slice is
complete only after parity, measured improvement and rollback are verified.
The remaining server migration stays open until its responsibilities have moved.

## Linux support

**Outcome:** the resource server runs and converts on Linux as it does on
macOS, so it can be hosted away from the office Mac and self-hosted.

The converter child already used portable tools (poppler, ffmpeg, Pillow and
OpenCV). Since LX-01 its sandbox and memory bound work on Linux too. Since
LX-02 (v0.27.0) systemd supervises the server there, its watchdog falls back
from Rust to Python under systemd, and the release script builds a Linux bundle.

- [x] **LX-01** Run each conversion on Linux inside a bubblewrap sandbox with
  the same limits and manifest contract as the macOS Seatbelt profile. Keep one
  place that builds the sandboxed command. Bound resident memory as macOS does;
  keep the address-space limit only if real media passes with it. Run one
  shared conversion and sandbox test set on both platforms: matching manifests
  and refusal codes, no network from the job, secrets unreadable, and a sandbox
  that cannot start reported as a host fault. Existing macOS assertions stay
  unedited.
  **Done Nov 11 (v0.26.0):** `config/sandbox/derive.bwrap` mirrors `derive.sb`
  rule for rule, and one builder serves every job and the preflight. Jobs get
  new namespaces with no network, read-only system and Python mounts, the job
  directory as the only writable path, and no further user namespaces. The 2 GiB
  address-space limit stays: real PDFs, photos, HEIC, video and selfies pass
  with it. The memory bound covers the job's whole process tree, and bwrap's
  signal exits still count against the upload. The full suite passes on macOS
  and Ubuntu 24.04 (new `pytest-linux` CI job,
  [run](https://github.com/nerdymatters/postern/actions/runs/43141644673)) and
  locally on Debian 13. The Seatbelt-only tests skip on Linux, where bubblewrap
  twins cover them. Ubuntu 23.10 and later need the checked-in AppArmor rule,
  which the preflight names.
- [ ] **LX-02** Supervise, watch, update and package the server on a plain
  Linux host: system services in place of launchd, the watchdog's fallback,
  database durability settings away from macOS, a Linux lock file and release
  build, and a CI lane that runs the full Python suite on Linux. Preflight must
  run the real sandbox; Ubuntu 23.10 and later need an AppArmor rule for it.
  The CI lane, the preflight's real sandbox and the AppArmor rule shipped with
  LX-01.
  **Host layer shipped Nov 12 (v0.27.0):** `postern.serve install` renders API,
  watchdog and proxy system units as the owner and prints one root command that
  runs only the digest-pinned install script the owner reviewed; the watchdog
  reads the unit's environment and falls back under systemd; selection and
  config writes are synced; `scripts/package_release.py --platform linux` builds
  the bundle with `requirements-linux.lock`. A disposable Debian 13 container
  running systemd 257 passed install, a clean-exit restart, a boot, an update,
  uninstall and a real Rust-to-Python fallback.
  **First real-host run, Nov 28–29 (v0.31.1):** on the project's physical
  standby host (Arch-based, kernel 7.2, systemd 262, btrfs, an encrypted disk)
  the published Linux bundle installed with synthetic data; the units restarted
  on SIGTERM and came back by themselves after a real reboot, behind the
  network wait-online service; journald kept the previous boot's lines; a PDF
  and a video converted under bubblewrap before and after the reboot; the PROXY
  protocol boundary held; and a public HTTPS check through a short Tailscale
  Funnel window passed every row with sign-in impossible. Uninstall left the
  host as it was. The first attempt found that no conversion could be opened on
  btrfs, fixed in v0.31.1 (#45). Still open, tracked in TODOS.md: the same run
  on a Debian or Ubuntu host, an update between two releases and the
  Rust-to-Python fallback on a real host (no Linux wheel is published yet).

**Done when:** the full suite passes on both platforms from one test set, a
Linux host installs, restarts and falls back under its watchdog, and CI keeps a
Linux build.

## UI design and marketing

**Outcome:** a consistent Postern interface and clear messaging for the resource
hub. The project owner leads exploration in [Ploy.ai](https://ploy.ai/); selected
outputs guide implementation in this repository. This track runs alongside M1.

- [x] **DM-01** Use Ploy.ai to explore the visual direction and key UI flows,
  starting with sign-in, profiles and My Posterns. Include mobile layouts and
  the invited-member and no-access states.
  Done Dec 3, 2026. Ploy drew three directions and the owner chose Workbench on
  Nov 29: minimal, cool greys, one cobalt accent, mono labels and a left
  sidebar on a laptop. The owner also decided that each role chip has its own
  color, that the second-language line is a setting an administrator turns off
  or changes, and that a profile has a picture and a cover. Sixteen boards
  cover sign-in, My Posterns, profiles, the invited-member flow and six
  no-access states, and go on to the training, administrator and owner
  screens, each at phone and laptop width with a dark view. Ploy drew thirteen
  of them and the landing page; three were drawn by hand from the same colors
  and type. The [design record](docs/designs/ui-direction.md) holds the
  decisions, colors, type and font licenses, the parts to build, what needs new
  server work, and the known errors in the mock-ups
  ([PR #50](https://github.com/nerdymatters/postern/pull/50)). The boards are mock-ups
  with sample content and are kept outside the repository; DM-03 settles each
  screen as it is built.
- [ ] **DM-02** Use Ploy.ai to develop positioning, landing-page concepts and
  launch copy for sharing resources with people and AI agents. Distinguish
  available capabilities from the roadmap's future milestones.
  **Drafted Dec 3, 2026:** three positioning options, landing page copy and a
  drawn landing page for the first option, and launch copy, in the
  [drafts](docs/designs/positioning-and-launch-copy.md). The copy keeps
  "available today", "built but not open" and "planned" apart and says that AI
  agent access is planned, with no date. **Dec 5, 2026:** the owner chose
  option A and decided to announce when sign-up opens, with "Try the open
  pilot" and "Sign in" leading to an open pilot at `pilot.postern.fyi`. Still
  open: the open pilot itself, launch-day copy that says what it offers, and
  real screenshots in place of the mock-up pictures. Options B and C wait for
  the parts they promise: revisit B when sign-up is open and private Posterns
  are deployed, and C when M3 ships. Rewrite both then toward the direction the
  owner confirmed on Dec 5, 2026: one door through which people and AI agents
  reach what an organization shares with them.
- [ ] **DM-03** Bring the selected designs and copy into Postern. Verify mobile
  and keyboard usability, profile visibility, private-space access behavior and
  the accuracy of public product claims before publishing.
  Inputs are the design record and the drafts above. The record lists what to
  check and which parts of the design need new server work first.

## M0 Launch preparation

**Outcome:** expand the product while preserving the existing private pilot.

- [x] **M0-01** Record the baseline for sign-in, membership removal, agreements,
  enrollment, training progress and certificate attribution. Define migration
  and rollback checks that preserve live activity.
  Recorded in the [launch baseline and rollback checklist](docs/runbooks/launch-readiness.md)
  with the Oct 28 pilot evidence and Oct 29 local verification. The additive
  Terms migration preserved a legacy account/session in disposable local D1
  without inferring acceptance; no live restore was performed.
- [x] **M0-02** Review the [security follow-up](https://github.com/nerdymatters/postern/issues/1),
  resolve and verify auth-relevant findings before opening registration, and
  record the disposition of remaining findings in that issue.
  Dependency and CI source remediation shipped in v0.18.0
  ([PR #8](https://github.com/nerdymatters/postern/pull/8)); the
  [launch-readiness report](docs/reports/launch-readiness.md) records checks.
  The issue closed on Nov 1, 2026 with v0.19.1. Its resolution records the
  installed versions and behavior verified on the production host, fresh scans
  with no affected versions, and the disposition of what remains: the status
  Worker findings were build tooling outside its deployed bundle, and the
  assessment stays bounded as stated there. The pilot lock on `main` still
  pins those fixed versions (checked Dec 7, 2026).
- [x] **M0-03** Define account-service hosting, data storage, Google OAuth
  configuration, backups and operating ownership. Keep managed account secrets
  and private resource data outside the public repository.
  Recorded with the production pilot on Oct 28, 2026
  ([validation report](docs/reports/accounts-profiles.md#production-pilot)):
  a Worker and D1 database, the existing web OAuth client, recovery through
  D1 Time Travel without extra exports, and the project owner as operator.
  Identifiers and configuration stay in the private deployment record.
- [ ] **M0-04** Before opening registration, write and publish Postern's Terms
  of Service, then build and verify how accounts accept them, including accounts
  created before the terms existed and later revisions. Keep them separate from
  each private space's own agreements.
  The owner approved [Terms version 2026-10-29](docs/terms/2026-10-29.md) for
  publication. The static page was published and its exact bytes verified with
  v0.18.0 ([publication evidence](docs/reports/launch-readiness.md#publication-round)).
  Private-service activation and a hosted acceptance/revision check remain.
  Registration is still closed.

**Ready when:** the launch has a verified compatibility baseline, documented
security dispositions, a usable deployment/recovery plan, and published Terms
of Service with a built and verified acceptance flow. Preparation does not
block independent profile design work.

## M1 Accounts and profiles

**Outcome:** someone can sign in, own a profile and reach My Posterns, whether or
not they belong to the existing private space.

Implementation evidence for M1-01 through M1-07 and the M1-08 production pilot
is recorded in the [validation report](docs/reports/accounts-profiles.md).
The account frontend runs only on a separate pilot origin, and public
registration is not open; checked tasks do not represent a completed rollout.

- [x] **M1-01** Design the new-user, existing-member and no-access flows. Settle
  session/storage interfaces, public/private package boundaries and profile
  visibility. Proposed default: explicitly publish selected profile fields.
- [x] **M1-02** Add durable account/profile storage and verified external identity
  links using an immutable account ID and Google provider/subject. Handle repeat
  sign-in, missing optional claims and identity conflicts without silently
  merging accounts by email. Keep profiles independent of roster refreshes.
- [x] **M1-03** Separate account sessions from private-space sessions. Bind them
  to the same verified identity; refuse or deliberately switch accounts on a
  mismatch. Preserve existing membership checks, agreements and enrollment.
  A space refusal must leave the account usable.
- [x] **M1-04** Build profile editing, a shareable `/@handle` page and My Posterns
  with a zero-space state. Seed name/avatar from Google when available, preserve
  user edits, handle reserved/duplicate names and keep account pages independent
  of private-content loading. Verify mobile and keyboard use plus error states.
- [x] **M1-05** Implement a minimal public profile response. Keep email, private
  memberships, resource/activity metadata, enrollment photos and training
  records private. Keep certificate names separate from profile display names.
- [x] **M1-06** Add signup/profile write limits, bounded storage, account
  suspension/profile unpublication and deletion/retention behavior that respects
  separately owned organization history. Preserve configurable closed
  registration for self-hosted installations.
- [x] **M1-07** Verify direct API/media denial for nonmembers; stable identity
  and handle behavior; same-identity session binding; logout/account switching;
  and roster revocation/outage affecting only the private space. Confirm existing
  progress, certificates and protected-content requirements remain intact.
- [x] **M1-08** Pilot with an existing member, an outside Google account and a
  revoked member. Verify deployment, recovery and operational controls before
  broader registration. Record release evidence.
  Production pilot passed on Oct 28, 2026
  ([validation report](docs/reports/accounts-profiles.md#production-pilot)).
  The outside-account checks reused the revoked member's account after its
  removal, and recovery was checked for availability without a live restore.

**Done when:** an outside Google user can create and edit a profile with zero
private access; an existing member retains training access/history; removing
space membership leaves the account intact; public profiles expose only the
selected public fields. Public signup does not depend on the private roster's
availability or acceptance of a space's agreements.

## M2 Private spaces and resource catalog

**Outcome:** owners manage separate private spaces and explicitly share resources
with chosen audiences.

- [x] **M2-01** Define owners, spaces, memberships, audience groups, resource IDs
  and supported actions. Scope roles to a space. Treat current roster groups as
  reporting metadata until real isolation is implemented.
  Defined in the [private-space contract](docs/private-spaces.md) and
  [source-grounded implementation plan](docs/designs/private-spaces.md) on Oct 29,
  2026. This completes the design-definition task. An opt-in metadata/session
  runtime is now verified in isolation; complete content isolation is still pending.
  M2-06's migration remains open; the provider is chosen in the last step
  ([CP-01](#cloud-provider-choice)).
- [ ] **M2-02** Build invitations, acceptance, membership management and
  revocation. Decide who may create spaces and under what limits.
  The owner selected operator-approved creators with configurable per-account
  limits. [Isolated onboarding APIs](docs/runbooks/space-onboarding.md) now create
  personal spaces/owner memberships, issue/revoke account-bound invitations,
  accept them atomically and list My Posterns. Retry, race and readmission checks
  preserve the permission boundary. On Oct 30, the opt-in browser flow added My
  Posterns, creation, invitation issue/revoke and recipient-only preview/acceptance,
  verified against both isolated services. [Membership management](docs/runbooks/membership-management.md)
  now adds scoped directory, role/removal confirmations, optimistic revision checks
  and retryable self-departure with last-owner protection. [Ownership transfer](docs/runbooks/ownership-transfer.md)
  now requires exact recipient acceptance and atomically changes responsibility
  and roles, with cancellation, decline, expiry and retry/race checks.
  [Audience groups and resource grants](docs/runbooks/resource-sharing.md) now
  add scoped group management, explicit sharing, effective-access inspection
  and audited stale-grant cleanup in bounded batches. Hosted
  rollout remains; this task is not complete.
  **Inviting someone is still too hard (owner, Dec 25, 2026).** In the
  package's flow the guest sends an invitation address to the Postern's owner,
  who sends a code back. The guest pastes it, reviews the invitation and
  chooses Join. We want one link for each invitation. The guest would sign in,
  get an account if eligible and there is room for another account, accept any
  outstanding Terms, review the Postern and Member role, then choose Join. The
  link would grant no membership before Join. This is a priority before the
  first group that needs private-space invitations. See
  [TODOS.md](TODOS.md#make-inviting-someone-to-a-postern-one-link).
- [ ] **M2-03** Adapt existing documents, videos and training to the resource
  catalog. Preserve existing links and historical attribution; handle legacy
  identity conflicts explicitly during migration.
  The [native content rehearsal](docs/runbooks/native-content.md) now connects
  real converted documents/video to the restricted catalog API and explicitly
  bound training resources to existing lesson, quiz and certificate rules.
  Controlled fixtures preserve resource IDs and history; production identity
  reconciliation and migration remain open.
- [ ] **M2-04** Enforce space/resource permissions across discovery, content,
  media tickets, caches, search, exports, background jobs and restores. Define
  scoped activity records and measurable revocation behavior.
  The same rehearsal checks admission/disclosure races, protected thumbnails,
  short media tickets, actual socket deadlines and quarantined object/training
  recovery. Hosted storage, exports and background-job isolation remain open.
- [ ] **M2-05** Verify two independent spaces cannot discover, read or manage one
  another's private resources, including through direct requests and restored
  data. Pilot a second audience with a real owner.
  Synthetic two-space content and training checks include direct requests and
  restored copies. The real second-owner pilot remains open.
- [ ] **M2-06** Choose storage for more users and spaces, including
  permission-checked search, retrieval and analytics, before M2-03 moves
  existing resources into the catalog and before M2-04 and M3-02. Migrate from
  today's SQLite, Drive and Sheets storage once, without losing training
  history, certificates or audit events.
  The owner approved PostgreSQL plus private object storage following the Oct 29
  [storage evaluation](docs/designs/storage.md). A local synthetic probe passed at the owner's
  chosen 100-space / 10,000-account / 100,000-resource workload, with one million
  activity events. These are evaluation inputs, not quotas or hosted capacity
  claims. The [versioned schema and migration rehearsal](docs/runbooks/postgres-rehearsal.md)
  now verify scoped privileges, transactional lifecycle changes, quarantined
  imports and synthetic history/file preservation. The [isolated service integration](docs/runbooks/service-integration.md)
  now connects native account/profile/session operations and scoped resource
  metadata/search/revocation, including signed handoff and audit-before-disclosure.
  On Oct 31, catalog pages for a member who sees little of a space holding 10,000
  or 100,000 resources took 3–17 ms locally instead of exceeding the five-second
  deadline ([catalog listing at scale](docs/runbooks/service-integration.md#catalog-listing-at-scale)).
  Legacy content/object adapters, real account-store cutover and complete
  hosted/object recovery verification remain; this task is not complete. On Nov
  25, 2026 the owner moved the provider, region and budget choice out of this
  task to the last step ([CP-01](#cloud-provider-choice)); the hosted
  verification that needs a provider follows that choice.
  On Nov 10 the owner settled tenancy: shared by default, a dedicated deployment
  on request, and a key per Postern kept outside the database
  ([reasons](docs/designs/storage.md#tenancy-shared-by-default-a-dedicated-copy-on-request)).

**Done when:** owners can invite/revoke audiences, resources are consistently
scoped, two-space isolation is demonstrated beyond the interface, and existing
training history, certificates and audit events survive the storage move.

## M3 Read-only agent access

**Outcome:** an approved AI agent can discover and read selected resources with
its own limited authority.

- [ ] **M3-01** Add named agent identities with accountable owners, separate
  credentials, explicit resource/action grants, expiry and revocation. Bound
  delegated access by the owner's current permissions.
- [ ] **M3-02** Expose authorized listing, search and retrieval through the
  resource API and an MCP adapter. Apply the same checks to metadata, indexes
  and content; validate credential audience and scope.
- [ ] **M3-03** Make external AI processing/export an explicit owner choice.
  Treat resource content as untrusted data that cannot expand authority. Record
  the agent's own identity in access/activity records.
- [ ] **M3-04** Verify denied resources cannot appear through search or content
  access; credentials expire/revoke as intended; and one real assistant can
  complete a useful read-only workflow.

**Done when:** an owner can grant, inspect and revoke a named agent's bounded
access without sharing a human browser session.

## M4 Rust folder client

**Outcome:** an owner connects a device and shares a selected folder with a
specific audience.

- [ ] **M4-01** Settle the first platform, transport and availability contract.
  Proposed pilot: portable Rust core, macOS first, outbound connection and a
  live read-only folder. Stored snapshots require a separate explicit choice.
  Owner direction, Nov 10: this client is the free tier. Files stay on the
  device and every conversion runs there; the hosted service never converts
  for it.
- [ ] **M4-02** Implement device enrollment, protected credential storage,
  selected-root preview, audience assignment, presence/last-seen status and
  visible pause/disconnect controls.
- [ ] **M4-03** Enforce grants on listings and reads. Use resource IDs and safe
  filesystem access; test traversal, symlink escape, replacement races, hidden
  secrets, transfer limits and interrupted reads.
- [ ] **M4-04** Verify device revocation, expired grants and offline behavior.
  Prepare signed distribution and an authenticated update path before general
  distribution; pilot a real folder with an invited recipient.

**Done when:** recipients can access only the selected resources while authorized,
and device unavailability or revocation has clear, verified behavior. Explain
that revocation cannot recall copies already downloaded.

## M5 Screen sharing

**Outcome:** a space can contain a host-approved live screen session.

- [ ] **M5-01** Evaluate [TailRemote](https://github.com/LewisOrton/tailremote)
  first (owner's preference, Dec 25, 2026), with
  [p2p.kiwi](https://github.com/dont-be-evil-company/p2p.kiwi) as the
  comparison: a pinned release of each, integration interfaces, license notices
  and security assumptions. Prototype before committing to embedding, forking or
  a delivery estimate.
  Start with a trial of the latest TailRemote release (v2.5.0 on Dec 25, 2026)
  on two devices the operator controls, using sample content, and record the
  exact version tested. The trial has yet to run. Check the following before
  considering an integration.
  - **License.** Review the project's AGPL-3.0 terms against the proposed
    distribution model before embedding or copying code.
  - **Who can connect.** The viewer needs only a browser, but the README says the
    viewing device must be on the host's Tailscale network, or on the same local
    network or VPN. Can an outside guest be admitted without joining the
    operator's private network? Check direct and relayed paths, encryption and
    what happens after the browser reconnects.
  - **Host approval and view-only access.** TailRemote is a remote desktop. Its
    [security policy](https://github.com/LewisOrton/tailremote/blob/main/SECURITY.md)
    says it intentionally has no per-session approval prompt in Tailscale mode,
    and we found no documented view-only mode. Find out whether Postern could add
    host approval, block remote control, stop sharing and remove one viewer.
    Measure how quickly revocation takes effect. Decide whether sessions
    must also expire automatically.
- [ ] **M5-02** Prove Postern-authorized admission, participant identity binding,
  removal of a connected participant, host stop and relay/network failure
  handling. A private invite-link page alone does not satisfy this task.
- [ ] **M5-03** Build and pilot view-only sessions with visible host controls,
  scoped activity records and a defined revocation deadline. Treat remote
  control as a separate future permission and design decision.

**Done when:** live-session permissions and stop/revoke behavior are enforced by
the integration, including after a participant has joined.

## M6 Bounded compute

**Outcome:** a person or agent can invoke one owner-approved computation.

- [ ] **M6-01** Select a real workload, intended audience and operator; define
  typed inputs/results, output ownership and cost responsibility.
- [ ] **M6-02** Prototype an isolated worker with CPU/GPU, memory, time, storage
  and spend limits; explicit network policy; cancellation; and scoped audit.
- [ ] **M6-03** Connect a named job capability to resource permissions. Verify
  unauthorized requests, quota exhaustion, cancellation and failure recovery
  before expanding beyond the pilot workload.

**Done when:** the chosen job completes within its permissions and limits, and
owners can observe and stop it. Arbitrary uploaded programs or remote shells
require a separate design.

## Cloud provider choice

**Outcome:** a chosen cloud provider and region for the hosted Postern service.
The owner placed this choice last on Nov 25, 2026, after the work above.

- [ ] **CP-01** Choose the cloud provider and region for the hosted service,
  using the traffic, storage and conversion needs measured by then and the
  prices current at the time. The comparison and costs stay in the private
  cloud plan; this roadmap records the decision's place in the order.

**Done when:** the owner has chosen the provider and region, and the choice is
recorded.
