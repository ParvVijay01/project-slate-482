// const Leads = require("../models/Leads");
// const createError = require("../utils/createError");

const Leads = require("../../models/leads/Leads");

const createError = (message, code) => {
  const err = new Error(message);
  err.code = code;
  return err;
};

exports.createLead = async (req, res) => {
  try {
    const {
      name,
      contactNumber,
      applicationNumber,
      rollNumber,
      dob,
      lastNeetScore,
      expectedReNeetScore,
      category,
    } = req.body;

    // Validate required fields
    if (
      !name ||
      !contactNumber ||
      !applicationNumber ||
      !rollNumber ||
      !dob ||
      lastNeetScore == null ||
      expectedReNeetScore == null ||
      !category
    ) {
      throw createError("All fields are required", 400);
    }

    // Check duplicate application number
    const existingLead = await Leads.findOne({
      applicationNumber,
    });

    if (existingLead) {
      throw createError(
        "Lead with this application number already exists",
        409,
      );
    }

    const lead = await Leads.create({
      name,
      contactNumber,
      applicationNumber,
      rollNumber,
      dob,
      lastNeetScore,
      expectedReNeetScore,
      category,
    });

    return res.status(201).json({
      success: true,
      message: "Lead created successfully",
      data: lead,
    });
  } catch (error) {
    console.error(error);

    return res.status(error.code || 500).json({
      success: false,
      message: error.message || "Failed to create lead",
    });
  }
};
