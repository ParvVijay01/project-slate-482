// models/Kit.js
const mongoose = require("mongoose");

const ExtraKitAssignmentSchema = new mongoose.Schema(
  {
    askedBy: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    reason: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    date: {
      type: Date,
      required: true,
    },
    kits: [
      {
        _id: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Kit",
          required: true,
        },
        qty: {
          type: Number,
          required: true,
          min: 1,
        },
        date: {
          type: Date,
          default: Date.now(),
        },

        SUBKITS: [
          {
            _id: {
              type: mongoose.Schema.Types.ObjectId,
              ref: "SubKits",
              required: true,
            },
            qty: {
              type: Number,
              required: true,
              min: 1,
            },
            date: {
              type: Date,
              default: Date.now(),
            },
          },
        ],
      },
      // },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "ExtraKitAssignments",
  ExtraKitAssignmentSchema
);
