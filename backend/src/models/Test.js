// models/Test.js
const mongoose = require("mongoose");

const testSchema = new mongoose.Schema(
  {
    testName: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    testNo: Number,
    totalQuestions: Number,

    answerKey: [
      {
        questionNo: Number,
        option: String,
        subject: { type: String, trim: true, uppercase: true },
        selections: {
          A: String,
          B: String,
          C: String,
          D: String,
          BLANK: String,
          CORRECT: String,
          INCORRECT: String,
        },
      },
    ],
  },
  { timestamps: true },
);

module.exports = mongoose.model("Test", testSchema);
