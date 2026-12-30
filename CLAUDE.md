<!-- gstack:begin team-init hash:3092da5a2c25d8e07a873f51d034a5029b879b9f -->
## gstack (recommended)
This project uses [gstack](https://github.com/garrytan/gstack) skills such as `/review` and `/gstack-ship`. Install: `git clone --depth 1 https://github.com/garrytan/gstack.git ~/.claude/skills/gstack && cd ~/.claude/skills/gstack && ./setup --team`
<!-- gstack:end team-init -->

## Testing

- Python: `.venv/bin/python -m pytest tests -q` (pytest; `tests/postern/` is the application suite, `tests/day1/` the measurement harness). Always `.venv/bin/python`, never bare `python3`.
- SPA: Node 24 must be on `PATH` for Vitest (see `dashboard/web/README.md#commands` for the office Mac fallback). `cd dashboard/web && bun run test` (Vitest) and `bun run build` (type-check + Vite build). Use Bun for the frontend.
- Status Worker: `cd status && bun install --frozen-lockfile && bun test`. Wrangler requires Node 24; see [local status checks](docs/runbooks/status.md#local-checks) for the office Mac runtime fallback.
- CI runs Python, SPA and status Worker checks in `.github/workflows/tests.yml` (pytest on macOS, where the converter runs under `sandbox-exec`, and `pytest-linux` on Ubuntu under bubblewrap; the status job also runs a Wrangler deployment dry run; the `private-files` job fails if a `docs-private/` folder is in the files or in any commit on any branch or tag).
