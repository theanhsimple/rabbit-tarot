import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  EmotionCheckinRecord,
  GameRecord,
  MediaRecord,
  MissionProgressRecord,
  ParticipantRecord,
} from "../types";
import type { GameStore } from "./types";

/**
 * Supabase store (Postgres + private Storage bucket).
 *
 * Uses the service-role key on the server only. The game tables have Row
 * Level Security switched on with no policies, so the public anon key can
 * read nothing; access rules live in lib/game/service.ts. Schema:
 * supabase/migrations/20261206000000_little_game.sql.
 */

export const GAME_MEDIA_BUCKET = "game-media";

function must<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(`Supabase: ${result.error.message}`);
  return result.data as T;
}

export function createSupabaseStore(db: SupabaseClient): GameStore {
  const t = {
    games: () => db.from("game_games"),
    participants: () => db.from("game_participants"),
    progress: () => db.from("game_mission_progress"),
    checkins: () => db.from("game_emotion_checkins"),
    media: () => db.from("game_media_attachments"),
  };
  const bucket = () => db.storage.from(GAME_MEDIA_BUCKET);

  return {
    kind: "supabase",

    async getActiveGame() {
      return must(
        await t.games().select("*").eq("status", "active").order("start_date").limit(1).maybeSingle(),
      ) as GameRecord | null;
    },
    async createGame(game) {
      return must(await t.games().insert(game).select().single()) as GameRecord;
    },

    async getParticipant(id) {
      return must(await t.participants().select("*").eq("id", id).maybeSingle()) as ParticipantRecord | null;
    },
    async findParticipantByCodeHash(hash) {
      return must(
        await t.participants().select("*").eq("access_code_hash", hash).maybeSingle(),
      ) as ParticipantRecord | null;
    },
    async listParticipants(gameId) {
      return must(
        await t.participants().select("*").eq("game_id", gameId).order("role"),
      ) as ParticipantRecord[];
    },
    async createParticipant(p) {
      return must(await t.participants().insert(p).select().single()) as ParticipantRecord;
    },
    async updateParticipant(id, patch) {
      return must(await t.participants().update(patch).eq("id", id).select().single()) as ParticipantRecord;
    },

    async listProgress(ids) {
      if (!ids.length) return [];
      return must(await t.progress().select("*").in("participant_id", ids)) as MissionProgressRecord[];
    },
    async getProgress(participantId, missionId) {
      return must(
        await t.progress()
          .select("*")
          .eq("participant_id", participantId)
          .eq("mission_id", missionId)
          .maybeSingle(),
      ) as MissionProgressRecord | null;
    },
    async upsertProgress(p) {
      return must(
        await t.progress()
          .upsert({ ...p, updated_at: new Date().toISOString() }, { onConflict: "participant_id,mission_id" })
          .select()
          .single(),
      ) as MissionProgressRecord;
    },

    async listCheckins(ids) {
      if (!ids.length) return [];
      return must(await t.checkins().select("*").in("participant_id", ids)) as EmotionCheckinRecord[];
    },
    async getCheckin(participantId, missionId) {
      return must(
        await t.checkins()
          .select("*")
          .eq("participant_id", participantId)
          .eq("mission_id", missionId)
          .maybeSingle(),
      ) as EmotionCheckinRecord | null;
    },
    async upsertCheckin(c) {
      // recorded_at is set by the database on insert and kept on update
      // (see the trigger in the migration); edits only move updated_at.
      const { recorded_at: _ignored, ...rest } = c;
      void _ignored;
      return must(
        await t.checkins()
          .upsert({ ...rest, updated_at: new Date().toISOString() }, { onConflict: "participant_id,mission_id" })
          .select()
          .single(),
      ) as EmotionCheckinRecord;
    },

    async listMedia(ids) {
      if (!ids.length) return [];
      return must(await t.media().select("*").in("participant_id", ids)) as MediaRecord[];
    },
    async getMedia(id) {
      return must(await t.media().select("*").eq("id", id).maybeSingle()) as MediaRecord | null;
    },
    async saveMedia(meta, bytes) {
      const upload = await bucket().upload(meta.storage_path, bytes, {
        contentType: meta.mime_type,
        upsert: false,
      });
      if (upload.error) throw new Error(`Supabase storage: ${upload.error.message}`);
      try {
        return must(await t.media().insert(meta).select().single()) as MediaRecord;
      } catch (error) {
        await bucket().remove([meta.storage_path]);
        throw error;
      }
    },
    async readMedia(record) {
      const { data, error } = await bucket().download(record.storage_path);
      if (error || !data) throw new Error(`Supabase storage: ${error?.message ?? "missing file"}`);
      return new Uint8Array(await data.arrayBuffer());
    },
    async deleteMedia(record) {
      must(await t.media().delete().eq("id", record.id));
      await bucket().remove([record.storage_path]);
    },
  };
}
