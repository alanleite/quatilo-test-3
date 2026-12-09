// The service's routes as one fetch handler, so tests call it without a port.
export type Note = { id: number; text: string };

export function createApp() {
  const notes: Note[] = [];
  return async function handle(request: Request): Promise<Response> {
    const { pathname } = new URL(request.url);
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
    return Response.json({ error: "not found" }, { status: 404 });
  };
}
