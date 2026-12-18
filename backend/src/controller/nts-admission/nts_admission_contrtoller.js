const { default: mongoose } = require("mongoose");
const { createError } = require("../../helper/error");
const Counter = require("../../models/Counter");
const NTSAdmissionForm = require("../../models/NTSAdmissionForm");

exports.createNtsAdmissionForm = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const admission_data = req.body;

    if (
      admission_data.mobileNumber.length != 10 ||
      !admission_data.sessionYear
    ) {
      throw createError("invalid mobile number or session year", 400);
    }

    admission_data.course = "cw-nts";

    //  generate form number here
    const formNumber = await Counter.findOneAndUpdate(
      { key: "NTS_FORM_NO" },
      { $inc: { seq: 1 } },
      { new: true, upsert: true, session },
    ).lean();

    const form_number = `CWNTS/27/${formNumber.seq}`;

    const NTS_ADMSSION_FORM = await NTSAdmissionForm({
      ...admission_data,
      formNumber: form_number,
    });

    await NTS_ADMSSION_FORM.save({ session });

    await session.commitTransaction();
    // send text message from here

    return res.status(201).json({
      success: true,
      message: "NTS 2026-2027 From is successfully submitted",
      data: { form: NTS_ADMSSION_FORM },
    });
  } catch (error) {
    console.log(error);
    await session.abortTransaction();

    if (error?.errorResponse?.code === 11000) {
      return res.status(400).json({
        success: false,
        message: error?.errorResponse?.errmsg?.includes(
          "mobileNumber_text_sessionYear_text dup key",
        )
          ? "Entered Mobile Number Was Already Registered"
          : "Error While! creating NTS form ",
        error: error.message,
      });
    }
    return res.status(500).json({
      success: false,
      message: "Error While! creating NTS form ",
      error: error.message,
    });
  } finally {
    await session.endSession();
  }
};
