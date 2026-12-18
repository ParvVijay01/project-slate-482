const express = require("express");
const router = express.Router();
const { rankPredictorUpload } = require("../middleware/multer");
const {
  bulkUploadRankPredictorScoreRanges,
  getRankPredictorScoreRanges,
  updateShowPrediction,
} = require("../controller/leads/RankPredictorScoreRangesController");
const { verifyToken } = require("../middleware/jwt");
const { slowLimiter } = require("../config/ratelimiters");

// POST /api/leads/rank-predictor/upload
// Accepts an Excel file with columns: marks | minPossibleRank | maxPossibleRank
// Deletes the existing document and replaces it with the new upload.
router.post(
  "/rank-predictor/upload",
  slowLimiter,
  verifyToken,
  rankPredictorUpload,
  bulkUploadRankPredictorScoreRanges,
);

// GET /api/leads/rank-predictor/score-ranges
// Returns the single score-ranges document (served from Redis cache when available).
router.get(
  "/rank-predictor/score-ranges",
  slowLimiter,
  getRankPredictorScoreRanges,
);

// PATCH /api/leads/rank-predictor/show-prediction
// Toggles the showPrediction flag. Body: { showPrediction: true | false }
router.put(
  "/rank-predictor/show-prediction",
  slowLimiter,
  verifyToken,
  updateShowPrediction,
);

module.exports = router;
