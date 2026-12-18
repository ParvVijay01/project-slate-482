const { basicLimiter } = require("../config/ratelimiters");
const {
  sendAbsentMessagesStudents,
  sendFeeDueDateIncomingMessage,
} = require("../controller/messaging/messageController");
const { verifyToken } = require("../middleware/jwt");
const { absentSheetUpload } = require("../middleware/multer");

const router = require("express").Router();

router.post(
  "/send-student/absent-message",
  basicLimiter,
  verifyToken,
  absentSheetUpload,
  sendAbsentMessagesStudents,
);
router.post(
  "/send-due-date-incomming-message",
  basicLimiter,
  verifyToken,
  sendFeeDueDateIncomingMessage,
);

module.exports = router;
