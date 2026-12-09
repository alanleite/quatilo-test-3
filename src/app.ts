// The service's routes as one fetch handler, so tests call it without a port.
export type Note = { id: number; text: string };

// An integrator of the API. `searchEnabled` is the per-integrator control that
// releases the text search to each of them in the experiment.
export type Integrator = { id: string; token: string; searchEnabled: boolean };

export type AppOptions = { integrators?: Integrator[] };

// Integrators identify themselves with a bearer token; unknown tokens stay out.
function integratorFor(request: Request, integrators: Integrator[]) {
  const match = /^bearer (.+)$/i.exec(request.headers.get("authorization") ?? "");
  if (match === null) return null;
  return integrators.find((integrator) => integrator.token === match[1]) ?? null;
}

export function createApp(options: AppOptions = {}) {
  const notes: Note[] = [];
  const integrators = options.integrators ?? [];
  return async function handle(request: Request): Promise<Response> {
    const { pathname, searchParams } = new URL(request.url);
    if (pathname === "/health" && request.method === "GET")
      return Response.json({ ok: true });
    if (pathname === "/notes" && request.method === "GET")
      return Response.json(notes);
    if (pathname === "/notes" && request.method === "POST") {
      const body = await request.json().catch(() => null);
      const text = typeof body?.text === "string" ? body.text.trim() : "";
      if (text === "")
        return Response.json({ error: "text is required" }, { status: 400 });
      const note = { id: notes.length + 1, text };
      notes.push(note);
      return Response.json(note, { status: 201 });
    }
    if (pathname === "/notes/search" && request.method === "GET") {
      const integrator = integratorFor(request, integrators);
      if (integrator === null)
        return Response.json({ error: "unauthorized" }, { status: 401 });
      if (!integrator.searchEnabled)
        return Response.json({ error: "forbidden" }, { status: 403 });
      const query = searchParams.get("q") ?? "";
      if (query === "")
        return Response.json({ error: "q is required" }, { status: 400 });
      // Direct query over the notes in memory, without indexing and without
      // ranking: every note whose content contains the text, in listing order.
      return Response.json(notes.filter((note) => note.text.includes(query)));
    }
    return Response.json({ error: "not found" }, { status: 404 });
  };
}
