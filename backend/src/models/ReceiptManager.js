const mongoose = require("mongoose");

const receiptManageSchema = new mongoose.Schema(
  {
    formNumber: {
      type: String,
      lowercase: true,
      index: true,
    },

    formType: {
      type: String,
      lowercase: true,
      index: true,
    },

    receiptNumber: {
      type: String,
      lowercase: true,
      unique: true,
      index: true,
    },

    generatedFor: {
      type: String,
      lowercase: true,
      index: true,
    },

    generatedIn: {
      type: String,
      lowercase: true,
    },

    generateAt: {
      type: Date,
    },

    notes: {
      type: String,
    },
  },
  { timestamps: true },
);

receiptManageSchema.index({
  createdAt: -1,
});

module.exports = mongoose.model("ReceiptManager", receiptManageSchema);
