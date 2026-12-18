// Define the shape of the form data to ensure type safety with TypeScript
export interface ParentData {
  fatherName: string;
  motherName: string;
  parentContact: string;
  occupation: string;
  parentWhatsapp: string;
  email: string;
}
export interface Kit {
  _id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface ImageData {
  url: string;
  public_id: string;
}

export interface CWSAT {
  isGeven: boolean;
  percentage: number;
  scholarship: number;
}

export interface StudentFormData {
  _id?: string;
  rollNo: string;
  name: string;
  className: string;
  class?: string;
  course?: string;
  previousSchoolName: string;
  medium: string;
  DOB: string; // Storing as string to match input type="date"
  gender: string;
  category: string;
  state: string;
  city: string;
  district: string;
  pinCode: string;
  permanentAddress: string;
  currentAddress: string;
  tShirtSize: string;
  mobileNumber: string;
  whatsAppNumber: string;
  howDidYouHearAboutUs: string;
  programmeName: string;
  emergencyContact: string;
  CWSAT: CWSAT;
  email: string;
  batch: string;
  phone: string;
  image: ImageData;
  parent: ParentData;
  kit: string; // We'll handle this as a comma-separated string in the form
  status?: string; // ACTIVE, ADMISSION_CANCELLED, etc
  sessionYear?: string; // e.g., "2025-2026"
}

export interface GreenIDCards {
  rollNo: number;
  batch: string;
  name: string;
  image: string;
  gender: string;
  rollNoSuffix: string;
  sessionYear: string;
  course: string;
  medium: string;
  fatherName: string;
  examCenter?: string;
  address: string;
  color?: string; // Optional field to specify the color of the ID card
  feeSubmissionCompletely: boolean;
}
