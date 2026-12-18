export interface BankDetails {
  accountNumber: string;
  ifscCode: string;
  accountHolderName: string;
  bankName: string;
}

export interface RefundDetails {
  refundAmount: number;
  refundAccepted: boolean;
  refundProcessed: boolean;
  refundApprovedBy: string;
  refundRequestDate: Date | null;
  refundAcceptenceDate: Date | null;
  refundProcessedDate: Date | null;
}

export interface AdmissionCancellation {
  _id: string;
  rollNumber: number;
  name: string;
  batch: string;
  sessionYear: string;
  course: string;
  reason: string;
  cancellationRequesDate: Date;
  cancellationProcessDate: Date;
  admissionCancelled: boolean;
  cancellationRequestApprovedBy: string;
  bankDetails: BankDetails;
  refundDetails: RefundDetails;
}
