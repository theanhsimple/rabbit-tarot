import type { ProgressStatus } from "./schedule";

export type { ProgressStatus } from "./schedule";

export type ParticipantRole = "player_01" | "player_02";
/** owner can manage invitations; player can only play */
export type ParticipantPermission = "owner" | "player";

export interface GameRecord {
  id: string;
  title: string;
  start_date: string;
  end_date: string;
  timezone: string;
  status: "active" | "archived";
}

export interface ParticipantRecord {
  id: string;
  game_id: string;
  /** Reserved for a future account system; access is by invitation today */
  user_id: string | null;
  display_name: string;
  role: ParticipantRole;
  permission: ParticipantPermission;
  /** sha256 of the invitation code; rotated to revoke access */
  access_code_hash: string | null;
  revoked_at: string | null;
  /** Lets the other player read my answers and media */
  share_responses: boolean;
  /** Lets the other player see my check-ins; joint charts need both */
  share_emotions: boolean;
  created_at: string;
}

export interface ResponseContent {
  text?: string;
  emoji?: string[];
  choices?: string[];
  /** Day 01 custom colour */
  color?: string;
  music?: { title?: string; url?: string };
  mediaIds?: string[];
}

export type ResponseType = "text" | "voice" | "image" | "music" | "emoji" | "choice";

export interface MissionProgressRecord {
  id: string;
  participant_id: string;
  mission_id: string;
  status: ProgressStatus;
  response_type: ResponseType[];
  response_content: ResponseContent;
  started_at: string | null;
  completed_at: string | null;
  updated_at: string;
}

export interface EmotionCheckinRecord {
  id: string;
  participant_id: string;
  mission_id: string;
  recorded_at: string;
  updated_at: string;
  mood_labels: string[];
  mood_score: number;
  energy_score: number;
  optional_note: string | null;
}

export type MediaType = "image" | "audio";

export interface MediaRecord {
  id: string;
  participant_id: string;
  mission_id: string;
  storage_path: string;
  media_type: MediaType;
  mime_type: string;
  size_bytes: number;
  created_at: string;
}
