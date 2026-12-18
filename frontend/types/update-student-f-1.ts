// src/types/update-student-f-1.ts

export interface UpdateStudentF1Payload {
  studentId: string;
  name?: string;
  class?: string;
  previousSchoolName?: string;
  medium?: string;
  DOB?: string;
  gender?: string;
  category?: string;
}

export interface UpdateStudentF2Payload {
  studentId: string;
  tShirtSize?: string;
  howDidYouHearAboutUs?: string;
  programmeName?: string;
  emergencyContact?: string;
}

export interface UpdateAddressDetailsPayload {
  studentId: string;
  state?: string;
  city?: string;
  pinCode?: string;
  permanentAddress?: string;
  currentAddress?: string;
  whatsAppNumber?: string;
  mobileNumber?: string; // required in backend
  email?: string;
}

export interface UpdateBatchAndStatusType {
  studentId: string;
  batch?: string;
  status?: "ACTIVE" | "REFUND" | "ADMISSION_CANCELLED";
}

export interface UpdateParentInfo {
  studentId: string;
  occupation?: string;
  fatherName?: string;
  motherName?: string;
  parentContact?: string;
  email?: string;
}
