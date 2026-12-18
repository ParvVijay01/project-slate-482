const { default: mongoose } = require("mongoose");

const rollNoDiscountSchema = new mongoose.Schema(
  {
    formNumber: {
      type: Number,
      unique: true,
      required: true,
    },
    rollNumber: {
      type: Number,
      unique: true,
      required: true,
    },
    oldStudentName: {
      type: String,
      required: true,
      default: "na",
    },
    amount: {
      type: Number,
      required: true,
      default: 0,
    },
    updatedBy: {
      type: String,
      required: true,
      default: "na",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model(
  "RollNumberDiscountCounter",
  rollNoDiscountSchema,
);
