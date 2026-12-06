import { NextResponse, type NextRequest } from "next/server";
import { accessCookie, findPlayerByCode, GAME_PATH } from "@/lib/game/session";

/**
 * Invitation link: /a-little-game-for-two/join?code=XXXX-XXXX-XXXX
 * Valid codes set the httpOnly access cookie; the code is then removed from
 * the address bar by the redirect.
 */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code") ?? "";
  const target = new URL(GAME_PATH, request.url);
  const session = code ? await findPlayerByCode(code).catch(() => null) : null;
  if (!session) {
    target.searchParams.set("join", "invalid");
    return NextResponse.redirect(target, 303);
  }
  target.hash = "journey";
  const response = NextResponse.redirect(target, 303);
  response.cookies.set(accessCookie.name, code.trim().toUpperCase(), accessCookie.options);
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
