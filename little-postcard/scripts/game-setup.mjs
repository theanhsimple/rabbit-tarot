#!/usr/bin/env node
/**
 * Sets up "A Little Game for Two": creates the game and the two players and
 * prints each player's invitation code and link (codes are shown only here;
 * only their hashes are stored).
 *
 *   npm run game:setup -- --me "Anh" --you "Em" [--site https://your-site]
 *   npm run game:setup -- --new-code player_02     # replace one player's code
 *
 * Store: Supabase when SUPABASE_SERVICE_ROLE_KEY is set (and GAME_STORE is
 * not "file"), otherwise the local development file store.
 * Reads .env.local automatically.
 */
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

const { values: args } = parseArgs({
  options: {
    me: { type: "string" },
    you: { type: "string" },
    site: { type: "string" },
    "new-code": { type: "string" },
  },
});

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
function code() {
  let out = "";
  for (const b of randomBytes(12)) out += ALPHABET[b & 31];
  return `${out.slice(0, 4)}-${out.slice(4, 8)}-${out.slice(8, 12)}`;
}
const hash = (c) => createHash("sha256").update(`little-game:${c}`).digest("hex");

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const useSupabase = process.env.GAME_STORE === "supabase" || (process.env.GAME_STORE !== "file" && !!serviceKey);
const site = (args.site ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/* ---- tiny store adapters (same tables/shape as src/lib/game/store) ---- */

async function fileStore() {
  const dir = process.env.GAME_DATA_DIR ?? path.join(process.cwd(), ".data", "little-game");
  const file = path.join(dir, "game.json");
  let data;
  try {
    data = JSON.parse(await readFile(file, "utf8"));
  } catch {
    data = { games: [], participants: [], progress: [], checkins: [], media: [] };
  }
  const save = async () => {
    await mkdir(dir, { recursive: true });
    await writeFile(file, JSON.stringify(data, null, 2));
  };
  return {
    label: `file (${file})`,
    async activeGame() { return data.games.find((g) => g.status === "active") ?? null; },
    async createGame(g) { const r = { ...g, id: randomUUID() }; data.games.push(r); await save(); return r; },
    async participants(gameId) { return data.participants.filter((p) => p.game_id === gameId); },
    async createParticipant(p) { const r = { ...p, id: randomUUID(), created_at: new Date().toISOString() }; data.participants.push(r); await save(); return r; },
    async setCode(id, h) { const p = data.participants.find((x) => x.id === id); p.access_code_hash = h; p.revoked_at = null; await save(); },
  };
}

async function supabaseStore() {
  if (!supabaseUrl || !serviceKey) throw new Error("Set NEXT_PUBLIC_SUPABASE_URL (or SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY.");
  const { createClient } = await import("@supabase/supabase-js");
  const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const must = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
  return {
    label: `supabase (${new URL(supabaseUrl).host})`,
    async activeGame() { return must(await db.from("game_games").select("*").eq("status", "active").limit(1).maybeSingle()); },
    async createGame(g) { return must(await db.from("game_games").insert(g).select().single()); },
    async participants(gameId) { return must(await db.from("game_participants").select("*").eq("game_id", gameId).order("role")); },
    async createParticipant(p) { return must(await db.from("game_participants").insert(p).select().single()); },
    async setCode(id, h) { must(await db.from("game_participants").update({ access_code_hash: h, revoked_at: null }).eq("id", id)); },
  };
}

const store = useSupabase ? await supabaseStore() : await fileStore();
console.log(`Store: ${store.label}\n`);

const printInvite = (name, role, c) =>
  console.log(`${role === "player_01" ? "Player 01" : "Player 02"} · ${name}\n  Mã mời: ${c}\n  Link:   ${site}/a-little-game-for-two/join?code=${c}\n`);

let game = await store.activeGame();

if (args["new-code"]) {
  if (!game) throw new Error("No game yet. Run setup with --me and --you first.");
  const p = (await store.participants(game.id)).find((x) => x.role === args["new-code"] || x.display_name === args["new-code"]);
  if (!p) throw new Error(`No player "${args["new-code"]}". Use player_01 or player_02.`);
  const c = code();
  await store.setCode(p.id, hash(c));
  console.log("Mã cũ đã ngừng hoạt động. Mã mới:\n");
  printInvite(p.display_name, p.role, c);
  process.exit(0);
}

if (game) {
  const players = await store.participants(game.id);
  console.log(`Game already set up: ${game.title} (${game.start_date} → ${game.end_date})`);
  for (const p of players) console.log(`  ${p.role} · ${p.display_name}${p.revoked_at ? " (revoked)" : ""}`);
  console.log(`\nTo replace a code: npm run game:setup -- --new-code player_01|player_02`);
  process.exit(0);
}

if (!args.me || !args.you) {
  console.error('Usage: npm run game:setup -- --me "Name" --you "Name" [--site https://…]');
  process.exit(1);
}

game = await store.createGame({
  title: "A Little Game for Two",
  start_date: "2026-12-05",
  end_date: "2026-12-24",
  timezone: "Asia/Ho_Chi_Minh",
  status: "active",
});

for (const [name, role, permission] of [[args.me, "player_01", "owner"], [args.you, "player_02", "player"]]) {
  const c = code();
  await store.createParticipant({
    game_id: game.id,
    user_id: null,
    display_name: name.slice(0, 40),
    role,
    permission,
    access_code_hash: hash(c),
    revoked_at: null,
    share_responses: false,
    share_emotions: false,
  });
  printInvite(name, role, c);
}
console.log("Giữ các mã này ở nơi riêng tư. Mỗi người chỉ cần mở link của mình một lần trên mỗi thiết bị.");
