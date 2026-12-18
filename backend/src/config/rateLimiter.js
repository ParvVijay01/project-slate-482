// middlewares/rateLimiter.js

const { REDIS_CLIENT } = require("../config/redis.config");
const { TokenBucket } = require("./TokenBucket");
// const { TokenBucket } = require("../utils/tokenBucket");

const slow_limiters = new TokenBucket({
  redisClient: REDIS_CLIENT,

  capacity: 2,

  refillRate: 1,

  refillInterval: 1,
});

const common_limiter = new TokenBucket({
  redisClient: REDIS_CLIENT,

  capacity: 5,

  refillRate: 2,

  refillInterval: 1,
});

const limiter = new TokenBucket({
  redisClient: REDIS_CLIENT,

  capacity: 3,

  refillRate: 1,

  refillInterval: 1,
});

const leadLimiterBucket = new TokenBucket({
  redisClient: REDIS_CLIENT,

  capacity: 2,

  refillRate: 1,

  refillInterval: 2,
});

const free_limiter_bucket = new TokenBucket({
  redisClient: REDIS_CLIENT,

  capacity: 25,

  refillRate: 10,

  refillInterval: 1,
});

module.exports = {
  limiter,
  common_limiter,
  slow_limiters,
  leadLimiterBucket,
  free_limiter_bucket,
};
