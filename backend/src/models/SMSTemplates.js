const { default: mongoose } = require("mongoose");

const smsTemplateSchema = new mongoose.Schema({
  name: {
    type: String,
    lowercase: true,
    unique: true,
    trim: trim,
    required: true,
  },
  template_id: {
    type: String,
    lowercase: true,
    unique: true,
    trim: trim,
    required: true,
  },
  template_text: {
    type: String,
    lowercase: true,
    unique: true,
    trim: trim,
    required: true,
  },
  variables: [
    {
      name: {
        type: String,
        lowercase: true,
        trim: trim,
        required: true,
      },
      v_type: {
        type: String,
        enum: ["DATE", "TEXT", "NUMBER", "ALPANUM", "TIME"],
        default: "TEXT",
        trim: trim,
        required: true,
      },
      user_defined: {
        type: Boolean,
        default: false,
        required: true,
      },
      collection_name: {
        type: String,
        enum: ["STUDENT", "USER"],
        default: "STUDENT",
        trim: trim,
        required: true,
      },
    },
  ],
});

module.exports = mongoose.Model("SMSTemplates", smsTemplateSchema);
