import type {
  EmotionCheckinRecord,
  GameRecord,
  MediaRecord,
  MissionProgressRecord,
  ParticipantRecord,
} from "../types";

export type GameStoreKind = "file" | "supabase";

export type ProgressUpsert = Omit<MissionProgressRecord, "id" | "updated_at">;
export type CheckinUpsert = Omit<EmotionCheckinRecord, "id" | "updated_at" | "recorded_at"> & {
  recorded_at?: string;
};
export type ParticipantPatch = Partial<
  Pick<
    ParticipantRecord,
    "display_name" | "access_code_hash" | "revoked_at" | "share_responses" | "share_emotions"
  >
>;

/**
 * Persistence for the game. Only server code talks to a store, and every
 * read is scoped by participant id by the caller (see lib/game/service.ts),
 * which decides what the other player is allowed to see.
 *
 * Progress and check-ins are unique per (participant, mission): writes are
 * upserts, so a mission can never be completed twice.
 */
export interface GameStore {
  kind: GameStoreKind;

  getActiveGame(): Promise<GameRecord | null>;
  createGame(game: Omit<GameRecord, "id">): Promise<GameRecord>;

  getParticipant(id: string): Promise<ParticipantRecord | null>;
  findParticipantByCodeHash(hash: string): Promise<ParticipantRecord | null>;
  listParticipants(gameId: string): Promise<ParticipantRecord[]>;
  createParticipant(p: Omit<ParticipantRecord, "id" | "created_at">): Promise<ParticipantRecord>;
  updateParticipant(id: string, patch: ParticipantPatch): Promise<ParticipantRecord>;

  listProgress(participantIds: string[]): Promise<MissionProgressRecord[]>;
  getProgress(participantId: string, missionId: string): Promise<MissionProgressRecord | null>;
  upsertProgress(p: ProgressUpsert): Promise<MissionProgressRecord>;

  listCheckins(participantIds: string[]): Promise<EmotionCheckinRecord[]>;
  getCheckin(participantId: string, missionId: string): Promise<EmotionCheckinRecord | null>;
  upsertCheckin(c: CheckinUpsert): Promise<EmotionCheckinRecord>;

  listMedia(participantIds: string[]): Promise<MediaRecord[]>;
  getMedia(id: string): Promise<MediaRecord | null>;
  saveMedia(meta: Omit<MediaRecord, "created_at">, bytes: Uint8Array): Promise<MediaRecord>;
  readMedia(record: MediaRecord): Promise<Uint8Array>;
  deleteMedia(record: MediaRecord): Promise<void>;
}
