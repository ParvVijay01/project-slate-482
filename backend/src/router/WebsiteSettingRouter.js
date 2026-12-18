const { slowLimiter, basicLimiter } = require("../config/ratelimiters");
const {
  updateExamCenters,
  toggleExamCenter,
} = require("../controller/settings/UpdateSettings");
const {
  updateBannerImages,
  updateCWSATDetails,
  getCWSATDetails,
  getBannerImages,
  updateOnlinePaymentButtonForAdmissionForm,
} = require("../controller/web-controllers/WebsiteSettingController");
const { verifyToken } = require("../middleware/jwt");
const router = require("express").Router();

router.post(
  "/update-banner-images",
  basicLimiter,
  verifyToken,
  updateBannerImages,
);
router.post(
  "/update-cwsat-details",
  basicLimiter,
  verifyToken,
  updateCWSATDetails,
);
router.get("/get-cwsat-details", basicLimiter, getCWSATDetails);
router.get("/get-banner-images", slowLimiter, getBannerImages);
router.put("/update-exam-center", slowLimiter, updateExamCenters);
router.put("/toggle-exam-center", slowLimiter, toggleExamCenter);
router.post(
  "/update-online-payment-button",
  basicLimiter,
  verifyToken,
  updateOnlinePaymentButtonForAdmissionForm,
);
// router.get("/get-banner-imagesgetBannerImages);

module.exports = router;
