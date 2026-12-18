const mongoose = require("mongoose");

const setItem = new mongoose.Schema({
  kit: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Kit",
    required: true,
  },
  // quantity: {
  //   type: Number,
  //   required: true,
  //   min: 1,
  // },
});

const kitSetSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      unique: true,
    },
    setCode: {
      type: Number,
      required: true,
      unique: true,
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
    totalDistributed: {
      type: Number,
      // required: true,
      default: 0,
    },
    subject: {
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
    kits: [setItem],
    enableDistribution: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("KitSet", kitSetSchema);
