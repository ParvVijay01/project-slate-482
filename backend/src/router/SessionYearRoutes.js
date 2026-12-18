const { basicLimiter, bulkLimiter } = require("../config/ratelimiters");
const {
  createNewSessionYear,
  getAllSessionAndCurrentSessions,
  updateSessionDataManager,
  updateCurrentSession,
  updateSessionYearForCourse,
} = require("../controller/SessionYearController");
const {
  updateNewSessionYearData,
} = require("../controller/settings/UpdateSettings");
const { verifyToken } = require("../middleware/jwt");

const router = require("express").Router();

router.post(
  "/create-session-year",
  basicLimiter,
  verifyToken,
  createNewSessionYear,
);
router.get(
  "/get-session-details",
  bulkLimiter,
  verifyToken,
  getAllSessionAndCurrentSessions,
);
router.put(
  "/update-session-data",
  basicLimiter,
  verifyToken,
  updateSessionDataManager,
);
router.put(
  "/update-current-session/:sessionYear",
  basicLimiter,
  verifyToken,
  updateCurrentSession,
);

//
router.get(
  "/update-new-session-data",
  basicLimiter,
  verifyToken,
  updateNewSessionYearData,
);
router.put(
  "/update-course-session-year/:sessionYear/:type",
  basicLimiter,
  verifyToken,
  updateSessionYearForCourse,
);
module.exports = router;
