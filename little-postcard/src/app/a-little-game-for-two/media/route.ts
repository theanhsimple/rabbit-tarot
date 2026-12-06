import { NextResponse, type NextRequest } from "next/server";
import { uploadMedia } from "@/lib/game/service";
import { gameNow, getPlayerSession } from "@/lib/game/session";

/** Upload a photo or voice note for one mission (multipart: missionId, file). */
export async function POST(request: NextRequest) {
  // Same-origin only (route handlers don't get the Server Action CSRF check)
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host")) {
    return NextResponse.json({ ok: false, error: "Yêu cầu không hợp lệ." }, { status: 403 });
  }
  const session = await getPlayerSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Bạn cần mã mời để tham gia hành trình này." }, { status: 401 });
  }
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > 11 * 1024 * 1024) {
    return NextResponse.json({ ok: false, error: "Tệp lớn hơn 10 MB. Bạn thử một tệp nhỏ hơn nhé." }, { status: 413 });
  }
  try {
    const form = await request.formData();
    const missionId = String(form.get("missionId") ?? "");
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ ok: false, error: "Chưa có tệp nào được chọn." }, { status: 400 });
    }
    const result = await uploadMedia(session, missionId, file, gameNow());
    return NextResponse.json(result, { status: result.ok ? 201 : 400 });
  } catch (error) {
    console.error("[little-game] upload", error);
    return NextResponse.json({ ok: false, error: "Tải tệp lên chưa được. Bạn thử lại nhé." }, { status: 500 });
  }
}
