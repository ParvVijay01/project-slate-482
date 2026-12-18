const { default: mongoose } = require("mongoose");

const counterSchema = new mongoose.Schema({
  counter: {
    type: Number,
    default: 1000,
    required: true,
  },
});

module.exports = mongoose.model(
  "AdmisisonFormPaymentReceiptCounter",
  counterSchema
);
