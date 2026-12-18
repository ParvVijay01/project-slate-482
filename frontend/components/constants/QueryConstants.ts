// Counter number(s) allowed to view the "Walk In Enquiries" tab.
// Add/remove counter numbers here to change access - keep it simple to update.
export const ALLOWED_WALK_IN_COUNTERS: number[] = [1, 2, 3, 4, 5];

// Roles allowed to export the Walk In Enquiries data as excel.
export const WALK_IN_EXPORT_ROLES: string[] = ["SUPER_ADMIN", "STORE_ADMIN"];

export const WALK_IN_TARGET_CLASS_OPTIONS: string[] = [
  "XI",
  "XII",
  "XI+XII",
  "XII-PASS",
  "ALL",
];

// Counselor names to filter Walk In Enquiries by.
export const WALK_IN_COUNSELOR_OPTIONS: string[] = [
  "ALL",
  "KUSUM",
  "BHARTI",
  "HARSHITA",
  "TANVI",
];

export const LEAD_TARGET_CLASS_OPTIONS: string[] = [
  "XI",
  "XII",
  "XI+XII",
  "XII-PASS",
];

// Display labels shown to the user for target class values.
export const TARGET_CLASS_DISPLAY_LABELS: Record<string, string> = {
  ALL: "ALL",
  XI: "11th Class",
  XII: "12th CLASS",
  "XI+XII": "11th Plus 12th Class",
  "XII-PASS": "DROPPER",
};

export const WALK_IN_STATUS_OPTIONS: string[] = [
  "ALL",
  "ACTIVE",
  "RESOLVED",
  "LOST",
  "FOLLOW UP REQUIRED",
  // "INTERESTED",
  // "NOT INTERESTED",
  // "SWITCH OFF",
  // "RINGING/BUSY",
  // "ADMISSION DONE",
  // "THINK AND DECIDE",
];

// Badge color classes per status - keeps the enquiry table scannable at a glance.
export const WALK_IN_STATUS_BADGE_STYLES: Record<string, string> = {
  ALL: "bg-gray-100 text-gray-800",
  ACTIVE: "bg-yellow-100 text-yellow-800",
  RESOLVED: "bg-green-100 text-green-800",
  LOST: "bg-red-100 text-red-800",
  "FOLLOW UP REQUIRED": "bg-blue-100 text-blue-800",
  // INTERESTED: "bg-emerald-100 text-emerald-800",
  // "NOT INTERESTED": "bg-rose-100 text-rose-800",
  // "SWITCH OFF": "bg-slate-200 text-slate-800",
  // "RINGING/BUSY": "bg-orange-100 text-orange-800",
  // "ADMISSION DONE": "bg-teal-100 text-teal-800",
  // "THINK AND DECIDE": "bg-purple-100 text-purple-800",
};

export const COUNSELOR_OPTIONS: string[] = [
  "KUSUM",
  "BHARTI",
  "HARSHITA",
  "TANVI",
];

// Length after which text (query/remark) is truncated and shown fully on hover.
export const TEXT_TRUNCATE_LIMIT = 20;
