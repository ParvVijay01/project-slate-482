// models/Fee.js
const mongoose = require("mongoose");
const { REDIS_CLIENT } = require("../config/redis.config");

const EncryptedFieldSchema = new mongoose.Schema(
  {
    cipherTextB64: { type: String, required: true }, // base64
    ivB64: { type: String, required: true }, // base64
    tagB64: { type: String, required: true }, // base64
  },
  { _id: false },
);

const settingSchema = new mongoose.Schema(
  {
    razorpay: {
      key: {
        type: String,
        required: true,
        default: "",
      },
      secret: { type: EncryptedFieldSchema, required: true },
    },
    images: {
      home: [{ url: { type: String }, id: String }],
    },
  },
  { timestamps: true },
);
settingSchema.post("save", async function (doc) {
  try {
    await REDIS_CLIENT.set(
      "settings",
      JSON.stringify({ razorpay: { key: doc.toObject().razorpay.key } }),
      {
        EX: 86400, // 24 hours
      },
    );
  } catch (err) {
    console.error("Settings cache update failed:", err);
  }
});

module.exports = mongoose.model("Settings", settingSchema);
