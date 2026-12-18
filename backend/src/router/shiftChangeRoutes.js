const express = require("express");
const router = express.Router();
const { verifyToken } = require("../middleware/jwt");
const {
  upsertShiftChange,
  getShiftChangeByEmpId,
  getAllActiveShiftChanges,
  deleteShifts,
  updateShift,
} = require("../controller/ShiftChangeController");
const { slowLimiter } = require("../config/ratelimiters");

// POST /api/shift-change/upsert
// Create or Update shift details for an employee
router.post("/upsert", slowLimiter, verifyToken, upsertShiftChange);

// GET /api/shift-change/all
// Fetch shift details of all employees where today is within startDate–endDate
router.get("/all", slowLimiter, verifyToken, getAllActiveShiftChanges);

// GET /api/shift-change/emp/:emp_id
// Fetch shift details for a specific employee (only if today is within range)
router.get("/emp/:emp_id", slowLimiter, verifyToken, getShiftChangeByEmpId);

router.delete(
  "/delete-shift/:shift_id",
  slowLimiter,
  verifyToken,
  deleteShifts,
);
router.put("/update-shift", slowLimiter, verifyToken, updateShift);

module.exports = router;
