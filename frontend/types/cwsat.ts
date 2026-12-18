// CWSAT Form Types
export interface CWSATPayment {
  amount: number;
  mode: string;
  dateOfReceipt: string;
  receiptNumber: string;
  UTR: string;
  GST_INFO: {
    CGST: number;
    SGST: number;
    TAXABLE_VALUE: number;
    TOTAL_AMT_BF_TAX: number;
  };
  razorpay: {
    orderId: string;
    paymentId: string;
    signature: string;
    rzp_status: string;
  };
}

export interface CWSATForm {
  _id: string;
  name: string;
  mobileNumber: string;
  cwsatFormNumber: string;
  fatherName: string;
  motherName?: string;
  address: string;
  sessionYear: string;
  mail: string;
  targetClass: string;
  isVerified: boolean;
  feesStatus: string;
  payment: CWSATPayment;
  dateOfTest: string;
  centerAllocated: string;
  dateOfFormSubmission: string;
  createdAt: string;
  updatedAt: string;
}

export interface CWSATCounts {
  totalFormsInSession: number;
  totalPaidForms: number;
  offlinePayments: number;
  onlinePayments: number;
}

export interface CWSATPagination {
  currentPage: number;
  totalPages: number;
  totalRecords: number;
  limit: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface CWSATFormsResponse {
  success: boolean;
  message: string;
  data: {
    forms: CWSATForm[];
    counts?: CWSATCounts;
    pagination: CWSATPagination;
  };
}

export interface CWSATSearchParams {
  formNumber?: string;
  mobileNumber?: string;
  fatherName?: string;
  motherName?: string;
  studentName?: string;
  sessionYear?: string;
  page: number;
  limit: number;
}

export interface CWSATExportParams {
  startDate: string;
  endDate: string;
  sessionYear?: string;
}

// Session Types
export interface SessionYear {
  _id: string;
  sessionYear: string;
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface CurrentSession {
  _id: string;
  sessionYear: SessionYear;
  sessionYearForFormSubmissions: SessionYear;
  sessionYearForDataFetch: SessionYear;
  rollNumberPrefix: number;
  totalFees: {
    nurture: number;
    achiever: number;
    enthuse: number;
    formFee: number;
  };
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface SessionDetailsResponse {
  success: boolean;
  message: string;
  data: {
    ALL_SESSIONS: SessionYear[];
    CURRENT_SESSION: CurrentSession;
  };
}

// CWSAT Statistics Types
export interface CWSATFormCounts {
  totalFormsSubmitted: number;
  unpaidFormsCount: number;
  totalFormsSubmittedAll: number;
  offlineForms: number;
  onlineForms: number;
}

export interface CWSATAmounts {
  totalAmountReceived: number;
  onlinePaymentAmount: number;
  offlinePaymentAmount: number;
}

export interface CWSATStatisticsData {
  sessionYear: string;
  formCounts: CWSATFormCounts;
  amounts: CWSATAmounts;
}

export interface CWSATStatisticsResponse {
  success: boolean;
  message: string;
  data: CWSATStatisticsData;
}
