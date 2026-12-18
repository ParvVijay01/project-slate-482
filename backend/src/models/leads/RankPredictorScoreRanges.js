const mongoose = require("mongoose");
const { REDIS_CLIENT } = require("../../config/redis.config");

const CACHE_KEY = "rank_predictor_score_ranges";
const CACHE_TTL = 86400; // 24 hours

const rankPredictorMakrs = new mongoose.Schema(
  {
    marksRange: [
      {
        marks: {
          type: Number,
          require: true,
        },
        minPossibleRank: {
          type: Number,
          require: true,
        },
        maxPossibleRank: {
          type: Number,
          require: true,
        },
      },
    ],
    showPrediction: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

// ── Post-save hook: keep Redis cache in sync after every save ──
rankPredictorMakrs.post("save", async function (doc) {
  try {
    await REDIS_CLIENT.set(CACHE_KEY, JSON.stringify(doc.toObject()), {
      EX: CACHE_TTL,
    });
  } catch (err) {
    console.error("RankPredictorScoreRanges: failed to update Redis cache:", err);
  }
});

module.exports = mongoose.model(
  "RankPredictorScoreRanges",
  rankPredictorMakrs,
);

