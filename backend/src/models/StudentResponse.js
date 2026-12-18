// models/StudentResponse.js
const mongoose = require("mongoose");

const studentResponseSchema = new mongoose.Schema(
  {
    testId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Test",
      required: true,
    },

    rollNo: Number,

    answers: [
      {
        questionNo: Number,
        answer: String,
      },
    ],

    TOTR: Number,
    TOTW: Number,
    TOTL: Number,
  },
  { timestamps: true },
);

studentResponseSchema.index({ testId: 1, rollNo: 1 }, { unique: true });

module.exports = mongoose.model("StudentResponse", studentResponseSchema);
