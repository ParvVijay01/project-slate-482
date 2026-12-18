export interface Batch {
  _id?: string;
  id?: string;
  name: string;
  capacity: number;
  currentStrength?: number;
  timing: "MORNING" | "EVENING";
  isAdmissionOpen: boolean;
  medium?: "ENGLISH" | "HINDI" | "COMBINED";
  gender?: "MALE" | "FEMALE" | "COMBINED";
  startDate?: Date | string;
  endDate?: Date | string;
  feeDueDateMaxLimit?: Date | string;
  class?: string;
  duration?: number;
  createdAt?: Date;
  priority?: number;
  updatedAt?: Date;
}

export interface PhaseAndBatch {
  phase: string;
  batches: Batch[];
}

export const Phases: { [key: string]: number } = {
  a: 1,
  b: 2,
  c: 3,
  d: 4,
  e: 5,
  f: 6,
  g: 7,
};

export const PhaseDates: { [key: string]: string } = {
  "1": "Starts 13 May & 7 June 2026",
  "2": "Starts 28 June & 5 July 2026",
  "3": "Starts 19 July 2026",
  "4": "Starts 26 July 2026",
  "5": "Starts 2 August 2026",
  "6": "Starts 9 August 2026",
  "7": "Starts 16 August 2026",
};
