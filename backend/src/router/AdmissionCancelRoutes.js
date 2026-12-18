const { basicLimiter } = require("../config/ratelimiters");
const {
  cancelAdmission,
  getCancellationDataByRollNumber,
  getStudentDetailsForAdmissionCancellation,
  getAdmissionCancellationsBySessionYearAndDateRange,
  updateAdmissionCancellation,
} = require("../controller/AdmissionCancellationController");
const { verifyToken } = require("../middleware/jwt");

const router = require("express").Router();

router.post(
  "/cancel-student-admission",
  basicLimiter,
  verifyToken,
  cancelAdmission,
);
router.put(
  "/update-admission-cancellation",
  basicLimiter,
  verifyToken,
  updateAdmissionCancellation,
);
router.get(
  "/get-cancellation-data-by-rollNumber/:rollNumber",
  basicLimiter,
  verifyToken,
  getCancellationDataByRollNumber,
);

router.get(
  "/get-student-details-inc-fees/:rollNumber",
  basicLimiter,
  verifyToken,
  getStudentDetailsForAdmissionCancellation,
);

router.get(
  "/get-by-session-year-and-date-range",
  basicLimiter,
  verifyToken,
  getAdmissionCancellationsBySessionYearAndDateRange,
);

module.exports = router;
