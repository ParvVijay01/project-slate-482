const mongoose = require("mongoose");
const Enquiry = require("../../models/Enquiry");
const SessionDatabaseManager = require("../../models/SessionDatabaseManager");
const SessionYears = require("../../models/SessionYears");
const Student = require("../../models/Student");
const Batch = require("../../models/Batch");

exports.createDefaultSessionData = async (req, res) => {
  try {
    const SY = "test";
    const SESSION_YEAR = new SessionYears({ sessionYear: SY });
    const CREATED_SESSION_YEAR = await SESSION_YEAR.save();
    const sessionDatabaseManager = {
      sessionYear: CREATED_SESSION_YEAR,
      sessionYearForFormSubmissions: CREATED_SESSION_YEAR,
      sessionYearForDataFetch: CREATED_SESSION_YEAR,
      rollNumberPrefix: 0,
      totalFees: {
        nurture: 120000,
        achiever: 120000,
        enthuse: 120000,
        formFee: 100,
      },
    };

    const CREATED_SESSION_DATABASE_MANAGER =
      await SessionDatabaseManager.create(sessionDatabaseManager);

    return res.status(201).json({
      success: true,
      message: "default session data created succssfully",
      data: { CREATED_SESSION_YEAR, CREATED_SESSION_DATABASE_MANAGER },
    });
  } catch (err) {
    res
      .status(500)
      .json({ message: "something went wrong while adding default session" });
  }
};

// mongoose
//   .connect(process.env.MONGO_URL)
//   .then(() => console.log("✅ MongoDB connected"))
//   .catch((err) => console.error("❌ MongoDB connection error:", err));

exports.addMissingStudentFields = async (req, res) => {
  try {
    const SESSION_AND_SETTNG =
      await SessionDatabaseManager.findOne().populate("sessionYear");

    if (!SESSION_AND_SETTNG) {
      return res.status(400).json({ message: "Session details not found" });
    }

    const result = await Student.updateMany(
      {},
      {
        $set: {
          district: "",
          currentAddress: "",
          whatsAppNumber: "9999999999",
          course: "",
          formNumber: "",
          "CWSAT.isGiven": false,
          "CWSAT.percentage": 0,
          "CWSAT.scholarship": 0,
          "parent.parentWhatsapp": "",
          idCard: true,
          // sessionYear: SESSION_AND_SETTNG.sessionYear.sessionYear,
        },
      },
      { upsert: false },
    );

    return res
      .status(201)
      .json({ message: `✅ Updated ${result.modifiedCount} student records` });
  } catch (error) {
    console.error("❌ Error updating students:", error);
    return res.status(400).json({ message: `❌ Error updating students:"` });
  } finally {
    // mongoose.connection.close();
  }
};

exports.removeAddedStudentFields = async (req, res) => {
  try {
    const result = await Student.updateMany(
      {},
      {
        $unset: {
          district: "",
          currentAddress: "",
          whatsAppNumber: "",
          formNumber: "",
          course: "",
          CWSAT: "",
          "parent.parentWhatsapp": "",
          sessionYear: "",
        },
      },
    );

    return res.status(200).json({
      message: `🧹 Removed fields from ${result.modifiedCount} student records`,
    });
  } catch (error) {
    return res.status(400).json({
      message: `❌ Error while removing fields:", error`,
    });
  } finally {
    // mongoose.connection.close();
  }
};

exports.addDefaultBatchQuantities = async (req, res) => {
  try {
    const result = await Batch.updateMany(
      {},
      {
        $set: {
          capacity: 180,
        },
      },
    );

    return res.status(200).json({
      message: `Default batch quantity added ${result.modifiedCount}`,
    });
  } catch (error) {
    return res.status(400).json({
      message: `❌ Error while adding batch quantity`,
    });
  }
};
// addMissingStudentFields();
