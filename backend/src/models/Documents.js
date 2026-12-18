const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const documentSchema = new mongoose.Schema(
  {
    emp_id: {
      type: String,
      required: true,
      default: "N/A",
      unique: true,
      trim: true,
      lowercase: true,
    },
    doc_images: [
      {
        public_id: { type: String, default: "" },
        url: { type: String, default: "" },
        name_in_doc: { type: String, default: "" },
        doc_type: {
          type: String,
          default: "",
          trim: true,
          uppercase: true,
        },
      },
    ],
    bankDetails: {
      bank_name: { type: String, default: "" },
      account_number: { type: String, default: "" },
      ifsc_code: { type: String, default: "" },
      account_holder_name: { type: String, default: "" },
    },
  },
  { timestamps: true, timeseries: true },
);

module.exports = mongoose.model("Documents", documentSchema);
