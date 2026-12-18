const router = require("express").Router();

const { basicLimiter, bulkLimiter } = require("../config/ratelimiters");
const feeController = require("../controller/FeeController");
const { verifyToken } = require("../middleware/jwt");

router.post(
  "/create-fee-submission",
  bulkLimiter,
  feeController.createFeeSubmission,
);
router.get("/get-all-fees", bulkLimiter, feeController.getAllFees);
router.get(
  "/get-all-pending-fees",
  basicLimiter,
  feeController.getAllStudentsHavingFeePending,
);
router.put("/update-fee/:id", basicLimiter, feeController.updateFeeOfStudent);
router.put(
  "/update-final-fees",
  basicLimiter,
  verifyToken,
  feeController.updateFinalFeesAndApprovedBy,
);
router.put(
  "/update-final-fees-by-discount",
  bulkLimiter,
  verifyToken,
  feeController.updateFinalFeesAndApprovedByDiscount,
);
router.get(
  "/get-fee-by-roll-number/:rollNo",
  bulkLimiter,
  feeController.getFeesByRollNumber,
);
router.get(
  "/get-student-address/:rollNo",
  bulkLimiter,
  verifyToken,
  feeController.getStudentAddressByRollNumber,
);

router.get(
  "/get-student-by-name-session-mobile",
  bulkLimiter,
  verifyToken,
  feeController.findFeeDetailsByNameAndNumber,
);

router.get(
  "/get-upcomming-due-dates",
  basicLimiter,
  feeController.getUpcommingDueDates,
);
router.get(
  "/export-upcomming-due-dates",
  basicLimiter,
  feeController.exportUpcommingDueDatesExcel,
);

router.put(
  "/update-due-date-and-installments",
  basicLimiter,
  verifyToken,
  feeController.updateDueDateAndInstallments,
);

router.get(
  "/pending-fees-by-installment",
  basicLimiter,
  verifyToken,
  feeController.getPendingFeesByInstallment,
);

router.get(
  "/export-pending-fees-by-installment",
  basicLimiter,
  verifyToken,
  feeController.exportPendingFeesByInstallmentExcel,
);

module.exports = router;
