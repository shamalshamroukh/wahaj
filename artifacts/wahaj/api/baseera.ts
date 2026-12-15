import { handleBaseeraReport } from "@workspace/baseera/server";

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== "POST") {
      return Response.json(
        { error: "Method not allowed." },
        { status: 405, headers: { allow: "POST" } },
      );
    }

    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().includes("application/json")) {
      return Response.json({ error: "A JSON request body is required." }, { status: 400 });
    }

    const rawBody = await request.text();
    if (rawBody.length > 12_000) {
      return Response.json({ error: "The report request is too large." }, { status: 400 });
    }

    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return Response.json({ error: "The report request is not valid JSON." }, { status: 400 });
    }

    const result = await handleBaseeraReport({
      body,
      authorization: request.headers.get("authorization"),
      env: process.env,
    });

    return Response.json(result.body, {
      status: result.status,
      headers: result.headers,
    });
  },
};
