const mongoose = require("mongoose");

const sessionYearSchema = new mongoose.Schema(
  {
    sessionYear: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      unique: true,
    },
    counter: { type: Number, default: 10000 }, // formNumber counter
    rollNumberPrefix: {
      type: Number,
      required: true,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("SessionYears", sessionYearSchema);
