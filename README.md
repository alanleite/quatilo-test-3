# Notes API

A minimal HTTP service written with Bun, used as a sandbox repository.

- `bun run start` serves on port 3000 (`PORT` changes it).
- `GET /health` answers `{"ok":true}`.
- `GET /notes` lists the notes; `POST /notes` with `{"text":"..."}` adds one.
- `GET /notes/search?q=<text>` returns only the notes whose content contains the text, in listing order. It is the one route that needs authentication: `Authorization: Bearer <token>` of an integrator with the search released (unknown tokens get 401, integrators without the release get 403). Integrators come as JSON in `INTEGRATORS` (e.g. `[{"id":"a","token":"secret","searchEnabled":true}]`); with none set, the search is off for everyone.
- Notes live in memory and are lost on restart.

Run `bun test` for the checks.
