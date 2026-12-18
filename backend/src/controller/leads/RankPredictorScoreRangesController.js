const xlsx = require("xlsx");
const RankPredictorScoreRanges = require("../../models/leads/RankPredictorScoreRanges");
const { REDIS_CLIENT } = require("../../config/redis.config");

const CACHE_KEY = "rank_predictor_score_ranges";
const CACHE_TTL = 86400; // 24 hours

// ─────────────────────────────────────────────
// POST /api/leads/rank-predictor/upload
// Bulk upload score ranges from an Excel file.
// Keeps ONLY ONE document – deletes any existing
// document before inserting the new one.
// ─────────────────────────────────────────────
exports.bulkUploadRankPredictorScoreRanges = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded. Please attach an Excel (.xlsx) file.",
      });
    }

    // ── Parse Excel ────────────────────────────────────────────
    const workbook = xlsx.read(req.file.buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(sheet);

    if (data.length === 0) {
      return res.status(400).json({
        success: false,
        message: "The uploaded Excel file is empty.",
      });
    }

    // ── Map rows → marksRange array ────────────────────────────
    // Expected Excel columns: marks | minPossibleRank | maxPossibleRank
    const marksRange = data.map((row, index) => {
      const marks = Number(row["marks"]);
      const minPossibleRank = Number(row["minPossibleRank"]);
      const maxPossibleRank = Number(row["maxPossibleRank"]);

      if (isNaN(marks) || isNaN(minPossibleRank) || isNaN(maxPossibleRank)) {
        throw new Error(
          `Row ${index + 2}: Invalid data. Columns "marks", "minPossibleRank" and "maxPossibleRank" must all be numbers.`
        );
      }

      return { marks, minPossibleRank, maxPossibleRank };
    });

    // ── Delete existing document (keep only one) ───────────────
    await RankPredictorScoreRanges.deleteMany({});

    // ── Insert new document (post-save hook auto-updates cache) ─
    const newDoc = await RankPredictorScoreRanges.create({ marksRange });

    return res.status(201).json({
      success: true,
      message: `Successfully uploaded ${marksRange.length} score range entries.`,
      data: newDoc,
    });
  } catch (error) {
    console.error("RankPredictorScoreRanges upload error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to upload rank predictor score ranges.",
    });
  }
};

// ─────────────────────────────────────────────
// GET /api/leads/rank-predictor/score-ranges
// Returns the single score-ranges document.
// Served from Redis cache when available.
// ─────────────────────────────────────────────
exports.getRankPredictorScoreRanges = async (req, res) => {
  try {
    // ── Check Redis cache first ────────────────────────────────
    const cached = await REDIS_CLIENT.get(CACHE_KEY);

    if (cached) {
      return res.status(200).json({
        success: true,
        source: "cache",
        data: JSON.parse(cached),
      });
    }

    // ── Cache miss – fetch from DB ─────────────────────────────
    const doc = await RankPredictorScoreRanges.findOne();

    if (!doc) {
      return res.status(404).json({
        success: false,
        message: "No rank predictor score ranges found. Please upload data first.",
      });
    }

    // ── Populate cache for subsequent requests ─────────────────
    await REDIS_CLIENT.set(CACHE_KEY, JSON.stringify(doc), {
      EX: CACHE_TTL,
    });

    return res.status(200).json({
      success: true,
      source: "database",
      data: doc,
    });
  } catch (error) {
    console.error("RankPredictorScoreRanges fetch error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch rank predictor score ranges.",
    });
  }
};

// ─────────────────────────────────────────────
// PATCH /api/leads/rank-predictor/show-prediction
// Updates only the `showPrediction` flag on the
// single document and refreshes the Redis cache.
// Body: { showPrediction: true | false }
// ─────────────────────────────────────────────
exports.updateShowPrediction = async (req, res) => {
  try {
    const { showPrediction } = req.body;

    if (typeof showPrediction !== "boolean") {
      return res.status(400).json({
        success: false,
        message: '"showPrediction" must be a boolean (true or false).',
      });
    }

    // ── Find the single document ───────────────────────────────
    const doc = await RankPredictorScoreRanges.findOne();

    if (!doc) {
      return res.status(404).json({
        success: false,
        message: "No rank predictor score ranges document found. Please upload data first.",
      });
    }

    // ── Update and save (post-save hook refreshes Redis cache) ─
    doc.showPrediction = showPrediction;
    await doc.save();

    return res.status(200).json({
      success: true,
      message: `showPrediction has been set to ${showPrediction}.`,
      data: { showPrediction: doc.showPrediction },
    });
  } catch (error) {
    console.error("RankPredictorScoreRanges updateShowPrediction error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update showPrediction.",
    });
  }
};
