const {
  createPushDevice,
  getAllPushDevices,
  getPushDeviceById,
  getPushDevicesByRollNo,
  deletePushDevice,
  deletePushDeviceByToken,
  deletePushDevicesByRollNo,
  sendMulticastNotificationsTest,
  getPushNotificationHistory,
  sendMulticastNotificationsBySessionYearBatchAndCourse,
} = require("../controller/PushNotificationsDevicesController");
const {
  createNotification,
  getAllNotifications,
  getNotificationById,
  updateNotification,
  deleteNotification,
  bulkDeleteNotifications,
  getNotificationsByFilter,
  createCenterChangeNotification,
  getNotifications,
} = require("../controller/NotificationCenterController");
const { verifyToken } = require("../middleware/jwt");
const { basicLimiter } = require("../config/ratelimiters");

const router = require("express").Router();

// Create a new push notification device (public route for device registration)
router.post("/save-token", basicLimiter, createPushDevice);

// Get all push notification devices with filtering and pagination (protected)
// router.get("/", verifyToken, getAllPushDevices);

// Get devices by rollNo (protected)
router.get("/user/:rollNo", basicLimiter, verifyToken, getPushDevicesByRollNo);

// Get a single push notification device by ID (protected)
router.get(
  "/get-single-token/:id",
  basicLimiter,
  verifyToken,
  getPushDeviceById,
);

// Delete a push notification device by ID (protected)
router.delete(
  "/delete-single-token/:id",
  basicLimiter,
  verifyToken,
  deletePushDevice,
);

// Delete device by notification token (protected)
router.delete(
  "/token/:token",
  basicLimiter,
  verifyToken,
  deletePushDeviceByToken,
);

// Delete all devices for a specific rollNo (protected)
router.delete(
  "/user/:rollNo",
  basicLimiter,
  verifyToken,
  deletePushDevicesByRollNo,
);

router.post("/test", basicLimiter, sendMulticastNotificationsTest);
router.post(
  "/send-notification-by-course-batch-sessionYear",
  basicLimiter,
  sendMulticastNotificationsBySessionYearBatchAndCourse,
);

// Get push notification history by date range with pagination (protected)
router.post("/history", basicLimiter, verifyToken, getPushNotificationHistory);

// ============ NotificationCenter CRUD Routes ============

// Create a new notification (protected)
router.post(
  "/notification-center",
  basicLimiter,
  verifyToken,
  createNotification,
);

// Get all notifications with filtering and pagination (protected)
router.post(
  "/get/notification-center",
  basicLimiter,
  verifyToken,
  getNotifications,
);

// Get a single notification by ID (protected)
router.get(
  "/notification-center/:id",
  basicLimiter,
  verifyToken,
  getNotificationById,
);

// Get notifications by sessionYear, course, and batch (protected)
router.get(
  "/notification-center/filter/:sessionYear/:course/:batch",
  basicLimiter,
  verifyToken,
  getNotificationsByFilter,
);

// Update a notification by ID (protected)
router.put("/notifications/:id", basicLimiter, verifyToken, updateNotification);

// Delete a notification by ID (protected)
router.delete(
  "/notifications/:id",
  basicLimiter,
  verifyToken,
  deleteNotification,
);

// Bulk delete notifications (protected)
router.post(
  "/notifications/bulk-delete",
  basicLimiter,
  verifyToken,
  bulkDeleteNotifications,
);

router.post(
  "/create-center-change",
  basicLimiter,
  verifyToken,
  createCenterChangeNotification,
);

module.exports = router;
