/**
 * The serialisable view of the journey sent to the browser. Built on the
 * server by lib/game/service.ts, which leaves out anything the other player
 * has not chosen to share.
 */
import type { JourneySnapshot, ProgressStatus } from "./schedule";
import type { ParticipantPermission, ParticipantRole, ResponseContent, ResponseType } from "./types";

export interface MediaView {
  id: string;
  missionId: string;
  type: "image" | "audio";
  url: string;
  createdAt: string;
}

export interface ProgressView {
  missionId: string;
  status: ProgressStatus;
  responseTypes: ResponseType[];
  content: ResponseContent;
  startedAt: string | null;
  completedAt: string | null;
  updatedAt: string;
  media: MediaView[];
}

export interface CheckinView {
  missionId: string;
  day: number;
  recordedAt: string;
  updatedAt: string;
  moodLabels: string[];
  moodScore: number;
  energyScore: number;
  note: string | null;
}

export interface PlayerView {
  id: string;
  name: string;
  role: ParticipantRole;
  /** "Player 01" / "Player 02" */
  label: string;
  shareResponses: boolean;
  shareEmotions: boolean;
}

export interface PartnerView extends PlayerView {
  active: boolean;
  /** Mission status is always visible to the other player; content is not */
  statuses: Record<string, ProgressStatus>;
  completed: number;
}

export interface ManagedParticipant {
  id: string;
  name: string;
  role: ParticipantRole;
  label: string;
  revoked: boolean;
  isSelf: boolean;
}

export interface JourneyView {
  game: { title: string; startDate: string; endDate: string; timezone: string };
  snapshot: JourneySnapshot;
  me: PlayerView & { permission: ParticipantPermission };
  partner: PartnerView | null;
  myProgress: Record<string, ProgressView>;
  /** Present only when the other player shares their answers */
  partnerProgress: Record<string, ProgressView> | null;
  myCheckins: CheckinView[];
  /** Present only when the other player shares their check-ins */
  partnerCheckins: CheckinView[] | null;
  /** Both players agreed to a shared emotion view */
  jointView: boolean;
  /** Owner only */
  management: ManagedParticipant[] | null;
}

export const roleLabel = (role: ParticipantRole) => (role === "player_01" ? "Player 01" : "Player 02");
