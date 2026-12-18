const cron = require("node-cron");
const http = require("http");
const Attendance = require("../models/Attendance");
const AttendanceUploadLog = require("../models/AttendanceUploadLog");

// ─────────────────────────────────────────────────────────────
// COSEC API Config
// ─────────────────────────────────────────────────────────────
const COSEC_BASE_URL = "http://103.157.221.9";
const COSEC_API_PATH = "/COSEC/api.svc/v2/attendance-daily";

// Basic Auth credentials
const COSEC_USERNAME = process.env.COSEC_USERNAME;
const COSEC_PASSWORD = process.env.COSEC_PASSWORD;
const COSEC_AUTH = Buffer.from(`${COSEC_USERNAME}:${COSEC_PASSWORD}`).toString(
  "base64",
);

// Roll number ranges for the two groups
const GROUP_A = { start: 2611000, end: 2615500 }; // 8 AM, 11 AM, 3 PM, 6 PM
const GROUP_B = { start: 2615501, end: 2620000 }; // 9 AM, 12 PM, 4 PM, 7 PM

// Max roll numbers per API call (to keep response sizes manageable)
const BATCH_SIZE = 500;

// ─────────────────────────────────────────────────────────────
// Helper: Fetch attendance from COSEC API for a roll number range
// ─────────────────────────────────────────────────────────────
function fetchFromCOSEC(rangeStart, rangeEnd) {
  return new Promise((resolve, reject) => {
    const action = `get;range=user;Id=${rangeStart}-${rangeEnd}`;

    const options = {
      timeout: 60000,
      headers: {
        Authorization: `Basic ${COSEC_AUTH}`,
      },
    };

    try {
      http
        .get(url, options, (res) => {
          let data = "";
          res.on("data", (chunk) => {
            data += chunk;
          });
          res.on("end", () => {
            resolve(data);
          });
        })
        .on("error", (err) => {
          reject(err);
        })
        .on("timeout", function () {
          this.destroy();
          reject(
            new Error(`COSEC API timeout for range ${rangeStart}-${rangeEnd}`),
          );
        });
    } catch (error) {
      reject(
        new Error(`COSEC API timeout for range ${rangeStart}-${rangeEnd}`),
      );
    }
  });
}

// ─────────────────────────────────────────────────────────────
// Helper: Parse pipe-delimited COSEC response into records
// ─────────────────────────────────────────────────────────────
function parseAttendanceResponse(responseText) {
  const lines = responseText
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) return []; // No data rows (only header or empty)

  // First line is the header:
  // UserID|UserName|organization_name|WorkingShift|branch_name|section_name|ProcessDate|Punch1_Time|OutPunch_Time|WorkTime_HHMM|Status
  const records = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split("|");
    if (cols.length < 11) continue;

    const [
      userId,
      userName,
      _orgName,
      _workingShift,
      _branchName,
      _sectionName,
      processDate,
      punch1Time,
      outPunchTime,
      workTimeHHMM,
      status,
    ] = cols;

    records.push({
      rollNo: userId?.trim(),
      name: userName?.trim(),
      processDate: processDate?.trim(),
      inTime: punch1Time?.trim() || "",
      outTime: outPunchTime?.trim() || "",
      workingHours: workTimeHHMM?.trim() || "00:00",
      status: status?.trim(),
    });
  }

  return records;
}

// ─────────────────────────────────────────────────────────────
// Helper: Convert DD/MM/YYYY to a Date object (IST midnight)
// ─────────────────────────────────────────────────────────────
function parseCOSECDate(dateStr) {
  if (!dateStr) return null;
  const parts = dateStr.split("/");
  if (parts.length !== 3) return null;
  const [day, month, year] = parts;
  // Create date as IST (UTC+5:30)
  const isoStr = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  return new Date(isoStr);
}

// ─────────────────────────────────────────────────────────────
// Core: Fetch and upsert attendance for a given roll range
// ─────────────────────────────────────────────────────────────
async function fetchAndUpsertAttendance(groupStart, groupEnd, groupLabel) {
  const startTime = new Date();
  console.log(
    `[AttendanceFetchJob] ▶ Starting ${groupLabel} (${groupStart}-${groupEnd}) at ${startTime.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`,
  );

  let totalFetched = 0;
  let totalUpserted = 0;
  let totalSkipped = 0;
  let totalErrors = 0;
  const errorDetails = [];

  // Create the log entry with STARTED status
  const jobLog = await AttendanceUploadLog.create({
    jobName: "Attendance Fetch COSEC",
    groupLabel,
    rollRangeStart: groupStart,
    rollRangeEnd: groupEnd,
    jobDate: new Date(),
    startTimeIST: startTime.toLocaleTimeString("en-IN", {
      timeZone: "Asia/Kolkata",
    }),
    status: "STARTED",
    summary: {
      totalFetched: 0,
      totalUpserted: 0,
      totalSkippedNonPresent: 0,
      totalErrors: 0,
    },
    errors: [],
  });

  try {
    // Break the range into smaller batches
    for (
      let batchStart = groupStart;
      batchStart <= groupEnd;
      batchStart += BATCH_SIZE
    ) {
      const batchEnd = Math.min(batchStart + BATCH_SIZE - 1, groupEnd);

      try {
        const rawResponse = await fetchFromCOSEC(batchStart, batchEnd);
        const records = parseAttendanceResponse(rawResponse);
        totalFetched += records.length;

        for (const record of records) {
          // Only process records with status "P" (Present)
          // console.log(record);

          if (record.status !== "P" && record.status !== "p") {
            totalSkipped++;
            continue;
          }

          const attendanceDate = parseCOSECDate(record.processDate);
          if (!attendanceDate) {
            totalErrors++;
            errorDetails.push({
              type: "PARSE_ERROR",
              rollNo: record.rollNo,
              message: `Invalid date: ${record.processDate}`,
            });
            console.error(
              `[AttendanceFetchJob] ✖ Invalid date for rollNo ${record.rollNo}: ${record.processDate}`,
            );
            continue;
          }

          try {
            await Attendance.updateOne(
              {
                rollNo: record.rollNo,
                date: attendanceDate,
              },
              {
                $set: {
                  name: record.name,
                  inTime: record.inTime || "N/A",
                  outTime: record.outTime || "N/A",
                  workingHours: record.workingHours || "N/A",
                  presentStatus: record.status,
                },
                $setOnInsert: {
                  rollNo: record.rollNo,
                  date: attendanceDate,
                  lateArrival: "N/A",
                  earlyDeparture: "N/A",
                  otDuration: "N/A",
                },
              },
              { upsert: true },
            );
            totalUpserted++;
          } catch (dbErr) {
            // Duplicate key errors are fine (race condition safety)
            if (dbErr.code === 11000) {
              totalSkipped++;
            } else {
              totalErrors++;
              errorDetails.push({
                type: "DB_ERROR",
                rollNo: record.rollNo,
                message: dbErr.message,
              });
              console.error(
                `[AttendanceFetchJob] ✖ DB error for rollNo ${record.rollNo}:`,
                dbErr.message,
              );
            }
          }
        }

        // Small delay between batches to not overwhelm the COSEC server
        await new Promise((r) => setTimeout(r, 500));
      } catch (batchErr) {
        totalErrors++;
        errorDetails.push({
          type: "BATCH_ERROR",
          batchRange: `${batchStart}-${batchEnd}`,
          message: batchErr.message,
        });
        console.error(
          `[AttendanceFetchJob] ✖ Batch error (${batchStart}-${batchEnd}):`,
          batchErr.message,
        );
      }
    }

    // Update log to COMPLETED
    const endTime = new Date();
    const durationSec = Number(((endTime - startTime) / 1000).toFixed(1));

    jobLog.status = "COMPLETED";
    jobLog.endTimeIST = endTime.toLocaleTimeString("en-IN", {
      timeZone: "Asia/Kolkata",
    });
    jobLog.durationSeconds = durationSec;
    jobLog.summary = {
      totalFetched,
      totalUpserted,
      totalSkippedNonPresent: totalSkipped,
      totalErrors,
    };
    jobLog.errors = errorDetails;
    await jobLog.save();

    console.log(
      `[AttendanceFetchJob] ✔ Completed ${groupLabel} in ${durationSec}s | ` +
        `Fetched: ${totalFetched} | Upserted: ${totalUpserted} | ` +
        `Skipped (non-P): ${totalSkipped} | Errors: ${totalErrors}`,
    );
  } catch (err) {
    // Update log to FAILED on fatal error
    const endTime = new Date();
    const durationSec = Number(((endTime - startTime) / 1000).toFixed(1));

    jobLog.status = "FAILED";
    jobLog.endTimeIST = endTime.toLocaleTimeString("en-IN", {
      timeZone: "Asia/Kolkata",
    });
    jobLog.durationSeconds = durationSec;
    jobLog.summary = {
      totalFetched,
      totalUpserted,
      totalSkippedNonPresent: totalSkipped,
      totalErrors: totalErrors + 1,
    };
    errorDetails.push({
      type: "FATAL_ERROR",
      message: err.message,
    });
    jobLog.errors = errorDetails;
    await jobLog.save();

    console.error(
      `[AttendanceFetchJob] ✖ Fatal error for ${groupLabel}:`,
      err.message,
    );
  }
}

async function fetchAndUpsertAttendanceAbsentOnly(
  groupStart,
  groupEnd,
  groupLabel,
) {
  const startTime = new Date();
  console.log(
    `[AttendanceFetchJob] ▶ Starting ${groupLabel} (${groupStart}-${groupEnd}) at ${startTime.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`,
  );

  let totalFetched = 0;
  let totalUpserted = 0;
  let totalSkipped = 0;
  let totalErrors = 0;
  const errorDetails = [];

  // Create the log entry with STARTED status
  const jobLog = await AttendanceUploadLog.create({
    jobName: "Attendance Fetch COSEC",
    groupLabel,
    rollRangeStart: groupStart,
    rollRangeEnd: groupEnd,
    jobDate: new Date(),
    startTimeIST: startTime.toLocaleTimeString("en-IN", {
      timeZone: "Asia/Kolkata",
    }),
    status: "STARTED",
    summary: {
      totalFetched: 0,
      totalUpserted: 0,
      totalSkippedNonPresent: 0,
      totalErrors: 0,
    },
    errors: [],
  });

  try {
    // Break the range into smaller batches
    for (
      let batchStart = groupStart;
      batchStart <= groupEnd;
      batchStart += BATCH_SIZE
    ) {
      const batchEnd = Math.min(batchStart + BATCH_SIZE - 1, groupEnd);

      try {
        const rawResponse = await fetchFromCOSEC(batchStart, batchEnd);
        const records = parseAttendanceResponse(rawResponse);
        totalFetched += records.length;

        for (const record of records) {
          // Only process records with status "P" (Present)
          // console.log(record);

          if (record.status !== "A" && record.status !== "a") {
            totalSkipped++;
            continue;
          }

          const attendanceDate = parseCOSECDate(record.processDate);
          if (!attendanceDate) {
            totalErrors++;
            errorDetails.push({
              type: "PARSE_ERROR",
              rollNo: record.rollNo,
              message: `Invalid date: ${record.processDate}`,
            });
            console.error(
              `[AttendanceFetchJob] ✖ Invalid date for rollNo ${record.rollNo}: ${record.processDate}`,
            );
            continue;
          }

          try {
            await Attendance.updateOne(
              {
                rollNo: record.rollNo,
                date: attendanceDate,
              },
              {
                $set: {
                  name: record.name,
                  inTime: record.inTime || "N/A",
                  outTime: record.outTime || "N/A",
                  workingHours: record.workingHours || "N/A",
                  presentStatus: record.status,
                },
                $setOnInsert: {
                  rollNo: record.rollNo,
                  date: attendanceDate,
                  lateArrival: "N/A",
                  earlyDeparture: "N/A",
                  otDuration: "N/A",
                },
              },
              { upsert: true },
            );
            totalUpserted++;
          } catch (dbErr) {
            // Duplicate key errors are fine (race condition safety)
            if (dbErr.code === 11000) {
              totalSkipped++;
            } else {
              totalErrors++;
              errorDetails.push({
                type: "DB_ERROR",
                rollNo: record.rollNo,
                message: dbErr.message,
              });
              console.error(
                `[AttendanceFetchJob] ✖ DB error for rollNo ${record.rollNo}:`,
                dbErr.message,
              );
            }
          }
        }

        // Small delay between batches to not overwhelm the COSEC server
        await new Promise((r) => setTimeout(r, 500));
      } catch (batchErr) {
        totalErrors++;
        errorDetails.push({
          type: "BATCH_ERROR",
          batchRange: `${batchStart}-${batchEnd}`,
          message: batchErr.message,
        });
        console.error(
          `[AttendanceFetchJob] ✖ Batch error (${batchStart}-${batchEnd}):`,
          batchErr.message,
        );
      }
    }

    // Update log to COMPLETED
    const endTime = new Date();
    const durationSec = Number(((endTime - startTime) / 1000).toFixed(1));

    jobLog.status = "COMPLETED";
    jobLog.endTimeIST = endTime.toLocaleTimeString("en-IN", {
      timeZone: "Asia/Kolkata",
    });
    jobLog.durationSeconds = durationSec;
    jobLog.summary = {
      totalFetched,
      totalUpserted,
      totalSkippedNonPresent: totalSkipped,
      totalErrors,
    };
    jobLog.errors = errorDetails;
    await jobLog.save();

    console.log(
      `[AttendanceFetchJob] ✔ Completed ${groupLabel} in ${durationSec}s | ` +
        `Fetched: ${totalFetched} | Upserted: ${totalUpserted} | ` +
        `Skipped (non-P): ${totalSkipped} | Errors: ${totalErrors}`,
    );
  } catch (err) {
    // Update log to FAILED on fatal error
    const endTime = new Date();
    const durationSec = Number(((endTime - startTime) / 1000).toFixed(1));

    jobLog.status = "FAILED";
    jobLog.endTimeIST = endTime.toLocaleTimeString("en-IN", {
      timeZone: "Asia/Kolkata",
    });
    jobLog.durationSeconds = durationSec;
    jobLog.summary = {
      totalFetched,
      totalUpserted,
      totalSkippedNonPresent: totalSkipped,
      totalErrors: totalErrors + 1,
    };
    errorDetails.push({
      type: "FATAL_ERROR",
      message: err.message,
    });
    jobLog.errors = errorDetails;
    await jobLog.save();

    console.error(
      `[AttendanceFetchJob] ✖ Fatal error for ${groupLabel}:`,
      err.message,
    );
  }
}

// ─────────────────────────────────────────────────────────────
// Cron Schedules
// ─────────────────────────────────────────────────────────────

// ── GROUP A: Roll 2611000-2615500 ──
// 8 AM IST
cron.schedule(
  "0 8 * * *",
  () => fetchAndUpsertAttendance(GROUP_A.start, GROUP_A.end, "GROUP_A_08AM"),
  { timezone: "Asia/Kolkata" },
);

// 11 AM IST
cron.schedule(
  "0 11 * * *",
  () => fetchAndUpsertAttendance(GROUP_A.start, GROUP_A.end, "GROUP_A_11AM"),
  { timezone: "Asia/Kolkata" },
);

// 3 PM IST
cron.schedule(
  "0 15 * * *",
  () => fetchAndUpsertAttendance(GROUP_A.start, GROUP_A.end, "GROUP_A_03PM"),
  { timezone: "Asia/Kolkata" },
);

// 6 PM IST
// cron.schedule(
//   "0 18 * * *",
//   () => fetchAndUpsertAttendance(GROUP_A.start, GROUP_A.end, "GROUP_A_06PM"),
//   { timezone: "Asia/Kolkata" },
// );

// ── GROUP B: Roll 2615501-2620000 ──
// 9 AM IST
cron.schedule(
  "0 9 * * *",
  () => fetchAndUpsertAttendance(GROUP_B.start, GROUP_B.end, "GROUP_B_09AM"),
  { timezone: "Asia/Kolkata" },
);

// 12 PM IST
cron.schedule(
  "0 12 * * *",
  () => fetchAndUpsertAttendance(GROUP_B.start, GROUP_B.end, "GROUP_B_12PM"),
  { timezone: "Asia/Kolkata" },
);

// 4 PM IST
cron.schedule(
  "0 16 * * *",
  () => fetchAndUpsertAttendance(GROUP_B.start, GROUP_B.end, "GROUP_B_04PM"),
  { timezone: "Asia/Kolkata" },
);

// 7 PM IST
cron.schedule(
  "0 20 * * *",
  () => fetchAndUpsertAttendance(GROUP_B.start, GROUP_B.end, "GROUP_B_07PM"),
  { timezone: "Asia/Kolkata" },
);

// 9 PM IST
cron.schedule(
  "0 21 * * *",
  () =>
    fetchAndUpsertAttendanceAbsentOnly(
      GROUP_A.start,
      GROUP_A.end,
      "GROUP_B_07PM",
    ),
  { timezone: "Asia/Kolkata" },
);
// 10 PM IST
cron.schedule(
  "0 22 * * *",
  () =>
    fetchAndUpsertAttendanceAbsentOnly(
      GROUP_B.start,
      GROUP_B.end,
      "GROUP_B_07PM",
    ),
  { timezone: "Asia/Kolkata" },
);

console.log(
  "[AttendanceFetchJob] ✔ All 8 attendance cron schedules registered",
);
console.log(
  "[AttendanceFetchJob]   GROUP_A (2611000-2615500): 8 AM, 11 AM, 3 PM, 6 PM",
);
console.log(
  "[AttendanceFetchJob]   GROUP_B (2615501-2620000): 9 AM, 12 PM, 4 PM, 7 PM",
);
