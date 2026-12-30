export type AdType = "reward" | "int" | "task" | "spin";

export interface AdOfferStatus {
  blockId: string;
  reward: number;
  used: number;
  cap: number | null;
  resetsAt: number | null;
}

export interface MesobeStatus {
  telegramId: string;
  balance: number;
  totalWatched: number;
  debug: boolean;
  serverNow: number;
  nextTaskAvailableAt: number;
  offers: Record<AdType, AdOfferStatus>;
  rate: { etbPerMesobe: number };
  channels: { community: string | null; payoutProofs: string | null };
  sessionStatus: string | null;
}
