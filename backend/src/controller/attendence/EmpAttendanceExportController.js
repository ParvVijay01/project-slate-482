const ExcelJS = require("exceljs");
const EmployeeAttendance = require("../../models/EmployeeAttendance");
const User = require("../../models/User");

exports.exportEmpAttendanceExcel = async (req, res) => {
  try {
    const { startDate, endDate, status } = req.query;

    if (!status || !status?.toUpperCase()?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Invalid Status",
      });
    }
    const STATUS = status?.toUpperCase()?.trim();

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "startDate and endDate are required",
      });
    }

    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);

    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format",
      });
    }

    const records = await EmployeeAttendance.find({
      date: { $gte: start, $lte: end },
      presentStatus: STATUS,
    }).sort({ date: 1, emp_id: 1 });

    // Fetch all unique emp_ids and build a map with reporting manager info
    const empIds = [...new Set(records.map((r) => r.emp_id))];

    const users = await User.find({ emp_id: { $in: empIds } })
      .select("emp_id emp_name username designation reportingManager")
      .populate("reportingManager", "emp_id username designation");

    const userMap = {};
    users.forEach((u) => {
      userMap[u.emp_id] = u;
    });

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Employee Attendance");

    worksheet.columns = [
      { header: "Emp ID", key: "emp_id", width: 14 },
      { header: "Emp Name", key: "emp_name", width: 25 },
      { header: "Date", key: "date", width: 14 },
      { header: "Status", key: "presentStatus", width: 10 },
      { header: "In Time", key: "inTime", width: 12 },
      { header: "Out Time", key: "outTime", width: 12 },
      { header: "Working Hours (min)", key: "workingHours", width: 20 },
      { header: "Late Coming (min)", key: "lateComming", width: 18 },
      { header: "Early Departure (min)", key: "earlyDeparture", width: 22 },
      { header: "Reporting Manager ID", key: "reportingManagerId", width: 22 },
      {
        header: "Reporting Manager Name",
        key: "reportingManagerName",
        width: 28,
      },
    ];

    records.forEach((record) => {
      const user = userMap[record.emp_id];
      const rm = user?.reportingManager;

      worksheet.addRow({
        emp_id: record.emp_id,
        emp_name: record.emp_name,
        date: record.date
          ? new Date(record.date).toLocaleDateString("en-IN")
          : "",
        presentStatus: record.presentStatus,
        inTime: record.inTime,
        outTime: record.outTime,
        workingHours: record.workingHours,
        lateComming: record.lateComming,
        earlyDeparture: record.earlyDeparture,
        reportingManagerId: rm?.emp_id || "N/A",
        reportingManagerName: rm?.username || "N/A",
      });
    });

    // Style header row
    worksheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF1F4E78" },
      };
    });

    worksheet.views = [{ state: "frozen", xSplit: 0, ySplit: 1 }];

    const safeStart = startDate.replace(/\//g, "-");
    const safeEnd = endDate.replace(/\//g, "-");
    const filename = `Employee_Attendance_${safeStart}_to_${safeEnd}.xlsx`;

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error("exportEmpAttendanceExcel error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};
