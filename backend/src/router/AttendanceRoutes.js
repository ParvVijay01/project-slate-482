const { basicLimiter } = require("../config/ratelimiters");
const {
  getAttendenceGroupsByDateAndCount,
  deleteAttendanceByDate,
  getEmployeeAttendanceReport,
  deleteEmpAttendanceByDate,
  getTeamAttendanceByReportingManager,
  exportStudentAttendanceinExcel,
} = require("../controller/attendence/AttendanceController");
const { verifyToken } = require("../middleware/jwt");

const router = require("express").Router();

router.get(
  "/get-attendance-summery-by-date-and-count",
  basicLimiter,
  verifyToken,
  getAttendenceGroupsByDateAndCount,
);

// Delete attendance by date
router.delete(
  "/delete-attendance-by-date",
  basicLimiter,
  verifyToken,
  deleteAttendanceByDate,
);
router.delete(
  "/delete-emp-attendance-by-date",
  basicLimiter,
  verifyToken,
  deleteEmpAttendanceByDate,
);

router.get(
  "/get-employee-attendance-report",
  basicLimiter,
  verifyToken,
  getEmployeeAttendanceReport,
);

// GET /api/attendance/get-team-attendance-by-reporting-manager?managerId=<emp_id>&startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
router.get(
  "/get-team-attendance-by-reporting-manager",
  basicLimiter,
  verifyToken,
  getTeamAttendanceByReportingManager,
);

// GET /api/attendance/get-team-attendance-by-reporting-manager?managerId=<emp_id>&startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
router.get(
  "/export-student-attendance-report-by-date",
  basicLimiter,
  verifyToken,
  exportStudentAttendanceinExcel,
);

module.exports = router;
