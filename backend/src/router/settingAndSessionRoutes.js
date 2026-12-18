const { basicLimiter, bulkLimiter } = require("../config/ratelimiters");
const router = require("express").Router();
const {
  getSettingsAndSessionAdmissionDetails,
} = require("../controller/settings/UpdateSettings");

router.get(
  "/get-session-and-settings",
  bulkLimiter,
  getSettingsAndSessionAdmissionDetails,
);

module.exports = router;
