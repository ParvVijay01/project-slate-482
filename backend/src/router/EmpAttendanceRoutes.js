const { slowLimiter, bulkLimiter } = require("../config/ratelimiters");
const {
  regularizeAttendance,
  regularizeAttendanceV2,
} = require("../controller/attendence/AttendanceController");
const {
  exportEmpAttendanceExcel,
} = require("../controller/attendence/EmpAttendanceExportController");
const {
  exportAttendanceRegularizationExcel,
} = require("../controller/attendence/AttendanceRegularizationExportController");

const router = require("express").Router();

router.post("/regularize-attendance", slowLimiter, regularizeAttendance);
router.post("/regularize-attendance/v2", slowLimiter, regularizeAttendanceV2);

// GET /api/emp-attendance/export/excel?startDate=2025-01-01&endDate=2025-01-31
router.get("/export/excel", bulkLimiter, exportEmpAttendanceExcel);

// GET /api/emp-attendance/regularization/export/excel?startDate=2025-01-01&endDate=2025-01-31
router.get(
  "/regularization/export/excel",
  bulkLimiter,
  exportAttendanceRegularizationExcel,
);

module.exports = router;
