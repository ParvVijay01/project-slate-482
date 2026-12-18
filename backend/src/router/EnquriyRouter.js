const express = require("express");
const {
  submitQuery,
  sendOTP,
  verifyOTP,
  updateEnquiry,
  updateEnquiryDetails,
  getAllEnquiries,
  getEnquiriesByCounselorName,
  submitEnquiryFormBDTeamAndFrontdesk,
  getBDTeamSummary,
  getBDTeamCount,
  getBDTeamLeads,
  addNewFields,
  fetchFrontDeskWalkInQuery,
  exportOfflineCenterEnquiries,
  updateEnquiryQuery,
  updateEnquiryStatusAndRemark,
} = require("../controller/EnquiryController.js");
const { verifyToken } = require("../middleware/jwt.js");
const { createLead } = require("../controller/leads/Leads.controller.js");
const {
  leadLimiter,
  slowLimiter,
  basicLimiter,
  bulkLimiter,
} = require("../config/ratelimiters.js");
// const { leadLimiter } = require("../config/rateLimiter.js");

const router = express.Router();

router.post("/send-otp", slowLimiter, sendOTP);
router.post("/submit-query", slowLimiter, verifyOTP);
router.post("/submit-lead", leadLimiter, createLead);
router.put(
  "/update-enquiry-status/:id",
  bulkLimiter,
  verifyToken,
  updateEnquiry,
);
router.put(
  "/update-enquiry-details/:id",
  basicLimiter,
  verifyToken,
  updateEnquiryDetails,
);
router.get("/get-all-enquiries", verifyToken, getAllEnquiries);
router.get(
  "/get-enquiries-by-counselor",
  basicLimiter,
  verifyToken,
  getEnquiriesByCounselorName,
);
router.post(
  "/ceate-lead-enquiry",
  basicLimiter,
  verifyToken,
  submitEnquiryFormBDTeamAndFrontdesk,
);

// ─── BD Team Analytics ───────────────────────────────────────────────────────
router.get("/bd-team/summary", basicLimiter, verifyToken, getBDTeamSummary);
router.get("/bd-team/count", basicLimiter, verifyToken, getBDTeamCount);
router.get("/bd-team/leads", basicLimiter, verifyToken, getBDTeamLeads);

// new routes
router.get("/update-new-values", basicLimiter, verifyToken, addNewFields);
router.post(
  "/get-walk-in-queries",
  bulkLimiter,
  verifyToken,
  fetchFrontDeskWalkInQuery,
);

// GET /api/enquiry/export-offline-center-enquiries?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
router.get(
  "/export-offline-center-enquiries",
  bulkLimiter,
  verifyToken,
  exportOfflineCenterEnquiries,
);

// PUT /api/enquiry/update-enquiry-query/:id
router.put(
  "/update-enquiry-query/:id",
  basicLimiter,
  verifyToken,
  updateEnquiryQuery,
);

// PUT /api/enquiry/update-status-remark/:id
router.put(
  "/update-status-remark/:id",
  basicLimiter,
  verifyToken,
  updateEnquiryStatusAndRemark,
);

module.exports = router;
