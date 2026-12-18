import { ConfirmAdmission } from "@/types/ConfirmAdmission";
import { FeesDetails } from "@/types/payment";

export const dummyAdmission: ConfirmAdmission = {
  _id: "672a8f9c4b2d5e1234567890",
  formNumber: 1001,

  name: "John Doe",
  class: "10",
  previousSchoolName: "ABC Public School",
  medium: "English",
  DOB: "2008-05-15",
  board: "CBSE",
  course: "Science",

  gender: "MALE",
  category: "GEN",

  state: "Rajasthan",
  city: "Kota",
  district: "Kota",
  pinCode: "324005",

  permanentAddress: "123 Main Street, Kota",
  currentAddress: "Hostel Block B, Kota",

  mobileNumber: "9876543210",
  whatsAppNumber: "9876543210",
  email: "student@example.com",

  tShirtSize: "M",
  howDidYouHearAboutUs: "Friend",
  programmeName: "Nurture",
  emergencyContact: "9876500000",

  CWSAT: {
    isGiven: false,
    percentage: 0,
    scholarship: 0,
  },
  examCenter: {
    address: "Emmanuel Mission School,Talwandi, Kota",
    city: "kota",
  },

  batch: "A1",

  parent: {
    occupation: "Engineer",
    fatherName: "Mr. Doe",
    motherName: "Mrs. Doe",
    parentContact: "9876500000",
    email: "parent@example.com",
    parentWhatsapp: "9876500000",
  },

  image: {
    public_id: "",
    url: "https://via.placeholder.com/150",
  },

  sessionYear: "2025",

  feesStatus: "UNPAID",

  payment: {
    amount: 0,
    mode: "",
    dateOfReceipt: new Date(),
    receiptNumber: "",
    UTR: "",
    GST_INFO: {
      CGST: 0,
      SGST: 0,
      TAXABLE_VALUE: 0,
      TOTAL_AMT_BF_TAX: 0,
    },
    razorpay: {
      orderId: "",
      paymentId: "",
      signature: "",
      rzp_status: "",
    },
  },

  createdAt: new Date(),
  updatedAt: new Date(),
};

export interface AdmissionConfirmation extends FeesDetails {
  installments: {
    regAmount: {
      amount: number;
      dueDate: string | undefined;
    };
    first: {
      amount: number;
      dueDate: string | undefined;
    };
    second: {
      amount: number;
      dueDate: string | undefined;
    };
  };
}

export const defaultFeesDetails: AdmissionConfirmation = {
  totalFees: 0,
  discount: 0,
  finalFees: 0,
  approvedBy: "",
  isInstallmentExtraApplied: false,

  paidAmount: 0,
  dueDate: undefined,
  pendingAmount: 0,
  remarks: "",
  baseDiscount: 0,

  status: "UNPAID",
  installments: {
    regAmount: {
      amount: 0,
      dueDate: undefined,
    },
    first: {
      amount: 0,
      dueDate: undefined,
    },
    second: {
      amount: 0,
      dueDate: undefined,
    },
  },
  submissions: [
    {
      amount: 0,
      mode: "CASH",
      dateOfReceipt: undefined,
      receiptNumber: "",
      UTR: "",
      orderId: "",
      paymentId: "",
      signature: "",
      GST_INFO: {
        CGST: 0,
        SGST: 0,
        IGST: 0,
        TAXABLE_VALUE: 0,
        TOTAL_AMT_BF_TAX: 0,
      },
    },
  ],
};
