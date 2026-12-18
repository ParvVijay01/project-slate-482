// models/Kit.js
const mongoose = require("mongoose");

const kitDemandLogsSchema = new mongoose.Schema(
  {
    parentName: {
      type: String,
    },
    parentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Kit",
    },
    parentQty: {
      type: Number,
      default: 0,
    },
    subkits: [
      {
        subkitName: String,
        subkitId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "SubKits",
        },
        qty: { type: Number, default: 0 },
        date: {
          type: Date,
          default: Date.now(),
        },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("KitDemandLogs", kitDemandLogsSchema);
