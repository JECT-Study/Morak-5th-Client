import { backendFetch, toRouteResponse } from "@/shared/api/backend";

export async function PUT(
  request: Request,
  { params }: RouteContext<"/api/challenges/[id]/chat/read">,
) {
  const { id } = await params;
  const raw = await request.text();
  let body: unknown;
  try {
    body = raw.trim() ? JSON.parse(raw) : undefined;
  } catch {
    return Response.json(
      {
        success: false,
        data: null,
        error: { code: "INVALID_REQUEST", message: "요청을 확인해 주세요." },
      },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  return toRouteResponse(
    await backendFetch<Record<string, never>>(`/challenges/${encodeURIComponent(id)}/chat/read`, {
      method: "PUT",
      json: body,
    }),
  );
}
