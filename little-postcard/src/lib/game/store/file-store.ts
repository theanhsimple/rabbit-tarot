import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type {
  EmotionCheckinRecord,
  GameRecord,
  MediaRecord,
  MissionProgressRecord,
  ParticipantRecord,
} from "../types";
import type { GameStore } from "./types";

/**
 * Development store: one JSON file plus a media folder on local disk
 * (default `.data/little-game/`, git-ignored). Used by `npm run dev` and the
 * end-to-end checks so the game works without a Supabase project.
 * Not for production: serverless hosts have no persistent disk.
 */

interface FileData {
  games: GameRecord[];
  participants: ParticipantRecord[];
  progress: MissionProgressRecord[];
  checkins: EmotionCheckinRecord[];
  media: MediaRecord[];
}

const empty = (): FileData => ({ games: [], participants: [], progress: [], checkins: [], media: [] });

export function createFileStore(dir: string): GameStore {
  const dataFile = path.join(dir, "game.json");
  const mediaDir = path.join(dir, "media");
  // Serialise every read-modify-write so concurrent requests can't clobber each other.
  let queue: Promise<unknown> = Promise.resolve();

  async function load(): Promise<FileData> {
    try {
      return { ...empty(), ...JSON.parse(await readFile(dataFile, "utf8")) };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return empty();
      throw error;
    }
  }

  async function save(data: FileData) {
    await mkdir(dir, { recursive: true });
    const tmp = `${dataFile}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(data, null, 2));
    await rename(tmp, dataFile);
  }

  function mutate<T>(fn: (data: FileData) => T): Promise<T> {
    const run = queue.then(async () => {
      const data = await load();
      const result = fn(data);
      await save(data);
      return result;
    });
    queue = run.catch(() => undefined);
    return run;
  }

  const read = async () => {
    await queue;
    return load();
  };
  const now = () => new Date().toISOString();
  const mediaPath = (record: MediaRecord) => {
    const resolved = path.resolve(mediaDir, record.storage_path);
    if (!resolved.startsWith(path.resolve(mediaDir) + path.sep)) throw new Error("Invalid media path");
    return resolved;
  };

  return {
    kind: "file",

    async getActiveGame() {
      return (await read()).games.find((g) => g.status === "active") ?? null;
    },
    createGame(game) {
      return mutate((d) => {
        const record = { ...game, id: randomUUID() };
        d.games.push(record);
        return record;
      });
    },

    async getParticipant(id) {
      return (await read()).participants.find((p) => p.id === id) ?? null;
    },
    async findParticipantByCodeHash(hash) {
      return (await read()).participants.find((p) => p.access_code_hash === hash) ?? null;
    },
    async listParticipants(gameId) {
      return (await read()).participants.filter((p) => p.game_id === gameId);
    },
    createParticipant(p) {
      return mutate((d) => {
        const record = { ...p, id: randomUUID(), created_at: now() };
        d.participants.push(record);
        return record;
      });
    },
    updateParticipant(id, patch) {
      return mutate((d) => {
        const record = d.participants.find((p) => p.id === id);
        if (!record) throw new Error("Participant not found");
        Object.assign(record, patch);
        return { ...record };
      });
    },

    async listProgress(ids) {
      return (await read()).progress.filter((p) => ids.includes(p.participant_id));
    },
    async getProgress(participantId, missionId) {
      return (
        (await read()).progress.find(
          (p) => p.participant_id === participantId && p.mission_id === missionId,
        ) ?? null
      );
    },
    upsertProgress(p) {
      return mutate((d) => {
        const existing = d.progress.find(
          (r) => r.participant_id === p.participant_id && r.mission_id === p.mission_id,
        );
        if (existing) {
          Object.assign(existing, p, { updated_at: now() });
          return { ...existing };
        }
        const record = { ...p, id: randomUUID(), updated_at: now() };
        d.progress.push(record);
        return record;
      });
    },

    async listCheckins(ids) {
      return (await read()).checkins.filter((c) => ids.includes(c.participant_id));
    },
    async getCheckin(participantId, missionId) {
      return (
        (await read()).checkins.find(
          (c) => c.participant_id === participantId && c.mission_id === missionId,
        ) ?? null
      );
    },
    upsertCheckin(c) {
      return mutate((d) => {
        const existing = d.checkins.find(
          (r) => r.participant_id === c.participant_id && r.mission_id === c.mission_id,
        );
        if (existing) {
          // recorded_at keeps the first check-in time; edits only move updated_at
          Object.assign(existing, { ...c, recorded_at: existing.recorded_at, updated_at: now() });
          return { ...existing };
        }
        const record = { ...c, id: randomUUID(), recorded_at: c.recorded_at ?? now(), updated_at: now() };
        d.checkins.push(record);
        return record;
      });
    },

    async listMedia(ids) {
      return (await read()).media.filter((m) => ids.includes(m.participant_id));
    },
    async getMedia(id) {
      return (await read()).media.find((m) => m.id === id) ?? null;
    },
    async saveMedia(meta, bytes) {
      const record: MediaRecord = { ...meta, created_at: now() };
      const file = mediaPath(record);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, bytes);
      return mutate((d) => {
        d.media.push(record);
        return record;
      });
    },
    async readMedia(record) {
      return new Uint8Array(await readFile(mediaPath(record)));
    },
    async deleteMedia(record) {
      await rm(mediaPath(record), { force: true });
      await mutate((d) => {
        d.media = d.media.filter((m) => m.id !== record.id);
      });
    },
  };
}
