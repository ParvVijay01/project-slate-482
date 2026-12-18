export interface AdmissionRequests {
  _id?: string;
  formNumber?: number;

  name: string;
  class: string;
  previousSchoolName?: string;
  medium?: string;
  DOB?: string;
  gender: "MALE" | "FEMALE" | "OTHER";
  category?: string;
  state?: string;
  city?: string;
  pinCode?: string;
  permanentAddress?: string;
  mobileNumber: string;
  email?: string;
  tShirtSize?: string;
  howDidYouHearAboutUs?: string;
  // programmeName?: string;
  emergencyContact?: string;

  parent: {
    occupation?: string;
    fatherName?: string;
    motherName?: string;
    parentContact: string;
    email?: string;
  };

  image?: {
    public_id?: string;
    url?: string;
  };

  sessionYear: string;

  feesStatus?: "PAID" | "UNPAID" | "PARTIAL";

  payment?: {
    amount?: number;
    mode?: string;
    dateOfReceipt?: Date;
    receiptNumber?: string;
    UTR?: string;
    razorpay?: {
      orderId?: string;
      paymentId?: string;
      signature?: string;
    };
  };

  createdAt?: Date;
  updatedAt?: Date;
}

export interface FeeSubmissionOTP {
  formNumber: number;
  code: number;
}

// Admission Form Types for Statistics and Display
export interface AdmissionPayment {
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
  razorpay?: {
    orderId: string;
    paymentId: string;
    signature: string;
    rzp_status: string;
  };
}

export interface AdmissionCWSAT {
  isGiven: boolean;
  percentage: number;
  scholarship: number;
}

export interface AdmissionParent {
  occupation: string;
  fatherName: string;
  motherName: string;
  parentContact: string;
  email: string;
  parentWhatsapp: string;
}

export interface AdmissionImage {
  public_id: string;
  url: string;
}

export interface AdmissionForm {
  _id: string;
  name: string;
  class: string;
  previousSchoolName: string;
  medium: string;
  DOB: string;
  board: string;
  course: string;
  gender: string;
  category: string;
  state: string;
  city: string;
  district: string;
  pinCode: string;
  permanentAddress: string;
  currentAddress: string;
  mobileNumber: string;
  whatsAppNumber: string;
  email: string;
  tShirtSize: string;
  howDidYouHearAboutUs: string;
  programmeName: string;
  emergencyContact: string;
  CWSAT: AdmissionCWSAT;
  batch: string;
  parent: AdmissionParent;
  image: AdmissionImage;
  sessionYear: string;
  feesStatus: string;
  payment: AdmissionPayment;
  date: string;
  createdAt: string;
  updatedAt: string;
  formNumber: number;
}

export interface AdmissionCounts {
  totalFormsInSession: number;
  totalPaidForms: number;
  totalReceivedAmount: number;
  offlineFormCount: number;
  offlinePaidFormCount: number;
  totalOfflineAmount: number;
  onlineFormCount: number;
  onlinePaidFormCount: number;
  totalOnlineAmount: number;
}

export interface AdmissionPagination {
  currentPage: number;
  totalPages: number;
  totalRecords: number;
  limit: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface AdmissionFormsResponse {
  success: boolean;
  message: string;
  data: {
    forms: AdmissionForm[];
    session: {
      _id: string;
      sessionYear: string;
      createdAt: string;
      updatedAt: string;
      __v: number;
    };
    counts: AdmissionCounts;
    pagination: AdmissionPagination;
  };
}

// Admission Statistics Types
export interface AdmissionStatisticsFormCounts {
  totalFormsSubmitted: number;
  totalPaidForms: number;
  unpaidFormsCount: number;
  offlineFormsCount: number;
  offlinePaidForms: number;
  amountReceivedFromOfflinePayments: number;
  onlineFormsCount: number;
  onlinePaidForms: number;
  amountReceivedFromOnlinePayments: number;
}

export interface AdmissionStatisticsResponse {
  success: boolean;
  message: string;
  data: {
    sessionYearId: string;
    sessionYear: {
      _id: string;
      sessionYear: string;
      createdAt: string;
      updatedAt: string;
      __v: number;
    };
    formCounts: AdmissionStatisticsFormCounts;
  };
}

// ENROLLMENT TYPES =====================================================

export interface BaseDiscount {
  _id?: string;
  key: string;
  seq: number;
}

export interface EnrollmentData {
  baseDiscounts: BaseDiscount[];
}

// Date Range Admission Stats Types
export interface AdmissionDateRangeCounts {
  totalForms: number;
  totalPaidForms: number;
  totalReceivedAmount: number;
  offlineFormCount: number;
  offlinePaidFormCount: number;
  totalOfflineAmount: number;
  onlineFormCount: number;
  onlinePaidFormCount: number;
  totalOnlineAmount: number;
}

export interface AdmissionDateRangeFilters {
  startDate: string;
  endDate: string;
}

export interface AdmissionDateRangeResponse {
  success: boolean;
  message: string;
  data: {
    forms: AdmissionForm[];
    counts: AdmissionDateRangeCounts;
    pagination: AdmissionPagination;
    filters: AdmissionDateRangeFilters;
  };
}

