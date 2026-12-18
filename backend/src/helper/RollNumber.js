const Student = require("../models/Student");
const dayjs = require("dayjs");
const utc = require("dayjs/plugin/utc");
const timezone = require("dayjs/plugin/timezone");
dayjs.extend(utc);
dayjs.extend(timezone);

exports.getNumericRollNumbers = async (req, res) => {
  try {
    const suggestionCount = 3;
    const min = 1;
    const max = 9999999;

    const availableRollNumbers = new Set();

    while (availableRollNumbers.size < suggestionCount) {
      const roll = Math.floor(Math.random() * (max - min + 1)) + min;
      const rollStr = roll.toString();

      const exists = await Student.exists({ rollNo: rollStr });
      if (!exists) {
        availableRollNumbers.add(rollStr);
      }
    }

    return availableRollNumbers;
  } catch (err) {
    console.error("Error generating roll numbers:", err);
    return new Error("Error generating roll numbers");
  }
};

exports.generateOTP = () => Math.floor(100000 + Math.random() * 900000);

exports.formatUserDate = (inputDate, outputFormat = "YYYY-MM-DD") => {
  const parsedDate = dayjs(inputDate);
  if (!parsedDate.isValid()) {
    return null;
  }
  return parsedDate.format(outputFormat);
};

/**
 * Parses any user-provided date string and returns
 * a JavaScript Date object set to T00:00:00Z (UTC).
 * Returns null if the input is invalid.
 */
exports.parseDate = (inputDate) => {
  const parsed = dayjs.utc(inputDate);
  return parsed.isValid() ? parsed.toDate() : null;
};

exports.parseDateRange = (inputDate) => {
  const parsed = dayjs.utc(inputDate);
  // console.log("PARSED DATE ", parsed);

  if (!parsed.isValid()) return null;

  return {
    startOfDay: parsed.startOf("day").toDate(),
    endOfDay: parsed.endOf("day").toDate(),
  };
};

/**
 * Get current date in IST (Indian Standard Time)
 * @param {string} format - Optional date format (default: 'YYYY-MM-DD HH:mm:ss')
 * @returns {string} Current date in IST formatted as string
 */
exports.getCurrentDateIST = (format = "YYYY-MM-DD HH:mm:ss") => {
  return dayjs().tz("Asia/Kolkata").format(format);
};

/**
 * Get current date in IST as JavaScript Date object
 * @returns {Date} Current date in IST as Date object
 */
exports.getCurrentDateISTAsDate = () => {
  return dayjs().tz("Asia/Kolkata").toDate();
};

/**
 * Convert any date to IST
 * @param {string|Date} date - Date to convert to IST
 * @param {string} format - Optional format for output (default: 'YYYY-MM-DD HH:mm:ss')
 * @returns {string|null} Date in IST or null if invalid input
 */
exports.convertToIST = (date, format = "YYYY-MM-DD HH:mm:ss") => {
  const parsed = dayjs(date);
  if (!parsed.isValid()) return null;
  return parsed.tz("Asia/Kolkata").format(format);
};
