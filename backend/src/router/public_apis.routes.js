const { bulkLimiter } = require("../config/ratelimiters");
const { exportStudentFeeDataByBatch } = require("../controller/DataController");
const {
  getTotalCollectionByDateRange,
  getFeeSummaryByBatch,
} = require("../controller/PaymentCollectionReportController");
const {
  getAllBatchNames,
} = require("../controller/public/PublicAPIsController");
const {
  verifyPublicAPISignature,
} = require("../middleware/public-apis-services");

const Router = require("express").Router();

Router.get(
  "/get-all-batch-names",
  bulkLimiter,
  verifyPublicAPISignature,
  getAllBatchNames,
);

Router.get(
  "/collections-by-date-range",
  bulkLimiter,
  verifyPublicAPISignature,
  getTotalCollectionByDateRange,
);

Router.get(
  "/collections-by-by-batch",
  bulkLimiter,
  verifyPublicAPISignature,
  getFeeSummaryByBatch,
);
Router.get(
  "/export-data-by-batch",
  bulkLimiter,
  verifyPublicAPISignature,
  exportStudentFeeDataByBatch,
);

module.exports = Router;
