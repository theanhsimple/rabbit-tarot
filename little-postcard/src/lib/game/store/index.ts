import "server-only";
import path from "node:path";
import type { GameStore, GameStoreKind } from "./types";

export type { GameStore } from "./types";

/**
 * Picks the game store from GAME_STORE ("file" | "supabase").
 *
 * Unset: `next dev` uses the local file store; production uses Supabase and
 * fails loudly if it is not configured, so private answers never land on a
 * throwaway disk by accident.
 */
function resolveKind(): GameStoreKind {
  const configured = process.env.GAME_STORE;
  if (configured === "file" || configured === "supabase") return configured;
  if (configured) throw new Error(`Unknown GAME_STORE "${configured}". Use "file" or "supabase".`);
  return process.env.NODE_ENV === "development" ? "file" : "supabase";
}

let store: Promise<GameStore> | undefined;

export function getGameStore(): Promise<GameStore> {
  store ??= (async () => {
    if (resolveKind() === "supabase") {
      // Vercel's Supabase integration sets both names; either works.
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
      const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (!url || !key) {
        throw new Error(
          "A Little Game for Two needs Supabase: set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (see .env.example), or GAME_STORE=file for local development.",
        );
      }
      const [{ createClient }, { createSupabaseStore }] = await Promise.all([
        import("@supabase/supabase-js"),
        import("./supabase-store"),
      ]);
      return createSupabaseStore(
        createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }),
      );
    }
    const { createFileStore } = await import("./file-store");
    const dir = process.env.GAME_DATA_DIR ?? path.join(process.cwd(), ".data", "little-game");
    return createFileStore(dir);
  })();
  store.catch(() => {
    store = undefined;
  });
  return store;
}
