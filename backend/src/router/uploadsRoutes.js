const express = require("express");
const router = express.Router();
const { verifyToken } = require("../middleware/jwt");
const {
  getUploadsCount,
  deleteAllUploads,
} = require("../controller/UploadsController");
const { slowLimiter } = require("../config/ratelimiters");

// GET  /api/uploads/count      → returns total number of files in uploads/
router.get("/count", slowLimiter, getUploadsCount);

// DELETE /api/uploads/delete-all  → deletes every file inside uploads/
router.delete("/delete-all", slowLimiter, deleteAllUploads);

module.exports = router;
