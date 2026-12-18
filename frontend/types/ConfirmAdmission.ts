export interface ConfirmAdmission {
  _id?: string;
  formNumber: number;
  phaseid?: string;

  name: string;
  class: string;
  previousSchoolName: string;
  medium: string;
  DOB: string;
  board: string;
  course: string;

  gender: "MALE" | "FEMALE" | "OTHER";
  category: string;

  state: string;
  city: string;
  district: string;
  pinCode: string;

  permanentAddress: string;
  currentAddress: string;

  mobileNumber: string;
  whatsAppNumber: string;
  email?: string;

  tShirtSize: string;
  howDidYouHearAboutUs: string;
  programmeName: string;
  emergencyContact?: string;

  CWSAT?: {
    isGiven?: boolean;
    percentage?: number;
    scholarship?: number;
    formNumber?: string;
  };

  one_time_pay_discount?: {
    approver?: string;
    amount?: number;
  };
  discount?: {
    isAlreadyDiscounted?: boolean;
    approvedby?: string;
    amount?: number;
    remarks?: string;
    references?: string;
  };

  batch: string;

  parent: {
    occupation: string;
    fatherName: string;
    motherName: string;
    parentContact: string;
    email: string;
    parentWhatsapp: string;
  };

  image: {
    public_id: string;
    url: string;
  };

  sessionYear: string; // ObjectId as string

  feesStatus:
    | "PAID"
    | "UNPAID"
    | "PENDING_CONFIRMATION"
    | "FAILED"
    | "AUTHORIZED"
    | "PENDING_OFFLINE_VERIFICATION";

  payment: {
    amount: number;
    mode?: string;
    dateOfReceipt?: Date;
    receiptNumber?: string;
    UTR: string;

    GST_INFO: {
      CGST: number;
      SGST: number;
      TAXABLE_VALUE: number;
      TOTAL_AMT_BF_TAX: number;
    };

    razorpay: {
      orderId?: string;
      paymentId?: string;
      signature?: string;
      rzp_status?: string;
    };
  };

  examCenter: {
    address: string;
    city: string;
  };

  // discount?: {
  //   isAlreadyDiscounted: boolean;
  //   amount: number;
  //   approvedby: string;
  //   remarks: string;
  // };

  createdAt?: Date;
  updatedAt?: Date;
}

export interface Course {
  _id: string;
  name: string;
  description: string;
  enrollmentYear: string;
  rollNoStart: number;
  medium: string;
  isMediumSpecific: boolean;
  boardSpecific: boolean;
  batches: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Batch {
  _id: string;
  name: string;
  capacity: number;
  startDate: string;
  endDate: string;
  class: string;
  createdAt: string;
  updatedAt: string;
  __v: number;
  isAdmissionOpen: boolean;
  timing: string;
  gender: string;
  medium: string;
  priority: number;
  currentStrength: number;
  feeDueDateMaxLimit: string;
}

export interface Phase {
  _id: string;
  name: string;
  sessionYear: string;
  startDate: string;
  feeDueDateMaxLimit: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  course: Course;
  batches: Batch[];
}
