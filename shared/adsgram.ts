export type AdType = "reward" | "int" | "task";

export interface AdOfferStatus {
  blockId: string;
  reward: number;
  used: number;
  cap: number | null;
  resetsAt: number | null;
}

export interface MelonStatus {
  balance: number;
  debug: boolean;
  serverNow: number;
  nextTaskAvailableAt: number;
  offers: Record<AdType, AdOfferStatus>;
  sessionStatus: string | null;
}
