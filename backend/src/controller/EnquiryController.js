const Enquiry = require("../models/Enquiry");
const EnquiryOTP = require("../models/EnquiryOTP");
const ExcelJS = require("exceljs");

exports.generateOTP = () => Math.floor(100000 + Math.random() * 900000);

exports.sendOTP = async (req, res) => {
  try {
    const { mobileNumber } = req.body;
    if (!mobileNumber) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    if (String(mobileNumber.length) > 10) {
      return res.status(400).json({ message: "Please eneter a valid number" });
    }
    const enquiryExists = await Enquiry.findOne({
      mobileNumber: mobileNumber,
    });

    if (enquiryExists) {
      enquiryExists.enquiryPriority = enquiryExists?.enquiryPriority
        ? enquiryExists.enquiryPriority + 1
        : 5;
      await enquiryExists.save();
      return res.status(400).json({
        success: false,
        message: `Enquiry Already Found With This Mobile Number`,
      });
    }

    // delete old otp if exists
    // const isExists =

    const OTP = this.generateOTP();
    const message = `Your OTP for verifying your mobile number to submit your query is ${OTP}. It is valid for 10 minutes only. Careerwill App`;

    const url = new URL("http://sms.primeclick.in/api/mt/SendSMS");

    url.searchParams.append("user", process.env.SMS_USERNAME);
    url.searchParams.append("password", process.env.SMS_PASSWORD);
    url.searchParams.append("senderid", "CWINFO");
    url.searchParams.append("channel", "Trans");
    url.searchParams.append("DCS", "0");
    url.searchParams.append("flashsms", "0");
    url.searchParams.append("number", mobileNumber);
    url.searchParams.append("text", message);
    url.searchParams.append("route", "15");
    url.searchParams.append("DLTTemplateId", "1107176277061450428");

    await EnquiryOTP.findOneAndDelete({
      mobileNumber: mobileNumber,
    });

    const enquiryOtp = await EnquiryOTP.create({
      mobileNumber: mobileNumber,
      code: OTP,
      isUSed: false,
    });

    // console.log(enquiryOtp);

    const response = await fetch(url.toString());
    const data = await response.json();

    // console.log(data);

    if (data.ErrorCode === "000") {
      return res.status(200).json({
        success: true,
        message: "OTP sent successfully",
        jobId: data.JobId,
        messageId: data.MessageData[0].MessageId,
      });
    } else {
      return res.status(500).json({
        success: false,
        error: data.ErrorMessage || "Failed to send SMS",
      });
    }
  } catch (error) {
    console.error("Error in Submitting query:", error);
    return res.status(500).json({ error: error.message });
  }
};

exports.verifyOTP = async (req, res) => {
  try {
    const {
      mobileNumber,
      code,
      name,
      query,
      state,
      howDidYouHearAboutUs,
      currentCoaching,
      targetClass,
    } = req.body;
    if (!mobileNumber || !code) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const otp = await EnquiryOTP.findOneAndDelete({
      mobileNumber: mobileNumber,
      code: code,
      isUsed: false,
    });
    if (!otp) {
      return res.status(401).json({ message: "Invalid OTP" });
    }

    const data = await Enquiry.create({
      mobileNumber: mobileNumber,
      query: query,
      name: name,
      targetClass: targetClass,
      state,
      howDidYouHearAboutUs,
      currentCoaching,
      status: "Active",
    });

    return res.status(201).json({ message: "Query submitted succesfully" });
  } catch (error) {
    console.error("Error in submitting query", error.message);
    return res.status(500).json({ message: "Error in submitting Query" });
  }
};

exports.updateEnquiry = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(404).json({ message: "No id found" });
    }
    const enquiry = await Enquiry.findById(id);
    if (!enquiry) {
      return res.status(404).json({ message: "No enquiry found" });
    }
    const { updatedStatus, remark } = req.body;
    if (!updatedStatus) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // if (updatedStatus === enquiry.status) {
    //   return res.status(401).json({ message: "New status cannot be same" });
    // }

    enquiry.status = updatedStatus;
    enquiry.remark = remark;
    await enquiry.save();

    return res.status(201).json({ message: "Enquiry status updated" }, enquiry);
  } catch (error) {
    console.error("Error in updating enquiry status: ", error.message);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.getAllEnquiries = async (req, res) => {
  try {
    // Get page and limit from query params, set defaults if not provided
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Get total count of enquiries
    const totalCount = await Enquiry.countDocuments();

    // Fetch paginated enquiries sorted by createdAt in descending order
    const enquiries = await Enquiry.find({ offlineCenterSpecific: false })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    return res.status(200).json({
      success: true,
      data: {
        enquiries,
        currentPage: page,
        totalPages: Math.ceil(totalCount / limit),
        totalEnquiries: totalCount,
        entriesPerPage: limit,
      },
    });
  } catch (error) {
    console.error("Error fetching enquiries:", error.message);
    return res.status(500).json({
      success: false,
      message: "Error fetching enquiries",
      error: error.message,
    });
  }
};

/**
 * GET /enquiry/get-enquiries-by-counselor?counselorName=NAME
 *                                        &page=1&limit=10
 *                                        &status=ACTIVE
 *                                        &startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
 *
 * Returns paginated enquiries for a given counselorName.
 * Optional filters: status, date range.
 */
exports.getEnquiriesByCounselorName = async (req, res) => {
  try {
    const { counselorName, startDate, endDate } = req.query;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100);

    if (!counselorName) {
      return res.status(400).json({
        success: false,
        message: "counselorName is required",
      });
    }

    const filter = {
      counselorName: counselorName.trim().toUpperCase(),
    };

    // Optional date range filter
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);

      if (isNaN(start) || isNaN(end)) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid date format" });
      }

      filter.createdAt = { $gte: start, $lte: end };
    }

    const skip = (page - 1) * limit;

    const [totalCount, enquiries] = await Promise.all([
      Enquiry.countDocuments(filter),
      Enquiry.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        counselorName: counselorName.trim().toUpperCase(),
        enquiries,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(totalCount / limit),
          totalCount,
          limit,
        },
      },
    });
  } catch (error) {
    console.error("Error in getEnquiriesByCounselorName:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching enquiries by counselor name",
      error: error.message,
    });
  }
};

/**
 * PUT /enquiry/update-enquiry-details/:id
 *
 * Updates: state, name, mobileNumber, query, targetClass
 * All fields are optional — only provided fields are updated.
 */
exports.updateEnquiryDetails = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Enquiry ID is required",
      });
    }

    const enquiry = await Enquiry.findById(id);
    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: "Enquiry not found",
      });
    }

    const { state, name, mobileNumber, query, targetClass } = req.body;

    // Validate targetClass if provided
    if (targetClass) {
      const validClasses = ["XI", "XII", "XII-PASS"];
      if (!validClasses.includes(targetClass.trim().toUpperCase())) {
        return res.status(400).json({
          success: false,
          message: `Invalid targetClass. Must be one of: ${validClasses.join(", ")}`,
        });
      }
    }

    // Check for duplicate mobileNumber if it's being changed
    if (mobileNumber && mobileNumber.trim() !== enquiry.mobileNumber) {
      const duplicate = await Enquiry.findOne({
        mobileNumber: mobileNumber.trim(),
        _id: { $ne: id },
      });
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "An enquiry with this mobile number already exists",
        });
      }
    }

    // Update only provided fields
    if (state !== undefined) enquiry.state = state.trim();
    if (name !== undefined) enquiry.name = name.trim();
    if (mobileNumber !== undefined) enquiry.mobileNumber = mobileNumber.trim();
    if (query !== undefined) enquiry.query = query.trim();
    if (targetClass !== undefined) enquiry.targetClass = targetClass.trim();

    await enquiry.save();

    return res.status(200).json({
      success: true,
      message: "Enquiry details updated successfully",
      data: enquiry,
    });
  } catch (error) {
    console.error("Error in updateEnquiryDetails:", error);
    return res.status(500).json({
      success: false,
      message: "Error updating enquiry details",
      error: error.message,
    });
  }
};

exports.submitEnquiryFormBDTeamAndFrontdesk = async (req, res) => {
  try {
    let {
      mobileNumber,
      name,
      query,
      state,
      city,
      howDidYouHearAboutUs,
      currentCoaching,
      targetClass,
      counselorName,
    } = req.body;

    // 🔹 Normalize inputs
    mobileNumber = mobileNumber?.trim();
    name = name?.trim();
    query = query?.trim();
    state = state?.trim();
    currentCoaching = currentCoaching?.trim();
    targetClass = targetClass?.trim();
    counselorName = counselorName?.trim();
    howDidYouHearAboutUs = howDidYouHearAboutUs?.trim();

    // 🔴 Basic validation
    if (
      !mobileNumber ||
      !name ||
      !query ||
      !state ||
      !city ||
      !currentCoaching ||
      !targetClass ||
      !counselorName
    ) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }

    // 🔴 Atomic duplicate handling
    const existing = await Enquiry.findOneAndUpdate(
      { mobileNumber },
      { $inc: { enquiryPriority: 1 } },
      { new: true },
    );

    if (existing) {
      return res.status(200).json({
        success: true,
        message: "Enquiry already exists with this phone number",
        data: existing,
      });
    }

    // 🔴 BD_TEAM validation
    // if (source === "BD_TEAM") {
    //   if (
    //     !outcome ||
    //     ![
    //       "WALK_IN TO THE CENTER",
    //       "NOT WALKING IN TO THE CENTER",
    //       "N/A",
    //     ].includes(outcome) ||
    //     !location ||
    //     ![
    //       "CORAL PARK",
    //       "LAND MARK",
    //       "JAWAHAR NAGAR",
    //       "VIBRANT TOWER",
    //       "ALLEN SATHYARTH 2",
    //       "N/A",
    //     ].includes(location)
    //   ) {
    //     return res.status(400).json({
    //       success: false,
    //       message: "Invalid BD Team details",
    //     });
    //   }
    // }

    // // 🔴 FRONT_DESK validation
    // if (source === "FRONT_DESK") {
    //   if (
    //     !through ||
    //     !["WALK-IN", "CALL", "FBSTW"].includes(through) ||
    //     !howDidYouHearAboutUs
    //   ) {
    //     return res.status(400).json({
    //       success: false,
    //       message: "Invalid Front Desk details",
    //     });
    //   }
    // }

    // 🔹 Create enquiry object
    const payload = {
      mobileNumber,
      name,
      query,
      state,
      currentCoaching,
      targetClass,
      counselorName,
      enquirySource: "FRONT_DESK",
      enquiryThrough: "WALK-IN",
      howDidYouHearAboutUs: howDidYouHearAboutUs,
      offlineCenterSpecific: true,
    };

    // if (source === "BD_TEAM") {
    //   payload.locationOfStudent = location;
    //   // payload.enquiryOutcome = outcome;
    // }

    // if (source === "FRONT_DESK") {
    // payload.enquiryThrough = "WALK-IN";
    // payload.howDidYouHearAboutUs = howDidYouHearAboutUs;
    // }

    // if (source !== "BD_TEAM" && source !== "FRONT_DESK") {
    //   payload.howDidYouHearAboutUs = howDidYouHearAboutUs;
    // }

    // 🔹 Save
    const data = await Enquiry.create(payload);

    return res.status(201).json({
      success: true,
      message: "Enquiry submitted successfully",
      data,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Error while creating enquiry",
      error: error.message,
    });
  }
};

// ─── BD TEAM ANALYTICS ────────────────────────────────────────────────────────

/**
 * GET /enquiry/bd-team/summary?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
 *
 * Returns:
 *  - totalLeads  : total BD_TEAM leads in the date range
 *  - teamSummary : per-counselor count, percentage share, and
 *                  enquiryOutcome breakdown
 */
exports.getBDTeamSummary = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "startDate and endDate are required",
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    if (isNaN(start) || isNaN(end)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid date format" });
    }

    const OUTCOMES = [
      "WALK_IN TO THE CENTER",
      "NOT WALKING IN TO THE CENTER",
      "N/A",
    ];

    const pipeline = [
      {
        $match: {
          enquirySource: "BD_TEAM",
          createdAt: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: "$counselorName",
          totalLeads: { $sum: 1 },
          walkIn: {
            $sum: {
              $cond: [
                { $eq: ["$enquiryOutcome", "WALK_IN TO THE CENTER"] },
                1,
                0,
              ],
            },
          },
          notWalkingIn: {
            $sum: {
              $cond: [
                { $eq: ["$enquiryOutcome", "NOT WALKING IN TO THE CENTER"] },
                1,
                0,
              ],
            },
          },
          na: {
            $sum: {
              $cond: [{ $eq: ["$enquiryOutcome", "N/A"] }, 1, 0],
            },
          },
        },
      },
      { $sort: { totalLeads: -1 } },
    ];

    const rows = await Enquiry.aggregate(pipeline);

    const totalLeads = rows.reduce((sum, r) => sum + r.totalLeads, 0);

    const teamSummary = rows.map((r) => ({
      counselorName: r._id,
      totalLeads: r.totalLeads,
      percentageShare:
        totalLeads > 0
          ? parseFloat(((r.totalLeads / totalLeads) * 100).toFixed(2))
          : 0,
      enquiryOutcomeBreakdown: {
        "WALK_IN TO THE CENTER": r.walkIn,
        "NOT WALKING IN TO THE CENTER": r.notWalkingIn,
        "N/A": r.na,
      },
    }));

    return res.status(200).json({
      success: true,
      data: {
        totalLeads,
        dateRange: { startDate, endDate },
        teamSummary,
      },
    });
  } catch (error) {
    console.error("Error in getBDTeamSummary:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

/**
 * GET /enquiry/bd-team/count?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&counselorName=all
 *
 * If counselorName === "all"  → returns count per team member
 * Otherwise                  → returns count for that specific member
 */
exports.getBDTeamCount = async (req, res) => {
  try {
    const { startDate, endDate, counselorName } = req.query;

    if (!startDate || !endDate || !counselorName) {
      return res.status(400).json({
        success: false,
        message: "startDate, endDate, and counselorName are required",
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    if (isNaN(start) || isNaN(end)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid date format" });
    }

    const baseMatch = {
      enquirySource: "BD_TEAM",
      createdAt: { $gte: start, $lte: end },
    };

    if (counselorName.trim().toLowerCase() === "all") {
      const pipeline = [
        { $match: baseMatch },
        {
          $group: {
            _id: "$counselorName",
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
      ];

      const rows = await Enquiry.aggregate(pipeline);
      const totalLeads = rows.reduce((sum, r) => sum + r.count, 0);

      return res.status(200).json({
        success: true,
        data: {
          dateRange: { startDate, endDate },
          totalLeads,
          members: rows.map((r) => ({
            counselorName: r._id,
            count: r.count,
          })),
        },
      });
    }

    // Specific counselor
    const count = await Enquiry.countDocuments({
      ...baseMatch,
      counselorName: counselorName.trim().toUpperCase(),
    });

    return res.status(200).json({
      success: true,
      data: {
        dateRange: { startDate, endDate },
        counselorName: counselorName.trim().toUpperCase(),
        count,
      },
    });
  } catch (error) {
    console.error("Error in getBDTeamCount:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

/**
 * GET /enquiry/bd-team/leads?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
 *                           &counselorName=NAME&enquiryOutcome=OUTCOME
 *                           &page=1&limit=10
 *
 * Paginated list of enquiries for a specific BD team member.
 * enquiryOutcome is optional — omit to fetch all outcomes.
 */
exports.getBDTeamLeads = async (req, res) => {
  try {
    const { startDate, endDate, counselorName } = req.query;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100);

    if (!startDate || !endDate || !counselorName) {
      return res.status(400).json({
        success: false,
        message: "startDate, endDate, and counselorName are required",
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    if (isNaN(start) || isNaN(end)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid date format" });
    }

    const VALID_OUTCOMES = [
      "WALK_IN TO THE CENTER",
      "NOT WALKING IN TO THE CENTER",
      "N/A",
    ];

    const filter = {
      enquirySource: "BD_TEAM",
      counselorName: counselorName.trim().toUpperCase(),
      createdAt: { $gte: start, $lte: end },
    };

    // if (enquiryOutcome) {
    //   const outcome = enquiryOutcome.trim().toUpperCase();
    //   if (!VALID_OUTCOMES.includes(outcome)) {
    //     return res.status(400).json({
    //       success: false,
    //       message: `Invalid enquiryOutcome. Must be one of: ${VALID_OUTCOMES.join(", ")}`,
    //     });
    //   }
    //   filter.enquiryOutcome = outcome;
    // }

    const skip = (page - 1) * limit;
    const [totalCount, leads] = await Promise.all([
      Enquiry.countDocuments(filter),
      Enquiry.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        dateRange: { startDate, endDate },
        counselorName: counselorName.trim().toUpperCase(),
        // enquiryOutcome: enquiryOutcome
        //   ? enquiryOutcome.trim().toUpperCase()
        //   : "ALL",
        leads,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(totalCount / limit),
          totalCount,
          limit,
        },
      },
    });
  } catch (error) {
    console.error("Error in getBDTeamLeads:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

exports.addNewFields = async (req, res) => {
  try {
    const response = await Enquiry.updateMany(
      {},
      {
        $set: {
          offlineCenterSpecific: false,
        },
      },
    );

    return res.status(200).json({
      success: true,
      message: "new values updated successfully",
      data: { response },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Updating new values ",
      error: error.message,
    });
  }
};

exports.fetchFrontDeskWalkInQuery = async (req, res) => {
  try {
    const {
      targetClass,
      status,
      startDate,
      endDate,
      pageNo,
      limit,
      counselorName,
    } = req.body;
    // const ENQ_SOURCE = enquirySource?.trim()?.toUpperCase();
    const TARGET_CLASS = targetClass?.trim()?.toUpperCase();
    const STATUS = status?.trim()?.toUpperCase();
    const COUNSELOR_NAME = counselorName?.trim()?.toUpperCase();
    const START_DATE = new Date(startDate);
    const END_DATE = new Date(endDate);
    const PAGE_NO = Number(pageNo) || 1;
    const LIMIT = Number(limit) || 25;
    let filter_criteria = {};

    // console.log(req.);

    if (
      !TARGET_CLASS ||
      !["XI", "XII", "XI+XII", "XII-PASS", "ALL"].includes(TARGET_CLASS)
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid Target Class value`,
      });
    }
    if (
      !STATUS ||
      ![
        "ACTIVE",
        "RESOLVED",
        "LOST",
        "FOLLOW UP REQUIRED",
        "INTERESTED",
        "NOT INTERESTED",
        "SWITCH OFF",
        "RINGING/BUSY",
        "ADMISSION DONE",
        "THINK AND DECIDE",
        "ALL",
      ].includes(STATUS)
    ) {
      return res.status(400).json({
        success: false,
        message: `invalid enquiry source value`,
      });
    }

    if (TARGET_CLASS !== "ALL") {
      filter_criteria.targetClass = TARGET_CLASS;
    }

    if (STATUS !== "ALL") {
      filter_criteria.status = STATUS;
    }

    if (COUNSELOR_NAME !== "ALL") {
      filter_criteria.counselorName = COUNSELOR_NAME;
    }

    if (isNaN(START_DATE.getTime() || END_DATE.getTime())) {
      return res.status(400).json({
        success: false,
        message: `Invalid Start/End Date`,
      });
    }

    START_DATE.setHours(0, 0, 0, 0);
    END_DATE.setHours(23, 59, 59, 999);
    filter_criteria = {
      ...filter_criteria,
      createdAt: { $gte: START_DATE, $lte: END_DATE },
    };

    const [TOTAL_ENQUIRYS, ENQUIRYS] = await Promise.all([
      Enquiry.countDocuments(filter_criteria),
      Enquiry.find(filter_criteria)
        .skip((PAGE_NO - 1) * LIMIT)
        .limit(LIMIT)
        .sort({ createdAt: -1 }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Enquiries Found",
      data: {
        enquiry: ENQUIRYS,
        page: PAGE_NO,
        total: TOTAL_ENQUIRYS,
        limit: LIMIT,
        totalPages: Math.floor(TOTAL_ENQUIRYS / LIMIT) || 1,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While!  Fetching Querys",
      error: error.message,
    });
  }
};

/**
 * 📦 Export Offline Center Specific Enquiries to Excel
 *
 * @route GET /api/enquiry/export-offline-center-enquiries
 * @query startDate - Start date (YYYY-MM-DD format)
 * @query endDate - End date (YYYY-MM-DD format)
 * @returns Excel file download of enquiries with offlineCenterSpecific = true
 */
exports.exportOfflineCenterEnquiries = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "Both startDate and endDate are required",
      });
    }

    const START = new Date(startDate);
    const END = new Date(endDate);
    START.setHours(0, 0, 0, 0);
    END.setHours(23, 59, 59, 999);

    if (isNaN(START.getTime()) || isNaN(END.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format. Use YYYY-MM-DD",
      });
    }

    if (START > END) {
      return res.status(400).json({
        success: false,
        message: "startDate cannot be after endDate",
      });
    }

    const enquiries = await Enquiry.find({
      offlineCenterSpecific: true,
      createdAt: { $gte: START, $lte: END },
    })
      .sort({ createdAt: -1 })
      .select(
        "counselorName state city currentCoaching howDidYouHearAboutUs name mobileNumber query targetClass status remark",
      )
      .lean();

    if (!enquiries.length) {
      return res.status(404).json({
        success: false,
        message: "No enquiries found in the specified date range",
      });
    }

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Offline Center Enquiries");

    worksheet.columns = [
      { header: "Counselor Name", key: "counselorName", width: 20 },
      { header: "State", key: "state", width: 18 },
      { header: "City", key: "city", width: 18 },
      { header: "Current Coaching", key: "currentCoaching", width: 20 },
      {
        header: "How Did You Hear About Us",
        key: "howDidYouHearAboutUs",
        width: 24,
      },
      { header: "Name", key: "name", width: 22 },
      { header: "Mobile Number", key: "mobileNumber", width: 16 },
      { header: "Query", key: "query", width: 35 },
      { header: "Target Class", key: "targetClass", width: 14 },
      { header: "Status", key: "status", width: 20 },
      { header: "Remark", key: "remark", width: 30 },
    ];

    enquiries.forEach((enquiry) => {
      worksheet.addRow({
        name: enquiry.name,
        mobileNumber: enquiry.mobileNumber,
        city: enquiry.city,
        state: enquiry.state,
        targetClass: enquiry.targetClass,
        currentCoaching: enquiry.currentCoaching,
        howDidYouHearAboutUs: enquiry.howDidYouHearAboutUs,
        query: enquiry.query,
        status: enquiry.status,
        remark: enquiry.remark,
        counselorName: enquiry.counselorName,
      });
    });

    worksheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    worksheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF4472C4" },
    };
    worksheet.views = [{ state: "frozen", ySplit: 1 }];

    const safeStartDate = START.toISOString().split("T")[0];
    const safeEndDate = END.toISOString().split("T")[0];
    const filename = `Offline_Center_Enquiries_${safeStartDate}_to_${safeEndDate}.xlsx`;

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error("Error in exportOfflineCenterEnquiries:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to export enquiries",
      error: error.message,
    });
  }
};

/**
 * PUT /enquiry/update-enquiry-query/:id
 * Updates only the `query` field of an enquiry.
 */
exports.updateEnquiryQuery = async (req, res) => {
  try {
    const { id } = req.params;
    const { query } = req.body;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Enquiry ID is required",
      });
    }

    if (!query || !query.trim()) {
      return res.status(400).json({
        success: false,
        message: "query is required",
      });
    }

    const enquiry = await Enquiry.findById(id);
    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: "Enquiry not found",
      });
    }

    enquiry.query = query.trim();
    enquiry.enquiryPriority = enquiry.enquiryPriority + 1;
    await enquiry.save();

    return res.status(200).json({
      success: true,
      message: "Enquiry query updated successfully",
      data: enquiry,
    });
  } catch (error) {
    console.error("Error in updateEnquiryQuery:", error);
    return res.status(500).json({
      success: false,
      message: "Error updating enquiry query",
      error: error.message,
    });
  }
};

/**
 * PUT /enquiry/update-status-remark/:id
 * Updates only the `status` and `remark` fields of an enquiry.
 */
exports.updateEnquiryStatusAndRemark = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, remark } = req.body;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Enquiry ID is required",
      });
    }

    if (!status || !status.trim()) {
      return res.status(400).json({
        success: false,
        message: "status is required",
      });
    }

    const validStatuses = [
      "ACTIVE",
      "RESOLVED",
      "LOST",
      "FOLLOW UP REQUIRED",
      "INTERESTED",
      "NOT INTERESTED",
      "SWITCH OFF",
      "RINGING/BUSY",
      "ADMISSION DONE",
      "THINK AND DECIDE",
    ];
    const STATUS = status.trim().toUpperCase();

    if (!validStatuses.includes(STATUS)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(", ")}`,
      });
    }

    const enquiry = await Enquiry.findById(id);
    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: "Enquiry not found",
      });
    }

    enquiry.status = STATUS;
    if (remark !== undefined) enquiry.remark = remark.trim();
    await enquiry.save();

    return res.status(200).json({
      success: true,
      message: "Enquiry status and remark updated successfully",
      data: enquiry,
    });
  } catch (error) {
    console.error("Error in updateEnquiryStatusAndRemark:", error);
    return res.status(500).json({
      success: false,
      message: "Error updating enquiry status and remark",
      error: error.message,
    });
  }
};
