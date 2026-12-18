// routes/batchRoutes.js
const express = require("express");
const router = express.Router();
const batchController = require("../controller/BatchController");
const { verifyToken } = require("../middleware/jwt");
const {
  updatePerstudentRollNoSuffix,
} = require("../helper/updateBatchCurrentStrengthStartup");
const { basicLimiter, bulkLimiter } = require("../config/ratelimiters");

// Optional: Require role-based middleware here if needed
// const { verifyAdmin } = require("../middleware/auth");

router.post(
  "/create-batch",
  basicLimiter,
  verifyToken,
  batchController.createBatch,
);

router.get(
  "/add-default-batch-strength",
  basicLimiter,
  verifyToken,
  batchController.updateNewValues,
);
router.post(
  "/update-batch-strength",
  basicLimiter,
  verifyToken,
  batchController.updateBatchStrength,
);
router.put(
  "/update-bulk-rollno-prefix-by-batch-name",
  basicLimiter,
  verifyToken,
  batchController.updatePerstudentRollNoSuffix,
);
router.get(
  "/get-all-batches",
  bulkLimiter,
  verifyToken,
  batchController.getAllBatches,
);
router.get(
  "/get-all-batches-names",
  basicLimiter,
  verifyToken,
  batchController.getAllBatchesName,
);
router.get(
  "/get-all-batches-names-for-batch-update",
  basicLimiter,
  verifyToken,
  batchController.getAllBatchesNameForBatchUpdate,
);
router.get(
  "/get-student-batches",
  basicLimiter,
  batchController.getAllStudentBatches,
);
router.post(
  "/sync-batches",
  basicLimiter,
  verifyToken,
  batchController.syncBatches,
);
router.get(
  "/get-batch-by-id/:id",
  basicLimiter,
  verifyToken,
  batchController.getBatchById,
);
router.put(
  "/update-batch-by-id/:id",
  basicLimiter,
  verifyToken,
  batchController.updateBatch,
);
router.delete(
  "/delete-batch-by-id/:id",
  basicLimiter,
  verifyToken,
  batchController.deleteBatch,
);
router.put(
  "/update-batch-capacity/:batchId/:capacity",
  basicLimiter,
  batchController.updateBatchCapacity,
);

router.put(
  "/update-bulk-batch",
  basicLimiter,
  verifyToken,
  batchController.updateBulkTiming,
);

router.put(
  "/update-student-batches-by-rollNo",
  basicLimiter,
  verifyToken,
  batchController.updateStudentBatchesByRollNoRange,
);
router.put(
  "/update-student-batches-by-batch-name",
  basicLimiter,
  verifyToken,
  batchController.updateStudentBatchesByBatchName,
);

module.exports = router;
