const express = require("express");
const { connectDB } = require("./config/mongoDB");
require("dotenv").config();
const cookieParser = require("cookie-parser");
const cors = require("cors");
const http = require("http");

// require("./jobs/FeeInstallmentJob.js");
require("./jobs/AttendanceFetchJob.js");

const authRoute = require("./router/AuthRouter");
const kitRoute = require("./router/kitRoutes");
const studentRoute = require("./router/studentRoutes");
const batchRoute = require("./router/batchRoutes");
const feeRoute = require("./router/feeRoutes");
const bulkUploadRoutes = require("./router/bulkUploadRoutes");
const testScoreRoutes = require("./router/testScoreRoutes");
const userRolesRoutes = require("./router/userRoutes");
const reportRoutes = require("./router/reportRoutes");
const dataRoutes = require("./router/dataRoutes");
const updateBatchAndStats = require("./router/RefundRouter");
const SessionDatabaseManager = require("./router/SessionYearRoutes.js");
const enquiryRouter = require("./router/EnquriyRouter.js");
const NewAdmissionRoutes = require("./router/NewAdmissionRoutes");
const admissionCancelRoutes = require("./router/AdmissionCancelRoutes");
const PaymentRoutes = require("./router/PaymentRouter.js");
const settingAndSessionRoutes = require("./router/settingAndSessionRoutes.js");
const RazorpayWebhookRoute = require("./router/RZPWebHookRoutes.js");
const StudentWebRoutes = require("./router/StudentWebRoutes.js");
const WebsiteSettingRouter = require("./router/WebsiteSettingRouter.js");
const CWSATRoutes = require("./router/CWSATRoutes.js");
const AttendanceRoutes = require("./router/AttendanceRoutes");
const PushNotificationsDevicesRoutes = require("./router/PushNotificationsDevicesRoutes.js");
const coursesRoutes = require("./router/coursesRoutes.js");
const phasesRoutes = require("./router/phasesRoutes.js");
const messageRouter = require("./router/messageRouter.js");
const uploadsRoutes = require("./router/uploadsRoutes.js");
const leadsRoutes = require("./router/LeadsRoutes.js");
const shiftChangeRoutes = require("./router/shiftChangeRoutes.js");
const EmpAttendanceRoutes = require("./router/EmpAttendanceRoutes.js");
const ADMISSION = require("./router/admission.routes.js");
const pdfrouter = require("./router/pdfrouter.js");
const public_apis = require("./router/public_apis.routes.js");
const { Server } = require("socket.io");
const { setIO } = require("./config/socket.js");
// const updateBatchStrength = require("./helper/updateBatchCurrentStrengthStartup.js");
const { startRedis } = require("./config/redis.config.js");

// ------------------------------
// CORS CONFIG
// ------------------------------

const rawOrigins = [
  process.env.ADMIN_DEP,
  process.env.PARENT_DEP,
  process.env.WEBSITE_DEP,
  process.env.WEBSITE_DEP_WWW,
  process.env.PUBLIC_ORIGIN,
  process.env.LOCAL_FRONTEND_ORIGIN,
  "https://dgg4kmxp-4000.inc1.devtunnels.ms",
  "https://dgg4kmxp-3000.inc1.devtunnels.ms",
].filter(Boolean);

const normalize = (origin) =>
  origin
    ?.replace(/\/$/, "") // remove trailing slash
    .toLowerCase();

const ALLOWED_ORIGINS = rawOrigins.map((o) => normalize(o));

const CORS_OPTIONS = {
  origin: (origin, callback) => {
    if (!origin) return callback(null, true); // allow non-browser requests

    const normalized = normalize(origin);

    const allowed = ALLOWED_ORIGINS.includes(normalized);

    if (allowed || normalized.startsWith("http://localhost")) {
      return callback(null, true);
    }

    console.log("❌ BLOCKED ORIGIN:", origin);
    return callback(new Error("CORS blocked"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "x-client-id",
    "x-timestamp",
    "x-nonce",
    "x-signature",
  ],
};

// ------------------------------

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

app.use(cookieParser());

// IMPORTANT: Razorpay webhook must see RAW body BEFORE json parsing
app.use("/api/razorpay", RazorpayWebhookRoute);

app.use(
  express.json({
    limit: "10mb",
  }),
);

// GLOBAL CORS
app.use(cors(CORS_OPTIONS));

// DB
connectDB();
startRedis();
const io = new Server(server, {
  cors: {
    origin: ALLOWED_ORIGINS,
    credentials: true,
  },
});

setIO(io);
// ROUTES
app.use("/api/kit", kitRoute);
app.use("/api/student", studentRoute);
app.use("/api/attendance", AttendanceRoutes);
app.use("/api/batch", batchRoute);
app.use("/api/fee", feeRoute);
app.use("/api/bulk", bulkUploadRoutes);
app.use("/api/auth", authRoute);
app.use("/api/test-score", testScoreRoutes);
app.use("/api/user-roles", userRolesRoutes);
app.use("/api/report", reportRoutes);
app.use("/api/data", dataRoutes);
app.use("/api/update-status-and-batch", updateBatchAndStats);
app.use("/api/session-manager", SessionDatabaseManager);
app.use("/api/payment", PaymentRoutes);
app.use("/api/session-and-settings", settingAndSessionRoutes);
app.use("/api/admissions", NewAdmissionRoutes);
app.use("/api/enquiry", enquiryRouter);
app.use("/api/cancel-adm", admissionCancelRoutes);
app.use("/api/student-web", StudentWebRoutes);
app.use("/api/cwsat", CWSATRoutes);
app.use("/api/web-settings", WebsiteSettingRouter);
app.use("/api/push-devices", PushNotificationsDevicesRoutes);
app.use("/api/courses", coursesRoutes);
app.use("/api/phases", phasesRoutes);
app.use("/api/message", messageRouter);
app.use("/api/uploads", uploadsRoutes);
app.use("/api/leads", leadsRoutes);
app.use("/api/shift-change", shiftChangeRoutes);
app.use("/api/emp-attendance", EmpAttendanceRoutes);
app.use("/api/refetch-form", ADMISSION);
app.use("/api/pdf", pdfrouter);
app.use("/api/public-apis", public_apis);

app.get("/", (req, res) => {
  res.send("Server Running...");
});

io.on("connection", (socket) => {
  console.log("a user connected");
});

server.listen(PORT, () => {
  console.log(`🚀 Server listening on port ${PORT}`);

  // updateBatchStrength();
});
