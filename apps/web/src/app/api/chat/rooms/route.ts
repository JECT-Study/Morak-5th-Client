import type { ChatRoomList } from "@/features/chat/chat-api";
import { backendFetch, toRouteResponse } from "@/shared/api/backend";

export async function GET(request: Request) {
  const incoming = new URL(request.url).searchParams;
  const query = new URLSearchParams();
  for (const key of ["status", "q"]) {
    const value = incoming.get(key);
    if (value) query.set(key, value);
  }
  const search = query.size ? `?${query}` : "";
  return toRouteResponse(await backendFetch<ChatRoomList>(`/chat/rooms${search}`));
}
