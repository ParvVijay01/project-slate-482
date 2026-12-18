export interface ExtraDiscount {
  isAlreadyDiscounted?: boolean;
  amount?: number;
  approvedby?: string;
  remarks?: string;
  references?: string;
}

export interface CWSAT_DISCOUNT {
  isGiven?: boolean;
  formNumber?: number;
  marks?: number;
  amount?: number;
}

export interface OTP_DISCOUNT {
  approver: string;
  amount: number;
}
