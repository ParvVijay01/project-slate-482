const mongoose = require("mongoose");

const challanSchema = new mongoose.Schema(
  {
    kit: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Kit",
      default: null,
    },
    subkit: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubKits",
      default: null,
    },
    dateTimeIST: {
      type: String,
      required: true,
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, "Challan Must Contain More Than 1 Item"],
    },
    challanNumber: {
      type: String,
      required: true,
      minLength: [4, "Challan Number Must Be Greater Than 4 Characters"],
    },
    publishingPress: {
      type: String,
    },
    image: {
      public_id: { type: String, default: "" },
      url: { type: String, default: "" },
    },
  },
  { timestamps: true },
);
module.exports = mongoose.model("Challan", challanSchema);
