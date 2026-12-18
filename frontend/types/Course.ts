import { Session } from "./SessionDetails";
import { Batch } from "./Batch";

export interface Course {
  _id?: string;
  name: string;
  description?: string;
  enrollmentYear?: Session | string | null;
  rollNoStart?: number;
  medium?: "english" | "hindi" | "english + hindi";
  isMediumSpecific?: boolean;
  boardSpecific?: boolean;
  batches?: (Batch | string)[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CreateCoursePayload {
  name: string;
  description?: string;
  enrollmentYear?: string | null;
  rollNoStart?: number;
  medium?: "english" | "hindi" | "english + hindi";
  isMediumSpecific?: boolean;
  boardSpecific?: boolean;
  batches?: string[];
}

export interface UpdateCoursePayload extends Partial<CreateCoursePayload> {
  _id: string;
}
