const { createClient } = require("redis");
const ImpLogs = require("../models/ImpLogs");

const REDIS_CLIENT = createClient({
  username: "default",
  password: process.env.REDIS_PASSWORD,
  socket: {
    host: process.env.REDIS_HOST,
    port: process.env.REDIS_PORT,
  },
});

REDIS_CLIENT.on("error", async (err) => {
  await ImpLogs.create([
    {
      generatedFor: "redis error",
      generatedIn: "index.js",
      message: err.message,
      logObject: err,
    },
  ]);
});

const startRedis = async () => {
  try {
    console.log("Connecting to Redis...");

    await REDIS_CLIENT.connect();

    console.log("Redis connected successfully");
  } catch (err) {
    console.error("Redis connection failed:", err);
  }
};

module.exports = { REDIS_CLIENT, startRedis };
//
