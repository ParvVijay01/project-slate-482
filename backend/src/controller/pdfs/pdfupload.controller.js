const {
  uploadPDFFileToS3Bucket,
  deleteFileFromS3Bucket,
} = require("../../middleware/cloudinary");
const Counter = require("../../models/Counter");
const PDFs = require("../../models/PDFs");
const Student = require("../../models/Student");
const User = require("../../models/User");

const uploadPDFToBucket = async (req, res) => {
  try {
    const { name, course, batch, validFrom, validTill, type } = req.body;

    const COURSE = JSON.parse(course);
    const BATCH = JSON.parse(batch);

    if (!req.files?.pdf?.[0] || !req.files?.pdf?.[0]?.buffer) {
      return res.status(400).json({
        success: false,
        message: `no file sent !`,
      });
    }

    const TYPE = type?.toUpperCase()?.trim();

    if (
      !TYPE ||
      !["NOTES", "EXAM_PAPER", "SCHEDULE", "NOTICE", "OTHER"].includes(TYPE)
    ) {
      return res.status(400).json({
        success: false,
        message: `invalid pdf type`,
      });
    }

    if (!Array.isArray(COURSE) || !Array.isArray(BATCH)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Course/Batch Type`,
      });
    }

    const VALID_FROM = new Date(`${validFrom}T00:00:00.000Z`);
    // VALID_FROM.setHours(0, 0, 0, 0);

    const VALID_TILL = new Date(`${validTill}T23:59:59.999Z`);
    // VALID_TILL.setHours(23, 59, 59, 999);

    if (
      !validFrom ||
      !validTill ||
      isNaN(VALID_FROM.getTime()) ||
      isNaN(VALID_TILL.getTime())
    ) {
      return res.status(400).json({
        success: false,
        message: `validity dates not provided/invalid`,
      });
    }

    if (!name || name.length < 2 || !COURSE || !BATCH) {
      return res.status(400).json({
        success: false,
        message: `Invalid PDF Name/ Course or Batch Details`,
      });
    }

    Array.isArray(COURSE) &&
      COURSE.map((crs) => {
        if (
          !["nurture", "enthuse", "achiever", "nts", "employee"].includes(crs)
        ) {
          return res.status(400).json({
            success: false,
            message: `invalid course details`,
          });
        }
      });

    const PDF_FILE = req.files?.pdf?.[0];
    let SOLUTION = null;
    let SOL_MIME_TYPE = null;
    let SOL_PDF_BUFFER = null;
    let SOL_PDF_LINK = {
      public_id: "",
      url: "",
    };
    if (TYPE === "EXAM_PAPER") {
      SOLUTION = req.files?.solu?.[0];
      SOL_PDF_BUFFER = SOLUTION.buffer;
      const SOL_FILE_SIZE = SOLUTION.size / (1024 * 1024);
      SOL_MIME_TYPE = SOLUTION.mimetype;
      if (SOL_FILE_SIZE > 5) {
        return res.status(400).json({
          success: false,
          message: `File Size is larger than 5 MB: ${FILE_SIZE.toFixed(2)} MB`,
        });
      }
      SOL_PDF_LINK = await uploadPDFFileToS3Bucket(
        SOL_PDF_BUFFER,
        name,
        SOL_MIME_TYPE,
      );
    }

    if (!PDF_FILE) {
      // console.log(PDF_FILE);

      return res.status(400).json({
        success: false,
        message: "PDF file is required",
      });
    }

    if (TYPE === "EXAM_PAPER" && !SOLUTION) {
      return res.status(400).json({
        success: false,
        message: `No Solution PDF Found`,
      });
    }

    const PDF_BUFFER = PDF_FILE.buffer;
    const FILE_SIZE = PDF_FILE.size / (1024 * 1024);
    const MIME_TYPE = PDF_FILE.mimetype;
    if (FILE_SIZE > 5) {
      return res.status(400).json({
        success: false,
        message: `File Size is larger than 5 MB: ${FILE_SIZE.toFixed(2)} MB`,
      });
    }

    const uploadToBucket = await uploadPDFFileToS3Bucket(
      PDF_BUFFER,
      name,
      MIME_TYPE,
    );

    const PDF_COUNTER = await Counter.findOneAndUpdate(
      { key: "PDF" },
      { $inc: { seq: 1 } },
      { upsert: true, new: true },
    );

    const pdf = new PDFs({
      name,
      course: COURSE,
      pdfCode: PDF_COUNTER.seq,
      pdf_type: TYPE,
      batches: BATCH,
      pdf_link: uploadToBucket,
      validityFrom: VALID_FROM,
      validTill: VALID_TILL,
      solution_and_answer_key: SOL_PDF_LINK,
    });

    await pdf.save();

    return res.status(200).json({
      success: true,
      message: "PDF Uploaded Successfully",
      data: pdf,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: error.message ?? "Error While! Uploading PDF ",
      error: error.message,
    });
  }
};

const removeFileFromBucket = async (req, res) => {
  try {
    const { pdfCode } = req.query;
    const CODE = Number(pdfCode);

    if (!CODE || CODE < 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid PDF Code`,
      });
    }

    const deletedPDFDoc = await PDFs.findOneAndDelete({ pdfCode: CODE });

    if (!deletedPDFDoc) {
      return res.status(404).json({
        success: false,
        message: "No PDF Records Found",
      });
    }

    console.log(deletedPDFDoc);

    // delete from bucket
    await deleteFileFromS3Bucket(deletedPDFDoc.pdf_link.public_id);

    return res.status(200).json({
      success: true,
      message: "PDF Deleted Successfully",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Removing File From Bucket ",
      error: error.message,
    });
  }
};

const updatePDFVisibilityAndDate = async (req, res) => {
  try {
    const { pdfCode } = req.query;
    const { name, course, batch, validFrom, validTill } = req.body;
    const CODE = Number(pdfCode);

    if (!CODE || CODE < 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid PDF Code`,
      });
    }
    if(!name || name.trim().length < 2 || name.trim().length > 1000){
      return res.status(400).json({
        success: false,
        message: `Invalid PDF Name`,
      });
    }
    if (!Array.isArray(course) || !Array.isArray(batch)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Course/Batch Type`,
      });
    }

    const VALID_FROM = new Date(validFrom);
    VALID_FROM.setHours(0, 0, 0, 0);

    const VALID_TILL = new Date(validTill);
    VALID_TILL.setHours(23, 59, 59, 999);

    if (
      !validFrom ||
      !validTill ||
      isNaN(VALID_FROM.getTime()) ||
      isNaN(VALID_TILL.getTime())
    ) {
      return res.status(400).json({
        success: false,
        message: `validity dates not provided/invalid`,
      });
    }

    const updatedPdf = await PDFs.findOneAndUpdate(
      { pdfCode: CODE },
      {
        $set: {
          name,
          course,
          batches: batch,
          validityFrom: VALID_FROM,
          validTill: VALID_TILL,
        },
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!updatedPdf) {
      return res.status(404).json({
        success: false,
        message: "No PDF Found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "PDF Updated Successfully",
      data: updatedPdf,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Updating Validity and Visibility  ",
      error: error.message,
    });
  }
};

const fetchMyPDFs = async (req, res) => {
  try {
    const { type, id } = req.query;

    const TYPE = type?.trim()?.toLowerCase();

    if (!["student", "employee"].includes(TYPE)) {
      return res.status(400).json({
        success: false,
        message: `invlid Type`,
      });
    }

    const ID = TYPE === "employee" ? id?.trim()?.toLowerCase() : Number(id);

    if (TYPE === "employee" && isNaN(ID)) {
      return res.status(400).json({
        success: false,
        message: `invalid id`,
      });
    }

    const USER =
      TYPE === "employee"
        ? await User.findOne({ emp_id: ID })
        : await Student.findOne({ rollNo: ID });
    // console.log(USER);

    const TODAY_START_DATE = new Date();
    TODAY_START_DATE.setHours(0, 0, 0, 0);

    const TODAY_END_DATE = new Date();
    TODAY_END_DATE.setHours(23, 59, 59, 999);

    const search_filter = {};

    if (TYPE === "employee") {
      search_filter.batches = "employee";
    } else {
      search_filter.batches = USER.batch?.toLowerCase();
    }

    search_filter.validityFrom = { $lte: TODAY_START_DATE };
    search_filter.validTill = { $gte: TODAY_END_DATE };

    const PDFS = await PDFs.find(search_filter);

    return res.status(200).json({
      success: true,
      message: "PDF's Found",
      data: PDFS,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Getting PDFs ",
      error: error.message,
    });
  }
};

const getAllPDFs = async (req, res) => {
  try {
    const { page, limit, batch, batches, type, startDate, endDate } = req.query;
    const PAGE = Number(page);
    const LIMIT = Number(limit);

    if (isNaN(PAGE) || isNaN(LIMIT)) {
      return res.status(400).json({
        success: false,
        message: `invalid Page/limit`,
      });
    }
    const TYPE = type?.toUpperCase()?.trim();

    if (
      !TYPE ||
      !["NOTES", "EXAM_PAPER", "SCHEDULE", "NOTICE", "OTHER"].includes(TYPE)
    ) {
      return res.status(400).json({
        success: false,
        message: `invalid pdf type`,
      });
    }

    let BATCH_ARRAY = [];
    if (batches) {
      try {
        BATCH_ARRAY = JSON.parse(batches);
      } catch (error) {
        return res.status(400).json({
          success: false,
          message: `invalid batches format`,
        });
      }

      if (!Array.isArray(BATCH_ARRAY)) {
        return res.status(400).json({
          success: false,
          message: `batches must be an array`,
        });
      }
    }

    const filter = {};

    if (BATCH_ARRAY.length > 0) {
      filter.batches = {
        $in: BATCH_ARRAY.map((b) => b?.trim()?.toLowerCase()),
      };
    } else if (batch && batch !== "all") {
      filter.batches = batch?.trim()?.toLowerCase();
    }

    filter.pdf_type = TYPE;

    if (startDate || endDate) {
      const START_DATE = startDate
        ? new Date(`${startDate}T00:00:00.000Z`)
        : null;
      const END_DATE = endDate ? new Date(`${endDate}T23:59:59.999Z`) : null;

      if (
        (startDate && isNaN(START_DATE?.getTime())) ||
        (endDate && isNaN(END_DATE?.getTime()))
      ) {
        return res.status(400).json({
          success: false,
          message: `invalid date range`,
        });
      }

      // overlap check: pdf validity window intersects requested range
      if (END_DATE) {
        filter.validityFrom = { $lte: END_DATE };
      }
      if (START_DATE) {
        filter.validTill = { $gte: START_DATE };
      }
    }

    const pdfs = await PDFs.find(filter)
      .skip(Math.abs((PAGE - 1) * LIMIT))
      .limit(LIMIT)
      .sort({ pdfCode: -1 });

    const totalPdfs = await PDFs.countDocuments(filter);

    return res.status(200).json({
      success: true,
      message: "PDFs Found",
      data: {
        pdfs,
        pagination: {
          total: totalPdfs,
          limit: LIMIT,
          page: page,
          totalpages: Math.ceil(totalPdfs / PAGE) + 1,
        },
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Getting All PDFs ",
      error: error.message,
    });
  }
};

const addNewValuesToPDF = async (req, res) => {
  try {
    const updated = await PDFs.updateMany(
      {},
      {
        $set: {
          pdf_type: "SCHEDULE",
        },
      },
    );

    return res.status(200).json({
      success: true,
      message: "new values updated successfully",
      data: updated,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! updating new values to the pdf ",
      error: error.message,
    });
  }
};

module.exports = {
  uploadPDFToBucket,
  removeFileFromBucket,
  updatePDFVisibilityAndDate,
  fetchMyPDFs,
  getAllPDFs,
  addNewValuesToPDF,
};
