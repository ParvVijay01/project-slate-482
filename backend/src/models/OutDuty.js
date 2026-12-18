const mongoose = require("mongoose");

const outDutySchema = new mongoose.Schema(
  {
    emp_id: {
      type: String,
      required: true,
      trim: true,
    },
    outDutyFrom: {
      type: Date,
      required: true,
      default: Date.now,
    },
    outDutyTo: {
      type: Date,
      required: true,
      default: Date.now,
    },
    noOfDays: {
      type: Number,
      required: true,
      default: 0,
    },
    reason: {
      type: String,
      required: true,
    },
    locationDetails: {
      type: String,
      required: true,
    },
    avanceAmountRequired: {
      type: Number,
      default: 0,
    },
    avanceAmountRequirementReason: {
      type: String,
      default: "-",
    },
    out_duty_status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
    },
    remarks: {
      type: String,
    },
    outDutyCompletionDate: {
      start: {
        type: Date,
        default: null,
      },
      end: {
        type: Date,
        default: null,
      },
    },

    expense_details: [
      {
        name: {
          type: String,
          required: true,
          default: "Expense",
        },
        amount: {
          type: Number,
          required: true,
          default: 0,
        },
        date: {
          type: Date,
          required: true,
          default: Date.now,
        },
        remarks: {
          type: String,
        },
        invoice: {
          public_id: String,
          url: String,
        },
      },
    ],
    totalExpense: {
      type: Number,
      required: true,
    },
    expense_status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("OutDuty", outDutySchema);
