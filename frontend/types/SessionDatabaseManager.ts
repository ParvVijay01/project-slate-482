export interface SessionDataResponse {
  data: SessionData;
}

export interface ExamCenters {
  address: string;
  city: string;
  admission_open: boolean;
}

export interface WebSettings {
  exam_centers: ExamCenters[];
}

export interface SessionData {
  ALL_SESSIONS: Session[];
  CURRENT_SESSION: CurrentSession;
  counters: Counter[];
}

export interface Session {
  _id: string;
  sessionYear: string;
  counter: number;
  rollNumberPrefix: number;
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface CurrentSession {
  _id: string;

  sessionYear: Session;
  sessionYearForFormSubmissions: Session;
  sessionYearForDataFetch: Session;

  formSubmissionSessionYears: FormSubmissionSessionYears;
  receiptCounters: ReceiptCounters;

  baseDiscounts?: BaseDiscounts;
  one_time_pay?: number;
  reg_time_pay?: number;

  rollNumberPrefix: number;
  totalFees: TotalFees;

  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface BaseDiscounts {
  nurture: number;
  achiever: number;
  enthuse: number;
  formFee: number;
  nts_fees: number;
}

export interface FormSubmissionSessionYears {
  nurture: Session;
  enthuse: Session;
  achiever: Session;
  nts: Session;
  study_material: Session;
}

export interface ReceiptCounters {
  nurture: ReceiptCounter;
  enthuse: ReceiptCounter;
  achiever: ReceiptCounter;
  nts: ReceiptCounter;
  study_material: ReceiptCounter;
}

export interface ReceiptCounter {
  counter: number;
  rollNumber: number;
}

export interface TotalFees {
  nurture: number;
  achiever: number;
  enthuse: number;
  formFee: number;
  nts_fees: number;
}

export interface Counter {
  _id: string;
  key: string;
  seq: number;

  // Some counters contain these fields
  old_id?: string;
  __v?: number;
}
