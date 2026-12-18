const express = require("express");
const router = express.Router();
const {
  getSummaryReport,
  getReceiptsByDate,
  exportNtsCenterReport,
} = require("../controller/ReportController");
const {
  getTotalCollectionByDateRange,
  getFeeSummaryByBatch,
} = require("../controller/PaymentCollectionReportController");
const { verifyToken } = require("../middleware/jwt");
const { basicLimiter } = require("../config/ratelimiters");

// GET /api/report/summary
router.get("/summary", verifyToken, getSummaryReport);

// GET /api/report/receipts-by-date
router.get("/receipts-by-date", basicLimiter, verifyToken, getReceiptsByDate);

// GET /api/report/nts-center-report
router.get("/nts-center-report", basicLimiter, exportNtsCenterReport);

// GET /api/report/total-collection
router.get(
  "/total-collection",
  basicLimiter,
  verifyToken,
  getTotalCollectionByDateRange,
);

// GET /api/report/fee-summary
router.get("/fee-summary", basicLimiter, verifyToken, getFeeSummaryByBatch);

module.exports = router;
