const MESSAGES = require("../../config/firebase");
const PushNotificationHistory = require("../../models/PushNotificationHistory");

exports.sendMulticastNotifications = async (tokens, title, body, data = {}) => {
  const BATCH_SIZE = 500;
  let totalSuccess = 0;
  let totalFailures = 0;
  let errors = [];
  try {
    for (let i = 0; i < tokens.length; i += BATCH_SIZE) {
      const batch = tokens.slice(i, i + BATCH_SIZE);

      // console.log("sending", batch.length, "notifications", batch);

      const response = await MESSAGES.sendEachForMulticast({
        tokens: batch,
        dryRun: false,
        notification: {
          title,
          body,
        },
        android: {
          priority: "high",
          ttl: 60 * 60 * 1000,
          notification: {
            color: "#139bab",
            vibrateTimingsMillis: [300, 300, 300, 300, 300, 300],
            visibility: "public",
          },
        },
        apns: {
          payload: {
            aps: {
              badge: 0,
              sound: "default",
            },
          },
        },
        webpush: {
          notification: {
            dir: "ltr",
            requireInteraction: true,
          },
        },
      });

      totalSuccess += response.successCount;
      totalFailures += response.failureCount;

      if (response.failureCount > 0) {
        // means not all messages are deliverd yet
        for (let j = 0; j < response?.responses?.length; j++) {
          const res = response.responses[j];
          if (!res.success) {
            const FAILED_TOKEN = batch[j];
            errors.push({ FAILED_TOKEN, error: res.error.code });
          }
        }
      }
    }

    const DATE = new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
    });

    let REMARK = "";

    if (totalSuccess < tokens.length && totalSuccess > 0) {
      REMARK = "partially success";
    } else if (totalSuccess === tokens.length && totalFailures === 0) {
      REMARK = "fully success";
    } else if (totalSuccess === 0) {
      REMARK = "fully failed";
    } else {
      REMARK = "partially failed";
    }

    const PUSH_NOTIFICATION_HISTORY = new PushNotificationHistory({
      dateTimeIST: DATE,
      title,
      message: body,
      result: {
        totalNotificationsDetected: tokens.length,
        totalNotificationsSent: totalSuccess,
        totalNotificationsFailed: totalFailures,
        failed: errors,
      },
      remark: REMARK,
      status: "SUCCESS",
    });
    await PUSH_NOTIFICATION_HISTORY.save();
    return {
      status: true,
      data: PUSH_NOTIFICATION_HISTORY,
    };
  } catch (error) {
    const PUSH_NOTIFICATION_HISTORY = new PushNotificationHistory({
      dateTimeIST: new Date().toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
      }),
      title,
      message: body,
      result: {
        totalNotificationsDetected: tokens.length,
        totalNotificationsSent: totalSuccess,
        totalNotificationsFailed: totalFailures,
        failed: error,
      },
      remark: "failed",
      status: "FAILED",
    });
    await PUSH_NOTIFICATION_HISTORY.save();
    return {
      status: false,
      data: PUSH_NOTIFICATION_HISTORY,
    };
  }
};
