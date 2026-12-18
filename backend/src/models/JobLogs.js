const mongoose = require("mongoose");

const jobsSchema = new mongoose.Schema({
  jobName: String,
  jobDate: Date,
  startTimeUTC: String,
  startTimeIST: String,
  note: String,
  details: {
    totalPendingPaymentCaptured: Number,
    totalPendingPaymentFailed: Number,
    totalAmountAdjusted: Number,
    totalPendingPaymentsFound: Number,
    initialPendingPayments: [mongoose.Schema.Types.Mixed],
    updatedPayments: [
      {
        previous: mongoose.Schema.Types.Mixed,
        updated: mongoose.Schema.Types.Mixed,
      },
    ],
  },
  status: {
    type: String,
    enum: ["STARTED", "COMPLETED", "FAILED", "PARTIAL"],
    default: "STARTED",
  },
  error: [mongoose.Schema.Types.Mixed],
});

module.exports = mongoose.model("JobLogs", jobsSchema);
