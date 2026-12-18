export interface GSTInfo {
  CGST: number;
  SGST: number;
  IGST?: number;
  TAXABLE_VALUE: number;
  TOTAL_AMT_BF_TAX: number;
}

export interface Submission {
  amount: number;
  mode?: string;
  dateOfReceipt?: Date;
  receiptNumber?: string;
  UTR?: string;
  orderId?: string;
  paymentId?: string;
  signature?: string;
  GST_INFO: GSTInfo;
}

export interface FeesDetails {
  totalFees: number;
  discount: number;
  finalFees: number;
  approvedBy: string;
  baseDiscount?: number;
  paidAmount: number;
  dueDate?: string;
  isInstallmentExtraApplied?: boolean;
  pendingAmount: number;
  remarks: string;

  cwsat?: {
    rollNumber?: string;
    marks?: number;
    amount?: number;
  };

  one_time_pay_discount?: {
    approver?: string;
    amount?: number;
  };
  other_discount?: {
    approver?: string;
    amount?: number;
    reason?: string;
    references?: string;
  };

  status: "PAID" | "UNPAID" | "PARTIAL";

  submissions: Submission[];
}

export interface Invoice {
  name: string;
  invoiceNo: string;
  rollNumber: string;
  paymentID?: string;
  batch: string;
  amount: string;
  date: string;
  address: string;
  GST: GSTInfo;
  mode: string;
  desc?: string;
  course?: string;
  UTR?: string;
}

export interface IAdmissionRequests {
  _id: string;
  formNumber: number;
  name: string;
  class: string;
  mobileNumber: string;
  course: string;
  medium?: string;
  gender?: string;
  DOB?: string;
  category?: string;
  previousSchoolName?: string;
  board?: string;
  tShirtSize?: string;
  state?: string;
  district?: string;
  pinCode?: string;
  email?: string;
  programmeName?: string;
  emergencyContact?: string;
  whatsAppNumber?: string;
  city?: string;
  currentAddress?: string;
  permanentAddress?: string;
  howDidYouHearAboutUs?: string;
  stream?: string;
  counselorCode?: string;
  parent?: {
    fatherName?: string;
    motherName?: string;
    parentContact?: string;
    occupation?: string;
    email?: string;
    parentWhatsapp?: string;
  };
  image?: {
    public_id?: string;
    url?: string;
  };
  examCenter?: {
    address?: string;
    city?: string;
  };
  payment?: any;
  createdAt: string;
  feesStatus: string;
  sessionYear: string | any;
  admissionStatus?: String;
  CWSAT?: {
    formNumber?: number;
    isGiven: boolean;
    percentage: number;
    scholarship: number;
  };

  discount?: {
    isAlreadyDiscounted: boolean;
    amount: number;
    approvedby: string;
    remarks: string;
    references?: string;
  };
  one_time_pay_discount?: {
    approver?: string;
    amount?: number;
  };
}

export interface Printable {
  formNumber?: string | number;
  receipt?: string | number;
}

export interface FetchUsingQRID {
  rollNumber: number;
  amount: number;
  date: string;
}
export interface FetchUsingUTR {
  status: string;
  utr: string;
  date: string;
}

export interface FetchUsingRollNoAmountDates {
  rollNumber: number;
  amount: number;
  startDate: string;
  endDate: string;
  status: string;
}

export interface FetchedPayment {
  id: string;
  status: string;
  utr: string;
  amount: number;
  rollNo: number;
  firstname: string;
  generatedBy: string;
  productinfo: string;
  generatedFor: string;
}

export interface QRPaymentDetails {
  qrId: string;
  payments: FetchedPayment[];
}

export interface ReceiptManager {
  formNumber: number;
  formType: string;
  receiptNumber: string;
  generatedFor: string;
  generatedIn: string;
  notes: string;
  createdAt: string;
}
