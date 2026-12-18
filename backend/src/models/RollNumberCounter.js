const { default: mongoose } = require("mongoose");

const counterSchema = new mongoose.Schema({
  counter: {
    type: Number,
    default: 10000,
    required: true,
  },
});

module.exports = mongoose.model("RollNumberCounter", counterSchema);
