# Notes API

A minimal HTTP service written with Bun, used as a sandbox repository.

- `bun run start` serves on port 3000 (`PORT` changes it).
- `GET /health` answers `{"ok":true}`.
- `GET /notes` lists the notes; `POST /notes` with `{"text":"..."}` adds one.
- Notes live in memory and are lost on restart.

Run `bun test` for the checks.
