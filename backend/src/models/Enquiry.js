const mongoose = require("mongoose");

const enquirySchema = new mongoose.Schema(
  {
    counselorName: {
      type: String,
      required: true,
      default: "FBSTW", // filled by student through website
      trim: true,
      uppercase: true,
    },
    enquiryThrough: {
      type: String,
      required: true,
      enum: ["WALK-IN", "CALL", "FBSTW", "N/A"],
      default: "N/A",
      trim: true,
      uppercase: true,
    },
    state: {
      type: String,
      required: true,
      default: "N/A",
      trim: true,
      uppercase: true,
    },
    city: {
      type: String,
      required: true,
      default: "N/A",
      trim: true,
      uppercase: true,
    },
    currentCoaching: {
      type: String,
      required: true,
      default: "n/a",
      trim: true,
      lowercase: true,
    },
    enquiryOutcome: {
      type: String,
      required: true,
      enum: ["WALK_IN TO THE CENTER", "NOT WALKING IN TO THE CENTER", "N/A"],
      default: "N/A", // filled by student through website
      trim: true,
      uppercase: true,
    },
    enquiryPriority: {
      type: Number,
      required: true,
      default: 5,
    },
    howDidYouHearAboutUs: {
      type: String,
      default: "N/A",
      trim: true,
      uppercase: true,
    },
    enquirySource: {
      type: String,
      required: true,
      enum: [
        "BD_TEAM",
        "FRONT_DESK",
        "WEBSITE_VISIT",
        "INSTAGRAM_LINK",
        "YT_LINK",
        "FB_LINK",
        "WHATSAPP_LINK",
        "TELEGRAM_LINK",
        "N/A",
      ],
      default: "WEBSITE_VISIT",
      trim: true,
      uppercase: true,
    },
    locationOfStudent: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      enum: [
        "CORAL PARK",
        "LAND MARK",
        "JAWAHAR NAGAR",
        "VIBRANT TOWER",
        "ALLEN SATHYARTH 1",
        "N/A",
      ],
      default: "N/A",
    },
    name: { type: String, required: true, default: "N/A" },
    mobileNumber: { type: String, required: true },
    query: { type: String, required: true },
    targetClass: {
      type: String,
      enum: ["XI", "XII", , "XI+XII", "XII-PASS"],
      default: "XI",
      uppercase: true,
    },
    status: {
      type: String,
      enum: [
        "ACTIVE",
        "RESOLVED",
        "LOST",
        "FOLLOW UP REQUIRED",
        "INTERESTED",
        "NOT INTERESTED",
        "SWITCH OFF",
        "RINGING/BUSY",
        "ADMISSION DONE",
        "THINK AND DECIDE",
      ],
      default: "ACTIVE",
      uppercase: true,
    },
    remark: {
      type: String,
      default: "N/A",
      uppercase: true,
    },
    offlineCenterSpecific: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

// fast lookup
enquirySchema.index({ mobileNumber: 1 });

// filtering
enquirySchema.index({ status: 1 });
enquirySchema.index({ targetClass: 1 });
enquirySchema.index({ enquirySource: 1 });

// sorting
enquirySchema.index({ createdAt: -1 });

// search
enquirySchema.index({
  name: "text",
  query: "text",
  remark: "text",
});

module.exports = mongoose.model("Enquiry", enquirySchema);
