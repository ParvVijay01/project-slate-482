const crypto = require("crypto");
const { REDIS_CLIENT } = require("../config/redis.config");

const createSignature = ({ method, path, timestamp, nonce }) => {
  const SECRET = process.env.PUBLIC_API_SECRET;
  const message = [method.toUpperCase(), path, timestamp, nonce].join("\n");

  return crypto.createHmac("sha256", SECRET).update(message).digest("hex");
};

const verifyPublicAPISignature = async (req, res, next) => {
  try {
    const client_id = req.headers["x-client-id"];
    const timestamp = req.headers["x-timestamp"];
    const nonce = req.headers["x-nonce"];
    const signature = req.headers["x-signature"];

    if (!client_id || !timestamp || !nonce || !signature) {
      return res.status(401).json({
        success: false,
        message: "Missing authentication headers",
      });
    }

    if (client_id?.trim() !== process.env.PUBLIC_API_CLIENT_ID) {
      return res.status(401).json({
        success: false,
        message: `Invalid Client ID`,
      });
    }

    const currentTimestamp = Math.floor(Date.now() / 1000);
    const requestTimestamp = Number(timestamp);

    if (
      !Number.isFinite(requestTimestamp) ||
      Math.abs(currentTimestamp - requestTimestamp) > 300
    ) {
      return res.status(401).json({
        success: false,
        message: "Request expired",
      });
    }

    const expectedSignature = createSignature({
      method: req.method,
      path: req.originalUrl,
      timestamp,
      nonce,
    });

    const receivedBuffer = Buffer.from(signature, "hex");
    const expectedBuffer = Buffer.from(expectedSignature, "hex");

    if (
      receivedBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(receivedBuffer, expectedBuffer)
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid signature",
      });
    }

    const nonceKey = `api_nonce:${client_id}:${nonce}`;

    const nonceCreated = await REDIS_CLIENT.set(nonceKey, "1", {
      EX: 300,
      NX: true,
    });

    if (nonceCreated !== "OK") {
      return res.status(401).json({
        success: false,
        message: "Nonce already used",
      });
    }

    next();
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! verifying request ",
      error: error.message,
    });
  }
};

module.exports = {
  createSignature,
  verifyPublicAPISignature,
};
