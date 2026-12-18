const BATCH_SUFFIX = {
  1: "A",
  2: "B",
  3: "C",
  4: "D",
  5: "E",
  6: "F",
  7: "G",
  8: "H",
  9: "I",
  10: "J",
};

const ROLES = [
  "SUPER_ADMIN",
  "ACCOUNTS",
  "ADMIN",
  "FRONTDESK",
  "TEACHER",
  "STORE",
  "STORE_ADMIN",
  "STORE_SUB_ADMIN",
  "SUB_ACCOUNTS",
  "ID_CARD",
  "TEST_ADMIN",
  "EMPLOYEE",
  "BD_TEAM_MAMANGER",
  "BD_TEAM_MEMBER",
];

const DESIGNATIONS = [
  "FULLSTACK-DEVELOPER",
  "FLUTTER-DEVELOPER",
  "GRAPHIC-DESIGNER",
  "MARKETING & SALES",
  "HR-MANAGER",
  "ACCOUNTANT",
  "OFFICE-ASSISTANT",
  "RECEPTIONIST",
  "DOUBT FACULTY",
  "SME",
  "VIDEO EDITOR",
  "STORE INCHARGE",
  "HOUSE KEEPING",
  "COUNSELLING",
  "SRG",
  "KITCHEN COORDINATOR",
  "FLOOR INCHARGE",
  "STUDIO OPERATOR",
  "ASSISTANT FACULTY",
  "DTP",
  "BOUNCER",
  "ELECTRICIAN",
  "CPO",
  "SUPPORT STAFF",
  "COORDINATOR",
  "NURSING STAFF",
  "ACADEMIC COORDINATOR",
  "ACADEMIC INCHARGE",
  "ACADEMIC OPERATIONS",
  "E-LIBRARY",
  "ADMIN",
  "OTHER",
  "COUNSELLING TEAM",
  "REPORTING MANAGER",
  "STORE",
  "FLOOR INCHARGE",
];

const getMySuffixChar = (studentNumber, totalStudents) => {
  const section = Math.ceil(studentNumber);
  // console.log(studentNumber, section, totalStudents);

  const localNumber = totalStudents - 90 * (section - 1);
  // console.log(studentNumber, section, localNumber);

  return `${BATCH_SUFFIX[section]}/${String(localNumber)}`;
};

module.exports = {
  getMySuffixChar,
  ROLES,
  DESIGNATIONS,
};
