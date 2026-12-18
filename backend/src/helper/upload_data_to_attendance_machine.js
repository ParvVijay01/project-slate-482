// Basic Auth credentials
const http = require("http");
const COSEC_USERNAME = process.env.COSEC_USERNAME;
const COSEC_PASSWORD = process.env.COSEC_PASSWORD;
const COSEC_BASE_URL = "http://103.157.221.9";

// // Basic Auth credentials
// const COSEC_USERNAME = process.env.COSEC_USERNAME;
// const COSEC_PASSWORD = process.env.COSEC_PASSWORD;

const COSEC_AUTH = Buffer.from(`${COSEC_USERNAME}:${COSEC_PASSWORD}`).toString(
  "base64",
);

const DEP_ID = 1;

const COSEC_API_PATH =
  "/COSEC/api.svc/v2/user?action=set;id=ROLL_NO;name=NAME;full-name=NAME;module=U;active=1;gender=GENDER;organization=1;section=BATCH;category=2;shift-schedule=1;start-shift=GS;week-off-group=1;customgroup1ID=3;branch=BRANCH;department=1;grade=GRADE";

const BATCH_TYPE = {
  MORNING: 1,
  EVENING: 2,
};

const COURSES = {
  NURTURE: 3,
  ENTHUSE: 2,
  ACHIEVER: 4,
};

const handleAddUserToSystem = async (admission_form, rollNo, batch) => {
  return new Promise((resolve, reject) => {
    try {
      const options = {
        timeout: 10000,
        headers: {
          Authorization: `Basic ${COSEC_AUTH}`,
        },
      };

      let API_PATH = COSEC_API_PATH;

      API_PATH = API_PATH.replaceAll("ROLL_NO", encodeURIComponent(rollNo));

      API_PATH = API_PATH.replaceAll(
        "NAME",
        encodeURIComponent(admission_form?.name?.toUpperCase()),
      );

      API_PATH = API_PATH.replaceAll(
        "GENDER",
        encodeURIComponent(admission_form?.gender?.toLowerCase() || "na"),
      );

      API_PATH = API_PATH.replaceAll(
        "BRANCH",
        COURSES[admission_form?.course?.toUpperCase()],
      );

      API_PATH = API_PATH.replaceAll("BATCH", batch);

      API_PATH = API_PATH.replaceAll(
        "GRADE",
        BATCH_TYPE[admission_form?.batchTiming?.toUpperCase()],
      );

      http
        .get(`${COSEC_BASE_URL}${API_PATH}`, options, (res) => {
          let data = "";

          res.on("data", (chunk) => {
            data += chunk;
          });

          res.on("end", () => {
            if (res.statusCode < 200 || res.statusCode >= 300) {
              return reject(
                new Error(`COSEC API returned ${res.statusCode}: ${data}`),
              );
            }

            console.log(data);

            resolve(data);
          });
        })
        .on("error", (err) => {
          console.log(err);

          reject(err);
        })
        .on("timeout", function () {
          this.destroy();
          reject(new Error("COSEC API request timeout"));
        });
    } catch (error) {
      reject(error);
    }
  });
};

module.exports = { handleAddUserToSystem };
