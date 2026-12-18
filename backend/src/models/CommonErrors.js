const mongoose = require("mongoose");

const errorSchema = new mongoose.Schema(
  {
    source: { type: String },
    error: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true },
);

module.exports = mongoose.model("CommonErrors", errorSchema);
