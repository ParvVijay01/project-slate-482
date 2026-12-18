export type EnquiryOutcome =
  | "WALK_IN TO THE CENTER"
  | "NOT WALKING IN TO THE CENTER"
  | "N/A";

export type EnquiryOutcomeFilter = EnquiryOutcome | "all";

export type CounselorFilter = string;

export type TeamMemberCountRow = {
  counselorName: string;
  totalLeads: number;
};

export type TeamMembersCountResponse = {
  success: boolean;
  data?: unknown;
  message?: string;
};

export type BDTeamMemberItem = {
  id: string;
  name: string;
};

export type BDTeamMembersListResponse = {
  success: boolean;
  data?: BDTeamMemberItem[];
  message?: string;
};

export type LeadItem = {
  _id: string;
  counselorName: string;
  enquiryOutcome: EnquiryOutcome;
  name: string;
  mobileNumber: string;
  query: string;
  state?: string;
  targetClass?: string;
  status?: string;
  createdAt?: string;
};

export type LeadsPagination = {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  limit: number;
};

export type TeamMemberLeadsResponse = {
  success: boolean;
  data?: {
    counselorName?: string;
    leads?: LeadItem[];
    pagination?: LeadsPagination;
  };
  message?: string;
};
