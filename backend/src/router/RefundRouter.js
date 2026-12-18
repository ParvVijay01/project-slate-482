const {
  createNewRefundAndUpdateBatch,
  getRefundsData,
  processRefundRequest,
  processRefundPayment,
  getRefundsDataByRollNumberAndStatus,
  deleteRefundByRollNumber,
} = require("../controller/RefundController");
const {
  bodyStringValidator,
  bodyEnumValidator,
  bodyNumberValidator,
} = require("../helper/ValidationChains");
const { verifyToken } = require("../middleware/jwt");
const { validateRequests } = require("../middleware/validateRequests.config");
const { slowLimiter, basicLimiter } = require("../config/ratelimiters");

const router = require("express").Router();

router.put(
  `/create-refund-and-update-batch`,
  slowLimiter,
  verifyToken,

  [
    bodyNumberValidator("rollNumber"),
    bodyStringValidator("batch").optional(),
    // bodyEnumValidator("status", [
    //   "REFUND",
    //   "ONLINE",
    //   "ADMISSION_CANCELLED",
    //   "ACTIVE",
    // ]),
  ],
  slowLimiter,
  validateRequests,
  createNewRefundAndUpdateBatch,
);

router.get(
  "/get-refund-data-by-status/:status",
  slowLimiter,
  verifyToken,
  getRefundsData,
);
router.put(
  "/process-refund/:rollNumber",
  slowLimiter,
  verifyToken,
  processRefundRequest,
);
router.put(
  "/process-refund-payment/:rollNumber",
  basicLimiter,
  verifyToken,
  processRefundPayment,
);
router.get(
  "/process-refund-data-by-roll-and-status/:rollNumber/:status",
  // basicLimiter,
  slowLimiter,
  verifyToken,
  getRefundsDataByRollNumberAndStatus,
);
router.delete(
  "/delete-refund-roll-number/:rollNumber",
  slowLimiter,
  verifyToken,
  deleteRefundByRollNumber,
);
module.exports = router;
