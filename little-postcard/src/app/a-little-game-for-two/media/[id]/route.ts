import { readableMedia } from "@/lib/game/service";
import { getPlayerSession } from "@/lib/game/session";

/**
 * Streams a private photo or voice note after checking who is asking.
 * Files are never public: there are no shareable storage URLs. Supports
 * byte ranges, which Safari needs to play audio.
 */
export async function GET(request: Request, ctx: RouteContext<"/a-little-game-for-two/media/[id]">) {
  const { id } = await ctx.params;
  const session = await getPlayerSession();
  const found = session ? await readableMedia(session, id).catch(() => null) : null;
  if (!found) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });

  const { bytes, record } = found;
  const size = bytes.byteLength;
  const headers: Record<string, string> = {
    "Content-Type": record.mime_type,
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=3600",
    "X-Content-Type-Options": "nosniff",
    "Content-Disposition": "inline",
    "Content-Security-Policy": "default-src 'none'; sandbox",
  };

  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (range && (range[1] || range[2])) {
    let start = range[1] ? Number(range[1]) : size - Number(range[2]);
    let end = range[1] && range[2] ? Number(range[2]) : size - 1;
    start = Math.max(0, start);
    end = Math.min(end, size - 1);
    if (start > end) {
      return new Response(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${size}` } });
    }
    const chunk = bytes.slice(start, end + 1);
    return new Response(chunk.buffer as ArrayBuffer, {
      status: 206,
      headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(chunk.byteLength) },
    });
  }

  return new Response(bytes.slice().buffer as ArrayBuffer, {
    headers: { ...headers, "Content-Length": String(size) },
  });
}
