const mongoose = require("mongoose");
const { REDIS_CLIENT } = require("../config/redis.config");

const websiteSettingSchema = new mongoose.Schema({
  bannerImages: [
    {
      public_id: { type: String, default: "" },
      url: { type: String, default: "" },
      course_url: { type: String, default: "" },
    },
  ],
  admissionForm: {
    showoOnlinePaymentButton: {
      type: Boolean,
      default: false,
    },
  },
  cwsat: {
    currentExamDate: {
      type: Date,
    },
    examTime: {
      type: String,
      default: "10:00 AM",
    },
    nextExamDate: {
      type: Date,
    },
    formFees: {
      type: Number,
      default: 100,
    },
  },
  cwsat_discounts: [
    {
      percentage: { type: Number },
      amount: { type: Number },
    },
  ],
  exam_centers: [
    {
      address: { type: String, default: "", trim: true, lowercase: true },
      city: { type: String, default: "", trim: true, lowercase: true },
      admission_open: {
        type: Boolean,
        default: false,
      },
    },
  ],
});

websiteSettingSchema.post("save", async function (doc) {
  const CACHE_KEY = "web_settings";
  const CACHE_OBJECT = doc.toObject();
  // delete CACHE_OBJECT.bannerImages;

  // const CWSAT = WEB_SETTINGS.cwsat;
  await REDIS_CLIENT.set(CACHE_KEY, JSON.stringify(CACHE_OBJECT), {
    EX: 86400, // 24 hours
  });
});

module.exports = mongoose.model("WebsiteSetting", websiteSettingSchema);
