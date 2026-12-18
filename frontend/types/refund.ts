export interface BankDetails {
  accountHolderName?: string;
  accountNumber?: string;
  IFSC?: string;
}

export interface RefundSubmission {
  mode?: string;
  refundDate?: Date;
  receiptNumber?: string;
  UTR: string;
  transactionId: string;
  bankDetails?: BankDetails;
}
export interface Refund {
  _id: string;
  rollNumber: number;
  refundAmount: number;
  reason?: string;
  status: string;
  approvedBy: string;
  submission: RefundSubmission;
}
