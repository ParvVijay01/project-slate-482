const { generateOTP } = require("../helper/RollNumber");
const { TEMPLATE_IDS } = require("../helper/template_ids");
const { sendTextMessage } = require("../helper/textMessage");
const AdmissionRequests = require("../models/AdmissionRequests");
const CWSAT = require("../models/CWSAT");
const RefetchFormVerification = require("../models/RefetchFormVerification");
const Student = require("../models/Student");

exports.getOTPFormNTSFormVerification = async (req, res) => {
  try {
    const { form_number } = req.params;

    const FORM_NUMBER = Number(form_number);

    if (isNaN(FORM_NUMBER)) {
      return res.status(400).json({
        success: false,
        message: `invalid mobile number`,
      });
    }

    // AdmissionRequests.findOne

    const [form, isStudent] = await Promise.all([
      AdmissionRequests.findOne({
        formNumber: FORM_NUMBER,
        course: "cw-nts",
      }),
      Student.findOne({
        formNumber: FORM_NUMBER,
        course: "cw-nts",
      }),
    ]);

    if (!form) {
      return res.status(404).json({
        success: false,
        message: "No FORM Found With This Form Number",
      });
    }

    // if (isStudent) {
    //   return res.status(400).json({
    //     success: false,
    //     message: `Students Enrollment is already done`,
    //   });
    // }

    // if (form && !isStudent) {
    if (form) {
      // send verification OTP
      const MOBILE_NUMBER = form.mobileNumber;
      const PARENT_MOBILE_NUMBER = form.parent.parentContact;
      const OTP = generateOTP();

      const MESSAGE = `Welcome to CareerWill NEET!

Your verification OTP for the CW-NTS (2026-2027) admission form is ${OTP}. This OTP expires in 10 minutes.

For your security, do not share it with anyone.`;

      await Promise.all([
        sendTextMessage(MESSAGE, TEMPLATE_IDS.refetchForm, MOBILE_NUMBER),
        sendTextMessage(
          MESSAGE,
          TEMPLATE_IDS.refetchForm,
          PARENT_MOBILE_NUMBER,
        ),
      ]);

      const OTP_DATA = new RefetchFormVerification({
        first_number: MOBILE_NUMBER,
        second_number: PARENT_MOBILE_NUMBER,
        formNumber: FORM_NUMBER,
        code: OTP,
        isUsed: false,
      });

      await OTP_DATA.save();

      return res.status(201).json({
        success: true,
        message: "Form Details Found",
        data: {
          form,
        },
      });
    } else {
      return res.status(400).json({
        success: false,
        message: `someting wrong`,
        data: {
          form,
          isStudent,
        },
      });
    }
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! getting OTP form ",
      error: error.message,
    });
  }
};

exports.verifyOTPForFormRefetch = async (req, res) => {
  try {
    const { form_number, otp } = req.query;
    const FORM_NUMBER = Number(form_number);
    const OTP = Number(otp);

    if (isNaN(FORM_NUMBER) || isNaN(OTP)) {
      return res.status(400).json({
        success: false,
        message: `invalid Form Number/OTP`,
      });
    }

    const FORM_OTP = await RefetchFormVerification.findOneAndDelete({
      formNumber: FORM_NUMBER,
      code: OTP,
    });

    if (!FORM_OTP) {
      return res.status(404).json({
        success: false,
        message: "No OTP Found/Invalid OTP",
      });
    }

    const FORM = await AdmissionRequests.findOne({ formNumber: FORM_NUMBER });

    return res.status(200).json({
      success: true,
      message: "OTP Verified",
      data: { FORM },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While!  ",
      error: error.message,
    });
  }
};

exports.getFormNumberByMobileNumber = async (req, res) => {
  try {
    const { mobile_number } = req.query;

    if (!mobile_number) {
      // invalid mobile number
      return res.status(400).json({
        success: false,
        message: `invalid mobile number`,
      });
    }
    // if (!mobile_number || !/^[6-9][0-9]{9}$/.test(mobile_number)) {
    //   // invalid mobile number
    //   return res.status(400).json({
    //     success: false,
    //     message: `invalid mobile number`,
    //   });
    // }

    const STUDENT = await Student.findOne({
      mobileNumber: mobile_number,
      sessionYear: "2026-2027",
      course: "cw-nts",
    });

    if (!STUDENT) {
      // student not found
      return res.status(400).json({
        success: false,
        message: `No Sudent Found`,
      });
    }

    // send the OTP
    const MOBILE_NUMBER = STUDENT.mobileNumber;
    const PARENT_MOBILE_NUMBER = STUDENT.parent.parentContact;
    const OTP = generateOTP();

    const MESSAGE = `Welcome to CareerWill NEET!

Your verification OTP for the CW-NTS (2026-2027) admission form is ${OTP}. This OTP expires in 10 minutes.

For your security, do not share it with anyone.`;

    await Promise.all([
      sendTextMessage(MESSAGE, TEMPLATE_IDS.refetchForm, MOBILE_NUMBER),
      // sendTextMessage(MESSAGE, TEMPLATE_IDS.refetchForm, PARENT_MOBILE_NUMBER),
    ]);

    const OTP_DATA = new RefetchFormVerification({
      first_number: MOBILE_NUMBER,
      second_number: PARENT_MOBILE_NUMBER,
      formNumber: STUDENT.formNumber,
      code: OTP,
      isUsed: false,
    });

    await OTP_DATA.save();

    return res.status(201).json({
      success: true,
      message: "Form Details Found",
      data: {
        formNumber: STUDENT.formNumber,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Fetching Form Number ",
      error: error.message,
    });
  }
};

exports.sendVerificationOTPToCWSATForm = async (req, res) => {
  try {
    const { form } = req.query;

    if (!form) {
      // invalid mobile number
      return res.status(400).json({
        success: false,
        message: `invalid form number`,
      });
    }
    // if (!mobile_number || !/^[6-9][0-9]{9}$/.test(mobile_number)) {
    //   // invalid mobile number
    //   return res.status(400).json({
    //     success: false,
    //     message: `invalid mobile number`,
    //   });
    // }

    const STUDENT = await CWSAT.findOne({
      cwsatFormNumber: { $in: [form?.toUpperCase(), form?.toLowerCase()] },
    });

    if (!STUDENT) {
      // student not found
      return res.status(400).json({
        success: false,
        message: `No Sudent Found`,
      });
    }

    // send the OTP
    const MOBILE_NUMBER = STUDENT.mobileNumber;
    const OTP = generateOTP();

    const MESSAGE = `Welcome to CareerWill NEET!

Your verification OTP for the CW-NTS (2026-2027) admission form is ${OTP}. This OTP expires in 10 minutes.

For your security, do not share it with anyone.`;

    await Promise.all([
      sendTextMessage(MESSAGE, TEMPLATE_IDS.refetchForm, MOBILE_NUMBER),
      // sendTextMessage(MESSAGE, TEMPLATE_IDS.refetchForm, PARENT_MOBILE_NUMBER),
    ]);

    const OTP_DATA = new RefetchFormVerification({
      first_number: MOBILE_NUMBER,
      second_number: MOBILE_NUMBER,
      formNumber: STUDENT.cwsatFormNumber,
      code: OTP,
      isUsed: false,
    });

    await OTP_DATA.save();

    return res.status(201).json({
      success: true,
      message: "Form Details Found",
      data: {
        formNumber: STUDENT.cwsatFormNumber,
        mobileNumber: MOBILE_NUMBER,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Fetching Form Number ",
      error: error.message,
    });
  }
};

exports.verifyCWSATFormOTP = async (req, res) => {
  try {
    const { form_number, otp } = req.query;
    const FORM_NUMBER = String(form_number);
    const OTP = Number(otp);

    if (!FORM_NUMBER || isNaN(OTP)) {
      return res.status(400).json({
        success: false,
        message: `invalid Form Number/OTP`,
      });
    }

    const FORM_OTP = await RefetchFormVerification.findOneAndDelete({
      formNumber: FORM_NUMBER,
      code: OTP,
    });

    if (!FORM_OTP) {
      return res.status(404).json({
        success: false,
        message: "No OTP Found/Invalid OTP",
      });
    }

    const FORM = await CWSAT.findOne({
      cwsatFormNumber: {
        $in: [FORM_NUMBER?.toLowerCase(), FORM_NUMBER?.toUpperCase()],
      },
    });

    return res.status(200).json({
      success: true,
      message: "OTP Verified",
      data: { FORM },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While!  ",
      error: error.message,
    });
  }
};
