const express = require("express");
const router = express.Router();
const {
  scoreUpload,
  studentUpload,
  attendenceUpload,
  kitUpload,
  feeUpload,
  updateExamCentre,
  examExcelUpload,
  empAttendanceUpload,
  empUpload,
} = require("../middleware/multer");
const {
  uploadTestScores,
  bulkUploadStudents,
  bulkUploadAttendence,
  bulkUploadStudentsSecond,
  bulkUploadKits,
  bulkUploadInstallements,
  bulkUploadFirstInstallment,
  updateExamCenterFromExcel,
  bulkUploadNewAttendenceSheet,
  uploadTestResultDetailedAnalysis,
  uploadEmployee,
  uploadEmployeeAttendanceV2,
  uploadEmployeeAttendance,
} = require("../controller/BulkUploadController");
const { verifyToken } = require("../middleware/jwt");
const { basicLimiter } = require("../config/ratelimiters");
const {
  deleteDetailExamAnalysisByID,
} = require("../controller/testScoreController");

router.post(
  "/upload-test-scores",
  basicLimiter,
  verifyToken,
  scoreUpload,
  uploadTestScores,
);
router.post(
  "/upload-bulk-students",
  basicLimiter,
  verifyToken,
  studentUpload,
  bulkUploadStudentsSecond,
);
router.post(
  "/upload-bulk-attendence",
  basicLimiter,
  verifyToken,
  attendenceUpload,
  bulkUploadAttendence,
);
router.post(
  "/upload-bulk--new-attendence-sheet",
  basicLimiter,
  verifyToken,
  attendenceUpload,
  bulkUploadNewAttendenceSheet,
);
router.post(
  "/upload-bulk-kits",
  basicLimiter,
  verifyToken,
  kitUpload,
  bulkUploadKits,
);
router.post(
  "/upload-bulk-submissions",
  basicLimiter,
  verifyToken,
  feeUpload,
  bulkUploadInstallements,
);
router.post(
  "/upload-bulk-first-installment",
  basicLimiter,
  feeUpload,
  bulkUploadFirstInstallment,
);

router.post(
  "/upload-bulk-exam-center",
  basicLimiter,
  updateExamCentre,
  updateExamCenterFromExcel,
);
router.post(
  "/upload-bulk-exam-detailed-analysis",
  basicLimiter,
  examExcelUpload,
  uploadTestResultDetailedAnalysis,
);

router.delete(
  "/delete-detail-analysis-by-id/:id",
  basicLimiter,
  deleteDetailExamAnalysisByID,
);

//! update employee attendance
router.post(
  "/upload-employee-attendance",
  basicLimiter,
  verifyToken,
  empAttendanceUpload,
  uploadEmployeeAttendance,
);
//! update employee attendance
router.post(
  "/upload-employee-attendance/v2",
  basicLimiter,
  verifyToken,
  empAttendanceUpload,
  uploadEmployeeAttendanceV2,
);
//! update employee attendance
router.post(
  "/upload-employee",
  basicLimiter,
  verifyToken,
  empUpload,
  uploadEmployee,
);

module.exports = router;
