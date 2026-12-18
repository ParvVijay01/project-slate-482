const {
  sendMulticastNotifications,
} = require("../helper/send_push_notifications/sendNotifications");
const CenterChange = require("../models/CenterChange");
const NotificationCenter = require("../models/NotificationCenter");
const PushNotificationsDevices = require("../models/PushNotificationsDevices");
const Student = require("../models/Student");

/**
 * Create a new notification
 * @route POST /api/push-devices/notifications
 */
exports.createNotification = async (req, res) => {
  try {
    const {
      title,
      message,
      sessionYear,
      course,
      batch,
      dateTimeIST,
      expireAt,
      priority,
      sendToPushAlso,
    } = req.body;

    // console.log(sendToPushAlso, typeof sendToPushAlso);

    // ✅ Required fields validation
    if (!title || !message || !dateTimeIST || !expireAt) {
      return res.status(400).json({
        success: false,
        message: "title, message, dateTimeIST and expireAt are required",
      });
    }

    // ✅ Priority validation
    const PRIORITY = Number(priority);
    if (!Number.isInteger(PRIORITY) || PRIORITY < 1 || PRIORITY > 10) {
      return res.status(400).json({
        success: false,
        message: "priority must be a number between 1 and 10",
      });
    }

    // ✅ Expire date validation
    const expireTime = new Date(expireAt).getTime();
    if (isNaN(expireTime) || expireTime <= Date.now()) {
      return res.status(400).json({
        success: false,
        message: "expireAt must be a valid future date",
      });
    }

    // ✅ Create notification
    const notification = await NotificationCenter.create({
      title,
      message,
      dateTimeIST,
      sessionYear: sessionYear || "CW_TEAM",
      course: course || "CW_TEAM",
      batch: batch || "CW_TEAM",
      priority: PRIORITY,
      expireAt,
    });

    // ✅ If push not required → return immediately
    if (!sendToPushAlso) {
      return res.status(201).json({
        success: true,
        message: "Notification created successfully",
        data: { notification },
      });
    }

    // ✅ Build filter dynamically
    const filter = {};

    if (sessionYear && sessionYear !== "CW_TEAM") {
      filter.sessionYear = sessionYear.toLowerCase();
    }

    if (course && course !== "CW_TEAM") {
      filter.course = course.toLowerCase();
    }

    if (batch && batch !== "CW_TEAM") {
      filter.batch = batch.toLowerCase();
    }

    // ✅ Fetch devices
    console.log(filter);

    const devices = await PushNotificationsDevices.find(filter).lean();

    if (!devices.length) {
      return res.status(200).json({
        success: true,
        message: "Notification saved but no devices found for push delivery",
        data: { notification },
      });
    }

    const tokens = devices.map((d) => d.notificationToken);

    const response = await sendMulticastNotifications(tokens, title, message);

    return res.status(200).json({
      success: true,
      message: "Notification created and push sent successfully",
      data: { notification, pushResponse: response },
    });
  } catch (error) {
    console.error("Error creating notification:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create notification",
      error: error.message,
    });
  }
};

/**
 * Get all notifications with filtering and pagination
 * @route GET /api/push-devices/notifications
 */
exports.getAllNotifications = async (req, res) => {
  try {
    const {
      sessionYear,
      course,
      batch,
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = req.query;

    // console.log(sessionYear?.toUpperCase(), typeof sessionYear?.toUpperCase());
    // console.log(sessionYear?.toUpperCase() === "CW_TEAM");

    // Build filter object
    const filter = {};
    if (sessionYear && sessionYear?.toUpperCase() !== "CW_TEAM") {
      filter.sessionYear = {
        $in: [sessionYear.toLowerCase(), sessionYear.toUpperCase()],
      };
    }
    if (course && course?.toUpperCase() !== "CW_TEAM") {
      filter.course = {
        $in: [course.toLowerCase(), "CW _TEAM", course.toUpperCase()],
      };
    }
    if (batch && batch?.toUpperCase() !== "CW_TEAM") {
      filter.batch = {
        $in: [batch.toLowerCase(), "CW_TEAM", batch.toUpperCase()],
      };
    }
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Determine sort order
    const sort = {};
    sort[sortBy] = sortOrder === "asc" ? 1 : -1;

    // console.log(filter);

    // Get notifications with pagination
    const [notifications, totalCount] = await Promise.all([
      NotificationCenter.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit)),
      NotificationCenter.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: notifications,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalCount / parseInt(limit)),
        totalNotifications: totalCount,
        notificationsPerPage: parseInt(limit),
      },
    });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch notifications",
      error: error.message,
    });
  }
};

/**
 * Get a single notification by ID
 * @route GET /api/push-devices/notifications/:id
 */
exports.getNotificationById = async (req, res) => {
  try {
    const { id } = req.params;

    const notification = await NotificationCenter.findById(id);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: notification,
    });
  } catch (error) {
    console.error("Error fetching notification:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch notification",
      error: error.message,
    });
  }
};

/**
 * Update a notification by ID
 * @route PUT /api/push-devices/notifications/:id
 */
exports.updateNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, message, sessionYear, course, batch, dateTimeIST } =
      req.body;

    // Build update object with only provided fields
    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (message !== undefined) updateData.message = message;
    if (sessionYear !== undefined)
      updateData.sessionYear = sessionYear.toLowerCase();
    if (course !== undefined) updateData.course = course.toLowerCase();
    if (batch !== undefined) updateData.batch = batch.toLowerCase();
    if (dateTimeIST !== undefined) updateData.dateTimeIST = dateTimeIST;

    const notification = await NotificationCenter.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true },
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification updated successfully",
      data: notification,
    });
  } catch (error) {
    console.error("Error updating notification:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update notification",
      error: error.message,
    });
  }
};

/**
 * Delete a notification by ID
 * @route DELETE /api/push-devices/notifications/:id
 */
exports.deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;

    const notification = await NotificationCenter.findByIdAndDelete(id);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification deleted successfully",
      data: notification,
    });
  } catch (error) {
    console.error("Error deleting notification:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete notification",
      error: error.message,
    });
  }
};

/**
 * Delete multiple notifications by filter
 * @route DELETE /api/push-devices/notifications/bulk-delete
 */
exports.bulkDeleteNotifications = async (req, res) => {
  try {
    const { sessionYear, course, batch, ids } = req.body;

    // Build filter object
    const filter = {};

    if (ids && Array.isArray(ids) && ids.length > 0) {
      // Delete by IDs
      filter._id = { $in: ids };
    } else {
      // Delete by criteria
      if (sessionYear) filter.sessionYear = sessionYear.toLowerCase();
      if (course) filter.course = course.toLowerCase();
      if (batch) filter.batch = batch.toLowerCase();
    }

    // Ensure at least one filter is provided
    if (Object.keys(filter).length === 0) {
      return res.status(400).json({
        success: false,
        message:
          "At least one filter criteria (sessionYear, course, batch, or ids) is required",
      });
    }

    const result = await NotificationCenter.deleteMany(filter);

    return res.status(200).json({
      success: true,
      message: `Deleted ${result.deletedCount} notification(s) successfully`,
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    console.error("Error bulk deleting notifications:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete notifications",
      error: error.message,
    });
  }
};

/**
 * Get notifications by session year, course, and batch
 * @route GET /api/push-devices/notifications/filter/:sessionYear/:course/:batch
 */
exports.getNotificationsByFilter = async (req, res) => {
  try {
    const { sessionYear, course, batch } = req.params;
    const { page = 1, limit = 10 } = req.query;

    // Build filter object
    const filter = {
      sessionYear: sessionYear.toLowerCase(),
      course: course.toLowerCase(),
      batch: batch.toLowerCase(),
    };

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get notifications with pagination
    const [notifications, totalCount] = await Promise.all([
      NotificationCenter.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      NotificationCenter.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: notifications,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalCount / parseInt(limit)),
        totalNotifications: totalCount,
        notificationsPerPage: parseInt(limit),
      },
      filter: {
        sessionYear,
        course,
        batch,
      },
    });
  } catch (error) {
    console.error("Error fetching notifications by filter:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch notifications",
      error: error.message,
    });
  }
};

exports.createCenterChangeNotification = async (req, res) => {
  try {
    const {
      title,
      message,
      sessionYear,
      course,
      batch,
      dateTimeIST,
      expireAt,
      priority,
      sendToPushAlso,
      current_center,
      new_center,
      no_of_test,
    } = req.body;

    // console.log(sendToPushAlso, typeof sendToPushAlso);

    // ✅ Required fields validation
    if (!title || !message || !dateTimeIST || !expireAt) {
      return res.status(400).json({
        success: false,
        message: "title, message, dateTimeIST and expireAt are required",
      });
    }

    if (!current_center || !new_center || !no_of_test) {
      return res.status(400).json({
        success: false,
        message: "current_center, new_center and no_of_test are required",
      });
    }

    // ✅ Priority validation
    const PRIORITY = Number(priority);
    if (!Number.isInteger(PRIORITY) || PRIORITY < 1 || PRIORITY > 10) {
      return res.status(400).json({
        success: false,
        message: "priority must be a number between 1 and 10",
      });
    }

    // ✅ Expire date validation
    const expireTime = new Date(expireAt).getTime();
    if (isNaN(expireTime) || expireTime <= Date.now()) {
      return res.status(400).json({
        success: false,
        message: "expireAt must be a valid future date",
      });
    }

    // ✅ Create notification
    const notification = await NotificationCenter.create({
      title,
      message,
      dateTimeIST,
      sessionYear: sessionYear || "CW_TEAM",
      course: course || "CW_TEAM",
      batch: batch || "CW_TEAM",
      priority: PRIORITY,
      expireAt,
    });

    // ✅ If push not required → return immediately
    if (!sendToPushAlso) {
      return res.status(201).json({
        success: true,
        message: "Notification created successfully",
        data: { notification },
      });
    }

    // ✅ Build filter dynamically
    const filter = {};

    if (sessionYear && sessionYear !== "CW_TEAM") {
      filter.sessionYear = sessionYear.toLowerCase();
    }

    if (course && course !== "CW_TEAM") {
      filter.course = course.toLowerCase();
    }

    if (batch && batch !== "CW_TEAM") {
      filter.batch = batch.toLowerCase();
    }

    // ✅ Fetch devices
    console.log(current_center);

    const devices = await PushNotificationsDevices.aggregate([
      {
        $match: filter,
      },
      {
        $lookup: {
          from: "students",
          let: {
            roll: { $toInt: "$rollNo" }, // 🔥 convert string → number
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $eq: ["$rollNo", "$$roll"],
                },
              },
            },
            {
              $match: {
                "examCenter.address": current_center,
              },
            },
          ],
          as: "student",
        },
      },
      {
        $unwind: "$student",
      },
      {
        $project: {
          _id: 0,
          rollNo: 1,
          notificationToken: 1,
        },
      },
    ]);

    // console.log(devices);
    // return res.json(devices);
    if (!devices.length) {
      return res.status(200).json({
        success: true,
        message: "Notification saved but no devices found for push delivery",
        data: { notification },
      });
    }

    const tokens = devices.map((d) => d.notificationToken);
    const rollNo = devices.map((d) => d.rollNo);

    const [notificationRes, studentRes, centerRes] = await Promise.allSettled([
      sendMulticastNotifications(tokens, title, message),
      Student.updateMany(
        {
          rollNo: { $in: rollNo },
        },
        {
          $set: {
            temporaryCenter: new_center,
          },
        },
      ),
      CenterChange.create([
        {
          sessionYear: sessionYear,
          course: course,
          batch: batch,
          current_center: current_center,
          new_center: new_center,
          no_of_test: no_of_test,
          expireAt: expireAt,
        },
      ]),
    ]);

    const NOTIFICATIONS = notificationRes.status;

    const STUDENTS = studentRes.status;

    const CENTER_CHANGES = centerRes.status;

    return res.status(200).json({
      success: true,
      message: "Notification created and push sent successfully",
      data: {
        NOTIFICATIONS,
        STUDENTS,
        CENTER_CHANGES,
        notificationRes,
        studentRes,
        centerRes,
        notification,
      },
    });
  } catch (error) {
    console.error("Error creating notification:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create notification",
      error: error.message,
    });
  }
};

exports.getNotifications = async (req, res) => {
  try {
    const { sessionYear, course, batch } = req.body;

    console.log(req.body);

    // ✅ Required fields validation
    if (
      !sessionYear ||
      !Array.isArray(sessionYear) ||
      !course ||
      !Array.isArray(course) ||
      !batch ||
      !Array.isArray(batch)
    ) {
      return res.status(400).json({
        success: false,
        message: "sessionYear, course and batch are required",
      });
    }

    let SESSION_YEAR = ["cw_team"];
    let COURSE = ["cw_team"];
    let BATCH = ["cw_team"];

    if (sessionYear.length > 0) {
      SESSION_YEAR = [
        ...SESSION_YEAR,
        ...sessionYear.map((s) => s.toLowerCase()),
      ];
    }
    if (course.length > 0) {
      COURSE = [...COURSE, ...course.map((s) => s.toLowerCase())];
    }
    if (batch.length > 0) {
      BATCH = [...BATCH, ...batch.map((s) => s.toLowerCase())];
    }

    const notifications = await NotificationCenter.find({
      sessionYear: { $in: SESSION_YEAR },
      course: { $in: COURSE },
      batch: { $in: BATCH },
    }).sort({ priority: -1 });

    return res.status(200).json({
      success: true,
      data: notifications,
    });
  } catch (error) {
    console.error("Error creating notification:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create notification",
      error: error.message,
    });
  }
};
