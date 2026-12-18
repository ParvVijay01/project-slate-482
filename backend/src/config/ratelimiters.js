const {
  limiter,
  common_limiter,
  slow_limiters,
  leadLimiterBucket,
  free_limiter_bucket,
} = require("./rateLimiter");

const loginLimiter = async (req, res, next) => {
  const key = `login:${req.ip}`;

  const result = await limiter.allow(key);

  if (!result.allowed) {
    return res.status(429).json({
      success: false,
      message: "Too many requests",
    });
  }

  next();
};

const basicLimiter = async (req, res, next) => {
  const key = `basic:${req.ip}`;

  const result = await common_limiter.allow(key);
  // console.log(result);

  if (!result.allowed) {
    return res.status(429).json({
      success: false,
      message: "Too many requests",
    });
  }

  next();
};

const slowLimiter = async (req, res, next) => {
  const key = `slow:${req.ip}`;

  const result = await slow_limiters.allow(key);
  // console.log(result);

  if (!result.allowed) {
    return res.status(429).json({
      success: false,
      message: "Too many requests",
    });
  }

  next();
};

const leadLimiter = async (req, res, next) => {
  const key = `lead:${req.ip}`;

  const result = await leadLimiterBucket.allow(key);

  if (!result.allowed) {
    return res.status(429).json({
      success: false,
      message: "Too many requests",
    });
  }

  next();
};

const bulkLimiter = async (req, res, next) => {
  const key = `bulk:${req.ip}`;

  const result = await free_limiter_bucket.allow(key);

  if (!result.allowed) {
    return res.status(429).json({
      success: false,
      message: "Too many requests",
    });
  }

  next();
};

module.exports = {
  loginLimiter,
  basicLimiter,
  slowLimiter,
  leadLimiter,
  bulkLimiter,
};
