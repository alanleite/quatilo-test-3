import { createApp, type Integrator } from "./app.ts";

const port = Number(process.env.PORT ?? 3000);

// Integrators with the search released to them, as JSON in `INTEGRATORS`
// (e.g. `[{"id":"a","token":"secret","searchEnabled":true}]`). The default
// keeps the search off for everyone until the experiment releases it.
const integrators: Integrator[] = (() => {
  try {
    const parsed = JSON.parse(process.env.INTEGRATORS ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
})();

Bun.serve({ port, fetch: createApp({ integrators }) });
console.log(`notes-api on http://localhost:${port}`);
