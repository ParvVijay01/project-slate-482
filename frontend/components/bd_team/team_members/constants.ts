import { EnquiryOutcome, EnquiryOutcomeFilter } from "./types";

export const ENQUIRY_OUTCOME_OPTIONS: EnquiryOutcomeFilter[] = [
  "all",
  "WALK_IN TO THE CENTER",
  "NOT WALKING IN TO THE CENTER",
  "N/A",
];

export const EMPTY_OUTCOME_BREAKDOWN: Record<EnquiryOutcome, number> = {
  "WALK_IN TO THE CENTER": 0,
  "NOT WALKING IN TO THE CENTER": 0,
  "N/A": 0,
};

export const DEFAULT_PAGE_SIZE = 10;
