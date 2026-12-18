export interface FeeRecord {
  _id: string;
  studentRollNo: number;
  studentName?: string; // Optional since backend might not always include it
  sessionYear?: string;
  batch?: string;
  totalFees: number;
  discount: number;
  finalFees: number;
  approvedBy: string;
  paidAmount: number;
  dueDate: string;
  pendingAmount: number;
  status: "PAID" | "UNPAID" | "PARTIAL";
  submissions: FeeSubmission[];
  installments?: {
    first: {
      amount: number;
      dueDate: string | undefined;
    };
    second: {
      amount: number;
      dueDate: string | undefined;
    };
  };
  createdAt?: string;
  updatedAt?: string;
  remarks?: string;
  studentMobile?: string; // Student's mobile number
  parentMobile?: string;  // Parent's mobile number
}

export interface FeeSubmission {
  amount: number;
  mode: string;
  dateOfReceipt: string;
  receiptNumber: string;
  UTR?: string;
  remarks?: string;
}

// For simple fee record creation (legacy)
export interface SimpleFeeFormData {
  studentName: string;
  rollNumber: string;
  totalFee: string;
  installmentAmount: string;
  dueDate: string;
}

// For comprehensive fee creation with first installment
export interface FeeFormData {
  studentRollNo: string;
  totalFees: string;
  discount: string;
  approvedBy: string;
  dueDate: string;
  // First installment details
  firstInstallmentAmount: string;
  firstInstallmentMode: string;
  firstInstallmentDateOfReceipt: string;
  firstInstallmentUTR: string;
}

export interface PaymentData {
  paidAmount: string;
  paymentDate: string;
  dateOfReceipt: string;
  receiptNumber: string;
  UTR: string;
  mode: string;
  dueDate?: string;
  remark?: string;
}

export type FeeStatus = "paid" | "partial" | "pending";
