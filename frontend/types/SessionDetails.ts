export interface Session {
  _id?: string;
  sessionYear: string;
  counter?: number;
  rollNumberPrefix?: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface SessionDatabaseManager {
  _id?: string;
  sessionYear: Session;
  sessionYearForFormSubmissions: Session;
  sessionYearForDataFetch: Session;
  formSubmissionSessionYears: FormSubmissionSessionYears;
  rollNumberPrefix: number;
  receiptCounters: {
    [key: string]: { [key: string]: { counter: string; rollNumber: number } };
  };
  totalFees: {
    nurture: number;
    achiever: number;
    enthuse: number;
    formFee: number;
  };
  createdAt?: Date;
  updatedAt?: Date;
}
export interface SessionDatabaseManagerString {
  _id?: string;
  sessionYear: string;
  sessionYearForFormSubmissions: string;
  formSubmissionSessionYears?: FormSubmissionSessionYears | any;
  sessionYearForDataFetch: string;
  rollNumberPrefix: number;
  totalFees: {
    nurture: number;
    achiever: number;
    enthuse: number;
    formFee: number;
    nts_fees: number;
  };
  createdAt?: Date;
  updatedAt?: Date;
}

export interface AllSessions {
  _id?: string;
  sessionYear: string;
  createdAt?: Date;
  updatedAt?: Date;
}

//update interfaces
export interface UpdateCurrentSession {
  _id: string;
}

export interface UpdateYearDetail {
  _id?: string;
  sessionYear: string;
  rollNumberPrefix: number;
  counter: number;
}

export interface FormSubmissionSessionYears {
  nurture: UpdateYearDetail;
  enthuse: UpdateYearDetail;
  achiever: UpdateYearDetail;
  nts: UpdateYearDetail;
  study_material: UpdateYearDetail;
}

export interface CreateNewSession {
  sessionYear: string;
  counter: number;
  rollNumberPrefix: number;
}
