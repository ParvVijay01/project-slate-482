import { Course } from "./Course";
import { Batch } from "./Batch";

export interface Phase {
  _id?: string;
  name: string;
  code?: number;
  course: Course | string;
  batches?: (Batch | string)[];
  isActive?: boolean;
  startDate?: string;
  feeDueDateMaxLimit?: string;
  sessionYear?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CreatePhasePayload {
  name: string;
  code?: number;
  course: string;
  batches?: string[];
  isActive?: boolean;
  startDate?: string;
  feeDueDateMaxLimit?: string;
  sessionYear?: string;
}

export interface UpdatePhasePayload extends Partial<CreatePhasePayload> {
  _id: string;
}
