import { createApp } from "./app.ts";

const port = Number(process.env.PORT ?? 3000);
Bun.serve({ port, fetch: createApp() });
console.log(`notes-api on http://localhost:${port}`);
