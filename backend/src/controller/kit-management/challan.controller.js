const { default: mongoose } = require("mongoose");
const Kit = require("../../models/Kit");
const SubKits = require("../../models/SubKits");
const { createError } = require("../../helper/error");
const Challan = require("../../models/Challan");
const ExcelJS = require("exceljs");

exports.createChallanForKit = async (req, res) => {
  const session = await mongoose.startSession();
  try {
    session.startTransaction();
    const {
      id,
      quantity,
      date,
      challanNumber,
      publishingPress,
      image,
      onlyParent,
      sub_id,
    } = req.body;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      throw createError("Invalid Kit ID", 400);
    }

    const QTY = Number(quantity);
    const DATE = new Date(date);

    if (isNaN(QTY) || QTY <= 0 || isNaN(DATE.getTime())) {
      throw createError("Invalid Date/QTY", 400);
    }

    const isKit = await Kit.findById(id).session(session);

    if (!isKit) {
      throw createError("Kit Not Found", 404);
    }

    // check kit exists or not
    const CHALLAN = {
      kit: new mongoose.Types.ObjectId(id),
      subkit: null,
      dateTimeIST: DATE.toLocaleString(),
      date: DATE,
      quantity: QTY,
      challanNumber,
      publishingPress,
      image,
    };
    if (onlyParent === true) {
      await Kit.findByIdAndUpdate(
        id,
        {
          $inc: {
            totalQty: QTY,
          },
        },
        { session },
      );
    } else {
      if (!sub_id || !mongoose.Types.ObjectId.isValid(sub_id)) {
        throw createError(`Invalid Sub-Kit ID`, 400);
      }

      const isSubKit = await SubKits.findOne({
        _id: new mongoose.Types.ObjectId(sub_id),
        parentKit: new mongoose.Types.ObjectId(id),
      }).session(session);
      if (!isSubKit) {
        throw createError("SubKit Not Found", 404);
      }
      CHALLAN.subkit = isSubKit._id;

      await SubKits.findByIdAndUpdate(
        isSubKit._id,
        {
          $inc: {
            totalQty: QTY,
          },
        },
        { session },
      );
    }

    const [challan] = await Challan.create([CHALLAN], { session });
    await session.commitTransaction();
    return res.status(200).json({
      success: true,
      message: "Challan Added And Kit Qty Updated",
      data: challan,
    });
  } catch (error) {
    await session.abortTransaction();

    res.status(400).json({
      success: false,
      message: error.message ?? "Server Error",
      error: error,
    });
  } finally {
    await session.endSession();
  }
};

exports.getChallanData = async (req, res) => {
  try {
    const {
      id,
      subid,
      onlyKit,
      startDate,
      endDate,
      page = 1,
      limit = 25,
    } = req.body;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Kit ID`,
      });
    }
    const START_DATE = new Date(startDate);
    START_DATE.setHours(0, 0, 0, 0);
    const END_DATE = new Date(endDate);
    END_DATE.setHours(23, 59, 59, 999);

    const PAGE = Number(page);
    const LIMIT = Number(limit);

    if (isNaN(START_DATE.getTime()) || isNaN(END_DATE.getTime())) {
      return res.status(400).json({
        success: false,
        message: `Invalid Date Ranges`,
      });
    }

    if (isNaN(PAGE) || isNaN(LIMIT) || PAGE < 1 || LIMIT < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid Page Number or Limit",
      });
    }

    let filter = {
      kit: new mongoose.Types.ObjectId(id),
      date: {
        $gte: START_DATE,
        $lte: END_DATE,
      },
    };
    if (onlyKit === false) {
      if (!subid || !mongoose.Types.ObjectId.isValid(subid)) {
        return res.status(400).json({
          success: false,
          message: "Invalid Sub Kit ID",
        });
      }
      filter.subkit = new mongoose.Types.ObjectId(subid);
    }

    const [challans, challans_count] = await Promise.all([
      Challan.find(filter)
        .skip(LIMIT * (PAGE - 1))
        .limit(LIMIT)
        .populate("kit subkit")
        .lean(),

      Challan.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Challans Fetched Successfully",
      data: {
        challans,
        page: PAGE,
        limit: LIMIT,
        totalChallans: challans_count,
        totalPages: Math.ceil(challans_count / LIMIT),
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: error.message ?? "server error ",
      error: error,
    });
  }
};

exports.downloadChallanExcel = async (req, res) => {
  try {
    const { id, subid, onlyKit, startDate, endDate } = req.body;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Kit ID`,
      });
    }

    const START_DATE = new Date(startDate);
    START_DATE.setHours(0, 0, 0, 0);
    const END_DATE = new Date(endDate);
    END_DATE.setHours(23, 59, 59, 999);

    if (isNaN(START_DATE.getTime()) || isNaN(END_DATE.getTime())) {
      return res.status(400).json({
        success: false,
        message: `Invalid Date Ranges`,
      });
    }

    let filter = {
      kit: new mongoose.Types.ObjectId(id),
      date: {
        $gte: START_DATE,
        $lte: END_DATE,
      },
    };

    if (onlyKit === false) {
      if (!subid || !mongoose.Types.ObjectId.isValid(subid)) {
        return res.status(400).json({
          success: false,
          message: "Invalid Sub Kit ID",
        });
      }
      filter.subkit = new mongoose.Types.ObjectId(subid);
    }

    const challans = await Challan.find(filter).populate("kit subkit").lean();

    // ── Build Excel workbook ──────────────────────────────────────────
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "CareerWill";
    workbook.created = new Date();

    const sheet = workbook.addWorksheet("Challans");

    sheet.columns = [
      { header: "S.No",             key: "sno",             width: 8  },
      { header: "Challan Number",   key: "challanNumber",   width: 20 },
      { header: "Kit Name",         key: "kitName",         width: 25 },
      { header: "Sub-Kit Name",     key: "subKitName",      width: 25 },
      { header: "Publishing Press", key: "publishingPress", width: 25 },
      { header: "Quantity",         key: "quantity",        width: 12 },
      { header: "Date (IST)",       key: "dateTimeIST",     width: 22 },
      { header: "Date",             key: "date",            width: 15 },
    ];

    // Style header row
    const headerRow = sheet.getRow(1);
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF2563EB" }, // blue-600
      };
      cell.alignment = { vertical: "middle", horizontal: "center" };
      cell.border = {
        top:    { style: "thin" },
        left:   { style: "thin" },
        bottom: { style: "thin" },
        right:  { style: "thin" },
      };
    });
    headerRow.height = 20;

    // Data rows
    challans.forEach((challan, index) => {
      const row = sheet.addRow({
        sno:             index + 1,
        challanNumber:   challan.challanNumber ?? "-",
        kitName:         challan.kit?.name ?? "-",
        subKitName:      challan.subkit?.name ?? "-",
        publishingPress: challan.publishingPress ?? "-",
        quantity:        challan.quantity,
        dateTimeIST:     challan.dateTimeIST ?? "-",
        date:            challan.date
          ? new Date(challan.date).toLocaleDateString("en-IN")
          : "-",
      });

      // Alternate row shading
      const bgColor = index % 2 === 0 ? "FFFFFFFF" : "FFF0F4FF";
      row.eachCell((cell) => {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: bgColor },
        };
        cell.alignment = { vertical: "middle", horizontal: "center" };
        cell.border = {
          top:    { style: "thin", color: { argb: "FFD1D5DB" } },
          left:   { style: "thin", color: { argb: "FFD1D5DB" } },
          bottom: { style: "thin", color: { argb: "FFD1D5DB" } },
          right:  { style: "thin", color: { argb: "FFD1D5DB" } },
        };
      });
      row.height = 18;
    });

    // ── Stream response ───────────────────────────────────────────────
    const fileName = `Challans_${START_DATE.toISOString().slice(0, 10)}_to_${END_DATE.toISOString().slice(0, 10)}.xlsx`;

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${fileName}"`,
    );

    await workbook.xlsx.write(res);
    return res.end();
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: error.message ?? "Server Error",
      error: error,
    });
  }
};
