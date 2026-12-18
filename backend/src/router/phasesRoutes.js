const express = require("express");
const router = express.Router();
const {
  createPhase,
  getAllPhases,
  getPhaseById,
  updatePhase,
  deletePhase,
  getAdmissionPhases,
  getAdmissionPhasesForOfflineAdmissions,
} = require("../controller/PhasesController");
const { verifyToken } = require("../middleware/jwt");
const { basicLimiter, bulkLimiter } = require("../config/ratelimiters");

router.post("/create", basicLimiter, verifyToken, createPhase);
router.get("/get-all", basicLimiter, verifyToken, getAllPhases); // ?course=<id> optional
router.get("/get/:id", basicLimiter, verifyToken, getPhaseById);
router.put("/update/:id", basicLimiter, verifyToken, updatePhase);
router.delete("/delete/:id", basicLimiter, verifyToken, deletePhase);

// ^ Get all phases for admission
router.get("/get-admission-phases", bulkLimiter, getAdmissionPhases);
router.get(
  "/get-admission-phases-offline",
  bulkLimiter,
  getAdmissionPhasesForOfflineAdmissions,
);

module.exports = router;
