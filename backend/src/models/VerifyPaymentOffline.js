const mongoose = require("mongoose");

const verifySchema = new mongoose.Schema({
  formNumber: {
    type: String,
    required: true,
    unique: true,
  },
  code: {
    type: Number,
    required: true,
  },
  isUsed: {
    type: Boolean,
    default: "false",
  },
});

module.exports = mongoose.model("VerifyPaymentOffline", verifySchema);
