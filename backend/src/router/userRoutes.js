const express = require("express");
const {
  updateRole,
  updatePhone,
} = require("../controller/UserRolesController");
const {
  createUser,
  getAllUsers,
  getAllBDTeamMembers,
  updateUser,
  updatePassword,
  deleteUser,
  createEmployee,
  getAllUsersForReportingManagerSelection,
  createLeaveApplication,
  getLeaveApplications,
  verifyOTPForEmployeeLogin,
  updateLeaveApplication,
  getAllEmployees,
  updateEmployeesBasicInformation,
  updateEmployeeImage,
  deleteOrAddEmployeeDocument,
  updateBankDetails,
  updateLeavesAndWeekOff,
  updateShiftDetails,
  getEmployeeByEmpId,
  saveEmployeeFCMTokenForNotification,
  getAllMyEmployeeAndSelfLeave,
  getMonthlyLeaveStats,
  rejectApprovedLeave,
  updateLeaveApplicationDetails,
  fetchMyReportees,
  verifyEmployeeToken,
  deletePendingLeave,
  updateEmployeeDetails,
  increaseWeekOffCount,
  getWeekOffIncreaseRequests,
  getMyReporteesWeekOffincreaseRequests,
  approveWeekOffIncreaseCount,
} = require("../controller/UserController");
const { verifyToken } = require("../middleware/jwt");
const {
  sendOTPToTheSelectedNumberForLogin,
  sendOTPToTheSelectedNumberForLoginForEmployee,
} = require("../controller/student-web/StudentWebController");
const {
  createMispunchRequest,
  updateMispunchRequest,
  getAllMispunchRequestsByEmpId,
  getAllPendingMispunchRequestsOfReportingManager,
  getMispunchDataOfEmployeeByDateRange,
} = require("../controller/mispunchController");
const {
  createOutPunch,
  updateOutDutyStatus,
  updateOutDutyCompletionAndExpense,
  updateExpenseStatus,
  getOutDutiesByEmpId,
  getPendingOutDutiesOfReportingManager,
} = require("../controller/outdutyform");
const {
  loginLimiter,
  basicLimiter,
  slowLimiter,
} = require("../config/ratelimiters");
const {
  getAttendaceReportSheet,
} = require("../controller/attendence/AttendanceController");
const router = express.Router();

router.put("/update-role", verifyToken, updateRole);
router.put("/update-phone", verifyToken, updatePhone);
router.post("/create-user", verifyToken, createUser);

router.get("/get-users/:role", verifyToken, getAllUsers);
router.get("/bd-team-members", verifyToken, getAllBDTeamMembers);
router.get(
  "/get-users-for-reporting-manager",
  verifyToken,
  getAllUsersForReportingManagerSelection,
);
router.put("/update-user/:userId", verifyToken, updateUser);
router.put("/update-user-password/:userId", verifyToken, updatePassword);
router.delete("/delete-user/:userId", verifyToken, deleteUser);

// employee routes
router.post("/create-employee", verifyToken, createEmployee);
router.post(
  "/create-leave-form",
  verifyToken,
  basicLimiter,
  createLeaveApplication,
);
router.get("/get-leaves", verifyToken, getLeaveApplications);
router.get(
  "/get-my-and-my-employee-leaves",
  verifyToken,
  getAllMyEmployeeAndSelfLeave,
);
router.post(
  "/send-otp-for-employee-login",
  loginLimiter,
  sendOTPToTheSelectedNumberForLoginForEmployee,
);
router.post(
  "/verify-otp-for-employee-login",
  loginLimiter,
  verifyOTPForEmployeeLogin,
);
router.get("/verify-emp-token", slowLimiter, verifyToken, verifyEmployeeToken);
router.put(
  "/update-leave-application/:leaveApplicationId",
  verifyToken,
  basicLimiter,
  updateLeaveApplication,
);
router.put(
  "/reject-approved-leave/:leaveApplicationId",
  verifyToken,
  basicLimiter,
  rejectApprovedLeave,
);
//
router.delete(
  "/delete-pending-leave/:leaveApplicationId",
  verifyToken,
  basicLimiter,
  deletePendingLeave,
);
//
router.put(
  "/update-leave-form-details/:leave_id",
  verifyToken,
  basicLimiter,
  updateLeaveApplicationDetails,
);
router.get("/get-all-employees", verifyToken, basicLimiter, getAllEmployees);
router.get(
  "/get-all-my-reportees/:emp_id",
  verifyToken,
  basicLimiter,
  fetchMyReportees,
);
router.get(
  "/get-all-emp-attendance-reports",
  verifyToken,
  basicLimiter,
  getAttendaceReportSheet,
);

router.put(
  "/update-emp-new-data",
  verifyToken,
  basicLimiter,
  updateEmployeeDetails,
);

// ================================================================================================
// ================================================================================================
//
// ================================================================================================
// ================================================================================================

// ================================================================================================
// ================================================================================================

// Employee Update Controllers
// update employee
router.put(
  "/update-basic-details",
  verifyToken,
  updateEmployeesBasicInformation,
);

router.put("/update-emp-image", verifyToken, updateEmployeeImage);

router.put(
  "/delete-employee-document",
  verifyToken,
  deleteOrAddEmployeeDocument,
);

router.put("/update-bank-details", verifyToken, updateBankDetails);

router.put("/update-leaves-and-weekoffs", verifyToken, updateLeavesAndWeekOff);

router.put("/update-shift-details", verifyToken, updateShiftDetails);

router.get(
  "/get-emp-details-by-emp-id/:emp_id",
  verifyToken,
  basicLimiter,
  getEmployeeByEmpId,
);

router.put("/update-or-add-fcm-token", saveEmployeeFCMTokenForNotification);
router.get("/get-monthly-leaves-stats", verifyToken, getMonthlyLeaveStats);

//  mispunch
router.post(
  "/mispunch/add-mispunch",
  basicLimiter,
  verifyToken,
  createMispunchRequest,
);
router.put(
  "/mispunch/update-mispunch/:mispunchId",
  basicLimiter,
  verifyToken,
  updateMispunchRequest,
);

router.get(
  "/get-employee-mispunch-data/:emp_id",
  basicLimiter,
  verifyToken,
  getAllMispunchRequestsByEmpId,
);

router.get(
  "/get-all-employees-pending-mispunch-data-of-reporting-manager/:managerID",
  basicLimiter,
  verifyToken,
  getAllPendingMispunchRequestsOfReportingManager,
);

router.get(
  "/get-mispunch-data-of-employee-by-date-range",
  basicLimiter,
  verifyToken,
  getMispunchDataOfEmployeeByDateRange,
);

// out duty
router.post(
  "/out-duty/add-out-duty",
  basicLimiter,
  verifyToken,
  createOutPunch,
);
router.put(
  "/out-duty/update-out-duty-status/:id",
  basicLimiter,
  verifyToken,
  updateOutDutyStatus,
);
router.put(
  "/out-duty/update-out-duty-expense-details-and-completion-dates/:id",
  basicLimiter,
  verifyToken,
  updateOutDutyCompletionAndExpense,
);
router.put(
  "/out-duty/update-out-duty-expense-expense_status/:id",
  basicLimiter,
  verifyToken,
  updateExpenseStatus,
);
router.get(
  "/out-duty/get-out-duties-by-emp-id/:emp_id",
  basicLimiter,
  verifyToken,
  getOutDutiesByEmpId,
);
router.get(
  "/out-duty/get-pending-out-duties-of-reporting-manager/:managerId",
  basicLimiter,
  verifyToken,
  getPendingOutDutiesOfReportingManager,
);

// apply to increase week
router.post(
  "/apply-for-weekoff-increase",
  basicLimiter,
  verifyToken,
  increaseWeekOffCount,
);

// get users week off increase reqests
router.get(
  "/get-user-weekoff-increase-requests",
  basicLimiter,
  verifyToken,
  getWeekOffIncreaseRequests,
);

// get all reportees week off increase reqests
router.get(
  "/get-reportees-weekoff-increase-requests",
  basicLimiter,
  verifyToken,
  getMyReporteesWeekOffincreaseRequests,
);

router.put(
  "/update-week-off-request",
  basicLimiter,
  verifyToken,
  approveWeekOffIncreaseCount,
);

module.exports = router;
