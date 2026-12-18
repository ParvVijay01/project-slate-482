export interface PageDetails {
  page: number;
  totalPages: number;
  limit: number;
}

export interface Enquiry {
  _id: string;
  name: string;
  mobileNumber: string;
  query: string;
  remark?: string;
  targetClass: string;
  status: "ACTIVE" | "INACTIVE" | string;
  createdAt: string; // ISO Date string
  updatedAt: string; // ISO Date string
}

export interface WalkInEnquiry {
  _id: string;
  name: string;
  mobileNumber: string;
  query: string;
  remark?: string;
  state: string;
  city: string;
  currentCoaching: string;
  targetClass: string;
  counselorName: string;
  howDidYouHearAboutUs?: string;
  enquirySource?: string;
  status: string;
  createdAt: string; // ISO Date string
  updatedAt: string; // ISO Date string
}
