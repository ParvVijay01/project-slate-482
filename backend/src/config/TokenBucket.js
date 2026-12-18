// utils/tokenBucket.js

class TokenBucket {
  constructor({ redisClient, capacity, refillRate, refillInterval }) {
    this.redis = redisClient;
    this.capacity = capacity;
    this.refillRate = refillRate;
    this.refillInterval = refillInterval;
  }

  async allow(key) {
    const now = Date.now();

    const bucket = await this.redis.get(key);

    let tokens;
    let lastRefill;

    if (!bucket) {
      tokens = this.capacity;
      lastRefill = now;
    } else {
      const data = JSON.parse(bucket);

      tokens = data.tokens;
      lastRefill = data.lastRefill;
    }

    const elapsedSeconds = (now - lastRefill) / 1000;

    const refillTokens =
      Math.floor(elapsedSeconds / this.refillInterval) * this.refillRate;

    tokens = Math.min(this.capacity, tokens + refillTokens);

    if (refillTokens > 0) {
      lastRefill = now;
    }

    if (tokens <= 0) {
      await this.redis.set(
        key,
        JSON.stringify({
          tokens,
          lastRefill,
        }),
        {
          EX: 3600,
        },
      );

      return {
        allowed: false,
        remaining: 0,
      };
    }

    tokens--;

    await this.redis.set(
      key,
      JSON.stringify({
        tokens,
        lastRefill,
      }),
      {
        EX: 3600,
      },
    );

    return {
      allowed: true,
      remaining: tokens,
    };
  }
}

module.exports = { TokenBucket };
