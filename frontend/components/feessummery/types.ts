export interface PaymentMode {
  mode: string;
  count: number;
  amount: number;
}

export interface Statistics {
  totalStudents: number;
  totalSubmissions: number;
  totalAmountCollected: number;
  paymentModes: PaymentMode[];
}

export interface Submission {
  _id: string;
  studentRollNo: number;
  studentName: string;
  class: string;
  batch: string;
  amount: number;
  session: string;
  mode: string;
  dateOfReceipt: string;
  receiptNumber: string;
  UTR: string;
}

export interface Pagination {
  currentPage: number;
  totalPages: number;
  totalRecords: number;
  limit: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface DateBasedResponse {
  success: boolean;
  message: string;
  data: {
    filter: {
      date: string;
    };
    statistics: Statistics;
    submissions: Submission[];
    pagination: Pagination;
  };
}

export interface RollNumberBasedResponse {
  success: boolean;
  message: string;
  data: {
    filter: {
      minRollNumber: number;
    };
    statistics: Statistics;
  };
}

export interface SessionYear {
  _id: string;
  sessionYear: string;
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface SessionYearBasedResponse {
  success: boolean;
  message: string;
  data: {
    filter: {
      sessionYear: string;
    };
    statistics: Statistics;
  };
}

export type SearchMode = "rollNumber" | "sessionYear" | "date";
