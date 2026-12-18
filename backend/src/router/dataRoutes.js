const express = require("express");
const router = express.Router();
const {
  exportStudentData,
  exportStudentFeeDataByBatch,
} = require("../controller/DataController");
const { verifyToken } = require("../middleware/jwt");
const { exportDataInDateRange } = require("../controller/AuthController");
const { slowLimiter } = require("../config/ratelimiters");

// GET /api/data/export-data
router.get("/export-data", slowLimiter, verifyToken, exportStudentData);

// GET /api/data/export-fee-data-by-batch
router.get(
  "/export-fee-data-by-batch",
  slowLimiter,
  verifyToken,
  exportStudentFeeDataByBatch,
);
router.post(
  "/export-data-by/date-range-and-model",
  slowLimiter,
  verifyToken,
  exportDataInDateRange,
);

module.exports = router;
