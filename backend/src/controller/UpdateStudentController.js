const { parseDate } = require("../helper/RollNumber");
const Student = require("../models/Student");

exports.updateStudentInfo = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      className,
      previousSchoolName,
      medium,
      DOB,
      gender,
      category,
    } = req.body;
    const STUDENT = await Student.findById(id);

    if (!STUDENT) {
      return res.status(404).json({
        message: "Student not found with this Id",
      });
    }

    STUDENT.name = name?.trim() || STUDENT.name;
    STUDENT.class = className?.trim() || STUDENT.class;
    STUDENT.previousSchoolName =
      previousSchoolName?.trim() || STUDENT.previousSchoolName;
    STUDENT.medium = medium?.trim() || STUDENT.medium;
    STUDENT.gender = gender?.trim() || STUDENT.gender;
    STUDENT.category = category?.trim() || STUDENT.category;
    STUDENT.DOB = DOB ? parseDate(DOB) : STUDENT.DOB;

    STUDENT.formNumber = STUDENT.formNumber
      ? STUDENT.formNumber
      : String(new Date().getTime());

    await STUDENT.save();
    return res.status(200).json({
      message: "Student details have been updated successfully",
    });
  } catch (err) {
    console.log("Error in updating student details :", err);
    return res.status(500).json({
      message: "Error in Updating Student details",
    });
  }
};

exports.updateStudentsMetaInformation = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      tShirtSize,
      howDidYouHearAboutUs,
      programmeName,
      emergencyContact,
    } = req.body;
    const STUDENT = await Student.findById(id);

    if (!STUDENT) {
      return res.status(404).json({
        message: "Student not found with this Id",
      });
    }

    STUDENT.tShirtSize = tShirtSize?.trim() || STUDENT.tShirtSize;
    STUDENT.howDidYouHearAboutUs =
      howDidYouHearAboutUs?.trim() || STUDENT.howDidYouHearAboutUs;
    STUDENT.programmeName = programmeName?.trim() || STUDENT.programmeName;
    STUDENT.emergencyContact =
      emergencyContact?.trim() || STUDENT.emergencyContact;
    STUDENT.formNumber = STUDENT.formNumber
      ? STUDENT.formNumber
      : String(new Date().getTime());

    await STUDENT.save();
    return res.status(200).json({
      message: "Student meta details have been updated successfully",
    });
  } catch (err) {
    console.log("Error in updating student meta details :", err);
    return res.status(500).json({
      message: "Error in Updating Student details",
    });
  }
};

exports.updateStudentsAddressDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      state,
      city,
      pinCode,
      permanentAddress,
      currentAddress,
      whatsAppNumber,
      mobileNumber,
      email,
    } = req.body;
    const STUDENT = await Student.findById(id);

    if (!STUDENT) {
      return res.status(404).json({
        message: "Student not found with this Id",
      });
    }

    STUDENT.state = state?.trim() || STUDENT.state;
    STUDENT.city = city?.trim() || STUDENT.city;
    STUDENT.pinCode = pinCode?.trim() || STUDENT.pinCode;
    STUDENT.permanentAddress =
      permanentAddress?.trim() || STUDENT.permanentAddress;
    STUDENT.currentAddress = currentAddress?.trim() || STUDENT.permanentAddress;
    STUDENT.whatsAppNumber = whatsAppNumber?.trim() || STUDENT.whatsAppNumber;
    STUDENT.mobileNumber = mobileNumber?.trim() || STUDENT.mobileNumber;
    STUDENT.email = email?.trim() || STUDENT.email;
    STUDENT.formNumber = STUDENT?.formNumber ? STUDENT?.formNumber : 1;
    STUDENT.formNumber = STUDENT.formNumber
      ? STUDENT.formNumber
      : String(new Date().getTime());

    await STUDENT.save();
    return res.status(200).json({
      message: "Student Address details have been updated successfully",
    });
  } catch (err) {
    console.log("Error in updating student address details :", err);
    return res.status(500).json({
      message: "Error in Updating Student address details",
    });
  }
};

exports.updateStudentParentInfo = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      occupation,
      fatherName,
      motherName,
      parentContact,
      parentWhatsapp,
      email,
    } = req.body;

    const STUDENT = await Student.findById(id);

    if (!STUDENT) {
      return res.status(404).json({
        message: "Student not found with this ID",
      });
    }

    // Update only provided fields
    if (occupation) STUDENT.parent.occupation = occupation.trim();
    if (fatherName) STUDENT.parent.fatherName = fatherName.trim();
    if (motherName) STUDENT.parent.motherName = motherName.trim();
    if (parentContact) STUDENT.parent.parentContact = parentContact.trim();
    if (email) STUDENT.parent.email = email.trim();
    if (parentWhatsapp) STUDENT.parent.parentWhatsapp = parentWhatsapp.trim();
    STUDENT.formNumber = STUDENT.formNumber
      ? STUDENT.formNumber
      : String(new Date().getTime());
    await STUDENT.save();

    return res.status(200).json({
      message: "Parent details have been updated successfully",
    });
  } catch (err) {
    console.error("Error updating parent details:", err);
    return res.status(500).json({
      message: "Error updating parent details",
      error: err.message,
    });
  }
};

exports.updateStudentImage = async (req, res) => {
  try {
    const { public_id, url } = req.body;
    const { rollNo } = req.params;
    if (!public_id || !url) {
      return res.status(400).json({
        success: false,
        message: `Invalid Date ? ID: ${public_id} URL: ${url}`,
      });
    }

    if (!rollNo) {
      return res.status(400).json({
        success: false,
        message: `Invalid roll number ${rollNo}`,
      });
    }

    const image = { public_id, url };
    const student = await Student.findOne({ rollNo });

    if (!student) {
      return res.status(400).json({
        success: false,
        message: `No Student Found`,
      });
    }

    student.image = image;
    student.formNumber = student.formNumber
      ? student.formNumber
      : String(new Date().getTime());
    await student.save();

    return res.status(200).json({
      success: true,
      message: "Image Updated Successfully",
      data: student,
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong: While Update Image",
      error: error?.message || undefined,
    });
  }
};
