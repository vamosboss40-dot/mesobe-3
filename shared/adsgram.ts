export type AdType = "reward" | "int" | "task";

export interface AdOfferStatus {
  blockId: string;
  reward: number;
  used: number;
  cap: number | null;
  resetsAt: number | null;
}

export interface MelonStatus {
  telegramId: string;
  balance: number;
  totalWatched: number;
  debug: boolean;
  serverNow: number;
  nextTaskAvailableAt: number;
  offers: Record<AdType, AdOfferStatus>;
  rate: { etbPerMesobe: number };
  sessionStatus: string | null;
}
