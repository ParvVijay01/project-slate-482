const mongoose = require("mongoose")

const enquiryOTPSchema = new mongoose.Schema({
    mobileNumber: {
        type: String,
        required: true
    },
    code: {
        type: Number,
        required: true
    },
    isUsed: {
        type: Boolean,
        default: "false"
    },
    createdAt: {
        type: Date,
        default: Date.now,
        expires: "15m", // Document will be removed after 1 hour
    },
})

module.exports = mongoose.model("EnquiryOTP", enquiryOTPSchema)