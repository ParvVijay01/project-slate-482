const {
  sendMulticastNotifications,
} = require("../helper/send_push_notifications/sendNotifications");
const PushNotificationsDevices = require("../models/PushNotificationsDevices");
const PushNotificationHistory = require("../models/PushNotificationHistory");

/**
 * Create a new push notification device
 * @route POST /api/push-devices
 */
exports.createPushDevice = async (req, res) => {
  try {
    const {
      rollNo,
      sessionYear,
      course,
      batch,
      role,
      notificationToken,
      deviceType,
    } = req.body;

    if (!rollNo || !notificationToken || !deviceType) {
      return res.status(400).json({
        success: false,
        message: "rollNo, notificationToken, and deviceType are required",
      });
    }

    const device = await PushNotificationsDevices.findOneAndUpdate(
      { rollNo, deviceType }, // unique identifier
      {
        $set: {
          sessionYear,
          course,
          batch,
          role,
          notificationToken,
        },
      },
      {
        new: true,
        upsert: true, // create if not exists
        setDefaultsOnInsert: true,
      },
    );

    return res.status(200).json({
      success: true,
      message: "Device registered/updated successfully",
      data: device,
    });
  } catch (error) {
    console.error("Error creating push device:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to register device",
      error: error.message,
    });
  }
};

/**
 * Get all push notification devices with filtering and pagination
 * @route GET /api/push-devices
 */
exports.getAllPushDevices = async (req, res) => {
  try {
    const {
      rollNo,
      sessionYear,
      course,
      batch,
      role,
      deviceType,
      page = 1,
      limit = 50,
    } = req.query;

    // Build filter object
    const filter = {};
    if (rollNo) filter.rollNo = rollNo;
    if (sessionYear) filter.sessionYear = sessionYear.toLowerCase();
    if (course) filter.course = course.toLowerCase();
    if (batch) filter.batch = batch.toLowerCase();
    if (role) filter.role = role;
    if (deviceType) filter.deviceType = deviceType;

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get devices with pagination
    const [devices, totalCount] = await Promise.all([
      PushNotificationsDevices.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      PushNotificationsDevices.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: devices,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalCount / parseInt(limit)),
        totalDevices: totalCount,
        devicesPerPage: parseInt(limit),
      },
    });
  } catch (error) {
    console.error("Error fetching push devices:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch devices",
      error: error.message,
    });
  }
};

/**
 * Get a single push notification device by ID
 * @route GET /api/push-devices/:id
 */
exports.getPushDeviceById = async (req, res) => {
  try {
    const { id } = req.params;

    const device = await PushNotificationsDevices.findById(id);

    if (!device) {
      return res.status(404).json({
        success: false,
        message: "Device not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: device,
    });
  } catch (error) {
    console.error("Error fetching push device:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch device",
      error: error.message,
    });
  }
};

/**
 * Get devices by rollNo
 * @route GET /api/push-devices/user/:rollNo
 */
exports.getPushDevicesByRollNo = async (req, res) => {
  try {
    const { rollNo } = req.params;

    const device = await PushNotificationsDevices.findOne({ rollNo });

    return res.status(200).json({
      success: true,
      data: device,
    });
  } catch (error) {
    console.error("Error fetching devices by rollNo:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch devices",
      error: error.message,
    });
  }
};

/**
 * Delete a push notification device by ID
 * @route DELETE /api/push-devices/:id
 */
exports.deletePushDevice = async (req, res) => {
  try {
    const { id } = req.params;

    const device = await PushNotificationsDevices.findByIdAndDelete(id);

    if (!device) {
      return res.status(404).json({
        success: false,
        message: "Device not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Device deleted successfully",
      data: device,
    });
  } catch (error) {
    console.error("Error deleting push device:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete device",
      error: error.message,
    });
  }
};

/**
 * Delete device by notification token
 * @route DELETE /api/push-devices/token/:token
 */
exports.deletePushDeviceByToken = async (req, res) => {
  try {
    const { token } = req.params;

    const device = await PushNotificationsDevices.findOneAndDelete({
      notificationToken: token,
    });

    if (!device) {
      return res.status(404).json({
        success: false,
        message: "Device not found with this token",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Device deleted successfully",
      data: device,
    });
  } catch (error) {
    console.error("Error deleting push device by token:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete device",
      error: error.message,
    });
  }
};

/**
 * Delete all devices for a specific rollNo
 * @route DELETE /api/push-devices/user/:rollNo
 */
exports.deletePushDevicesByRollNo = async (req, res) => {
  try {
    const { rollNo } = req.params;

    const result = await PushNotificationsDevices.deleteMany({ rollNo });

    return res.status(200).json({
      success: true,
      message: `Deleted ${result.deletedCount} device(s) successfully`,
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    console.error("Error deleting devices by rollNo:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete devices",
      error: error.message,
    });
  }
};

exports.sendMulticastNotificationsTest = async (req, res) => {
  try {
    const DEVICE = await PushNotificationsDevices.findOne({
      rollNo: req.body.rollNo,
    });

    if (!DEVICE) {
      return res.status(400).json({
        success: false,
        message: `No Device found`,
      });
    }

    const tokens = [DEVICE.notificationToken];
    const response = await sendMulticastNotifications(
      tokens,
      "test title",
      "test body",
    );

    return res.status(200).json({
      success: true,
      message: "",
      data: response,
    });
  } catch (error) {
    console.error("Error sending multicast notifications:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to send notifications",
      error: error.message,
    });
  }
};

/**
 * Get push notification history by date range with pagination
 * @route GET /api/push-devices/history
 * @query {string} startDate - Start date in ISO format (YYYY-MM-DD or ISO DateTime)
 * @query {string} endDate - End date in ISO format (YYYY-MM-DD or ISO DateTime)
 * @query {number} page - Page number (default: 1)
 * @query {number} limit - Items per page (default: 10)
 * @query {string} status - Filter by status: SUCCESS or FAILED (optional)
 */
exports.getPushNotificationHistory = async (req, res) => {
  try {
    const { startDate, endDate, page = 1, limit = 10 } = req.query;
    const { remark } = req.body;

    // console.log(remark);

    // Validate required parameters
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "startDate and endDate are required query parameters",
      });
    }

    // Build filter object
    const filter = {};

    // Parse and validate dates
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid date format. Please use ISO format (YYYY-MM-DD or ISO DateTime)",
      });
    }

    // Set end date to end of day if only date is provided
    if (!endDate.includes("T")) {
      end.setHours(23, 59, 59, 999);
    }

    // Add date range filter
    filter.createdAt = {
      $gte: start,
      $lte: end,
    };

    // Add status filter if provided
    if (remark) {
      if (
        ![
          "partially success",
          "partially failed",
          "fully success",
          "fully failed",
          "all",
        ].includes(remark)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid remark",
        });
      }
      if (remark !== "all") filter.remark = remark;
    }

    // console.log(filter);

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get notification history with pagination
    const [history, totalCount] = await Promise.all([
      PushNotificationHistory.find(filter)
        .sort({ dateTimeIST: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      PushNotificationHistory.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: history,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalCount / parseInt(limit)),
        totalRecords: totalCount,
        recordsPerPage: parseInt(limit),
      },
      filter: {
        startDate: start.toISOString(),
        endDate: end.toISOString(),
        status: remark,
      },
    });
  } catch (error) {
    console.error("Error fetching push notification history:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch notification history",
      error: error.message,
    });
  }
};

exports.sendMulticastNotificationsBySessionYearBatchAndCourse = async (
  req,
  res,
) => {
  try {
    const { sessionYear, batch, course, title, body } = req.body;

    if (!sessionYear || !batch || !course) {
      return res.status(400).json({
        success: false,
        message: "sessionYear, batch, and course are required",
      });
    }

    if (!title || !body) {
      return res.status(400).json({
        success: false,
        message: "title and body are required",
      });
    }

    const DEVICES = await PushNotificationsDevices.find({
      sessionYear,
      batch,
      course,
    });

    if (!DEVICES || (Array.isArray(DEVICES) && DEVICES.length === 0)) {
      return res.status(400).json({
        success: false,
        message: `No Devices found`,
      });
    }

    // console.log(DEVICES);

    const tokens = DEVICES.map((device) => device.notificationToken);

    // console.log(tokens);

    const response = await sendMulticastNotifications(tokens, title, body);

    return res.status(200).json({
      success: true,
      message: "Notifications send successfully",
      data: response,
    });
  } catch (error) {
    console.error("Error sending multicast notifications:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to send notifications",
      error: error.message,
    });
  }
};
