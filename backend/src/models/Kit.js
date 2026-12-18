// models/Kit.js
const mongoose = require("mongoose");

const kitSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      unique: true,
    },
    description: { type: String, lowercase: true, trim: true, default: "-" },
    totalQty: {
      type: Number,
      required: true,
      default: 0,
    },
    distribution: {
      type: Number,
      enum: [0, 1, 2],
      default: 1, // 1/2 = only 1/2 item per student, 0 means => all subkits
    },
    isModule: {
      type: Boolean,
      default: false,
    },
    priority: {
      type: Number,
      default: 1,
    },
    targetCourse: [
      {
        type: String,
        lowercase: true,
        trim: true,
        default: "all",
      },
    ],
    targetBatch: [
      {
        type: String,
        uppercase: true,
        trim: true,
        default: "all",
      },
    ],
    medium: {
      type: String,
      enum: ["english", "hindi", "english + hindi"],
      default: "english",
      lowercase: true,
      trim: true,
    },
    moduleSubject: {
      type: String,
      lowercase: true,
      trim: true,
      enum: [
        "physics",
        "chemistry",
        "biology",
        "p+c+b",
        "p+c",
        "p+b",
        "c+b",
        "c+m",
        "common",
      ],
      default: "physics",
    },
    kitType: {
      type: String,
      lowercase: true,
      trim: true,
      enum: [
        "module",
        "t-shirt",
        "hoodie",
        "basic-kit",
        "bottle",
        "umbrella",
        "bag",
        "other",
      ],
      default: "module",
    },
    distributionEnabled: {
      type: Boolean,
      default: true,
    },
    newKit: {
      type: Boolean,
      default: true,
    },
    bg_color: {
      type: String,
      default: "#ffffff",
    },
    subkits: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "SubKits",
      },
    ],
  },
  { timestamps: true },
);

module.exports = mongoose.model("Kit", kitSchema);
