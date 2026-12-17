import { redisClient } from "./redis.js";

export const setCache = async (key, value, expiration = 3600) => {
  await redisClient.set(key, JSON.stringify(value), {
    EX: expiration,
  });
};

export const getCache = async (key) => {
  const value = await redisClient.get(key);

  if (!value) {
    return null;
  }

  return JSON.parse(value);
};

export const deleteCache = async (key) => {
  return redisClient.del(key);
};


export const clearCacheByPattern = async (pattern) => {
  let cursor = "0";
  let deletedCount = 0;

  do {
    const result = await redisClient.scan(cursor, {
      MATCH: pattern,
      COUNT: 100,
    });

    cursor = result.cursor;

    if (result.keys.length > 0) {
      deletedCount += await redisClient.del(result.keys);
    }
  } while (cursor !== "0");

  return deletedCount;
};

export const consumeRateLimit = async ({
  key,
  limit,
  windowSeconds,
  cooldownSeconds,
}) => {
  const script = `
    local count = redis.call("GET", KEYS[1])
    local cooldown = redis.call("TTL", KEYS[2])

    if cooldown > 0 then
      return {0, "cooldown", cooldown}
    end

    if count and tonumber(count) >= tonumber(ARGV[1]) then
      return {0, "limit", redis.call("TTL", KEYS[1])}
    end

    local current = redis.call("INCR", KEYS[1])

    if current == 1 then
      redis.call("EXPIRE", KEYS[1], ARGV[2])
    end

    redis.call("SET", KEYS[2], "1", "EX", ARGV[3])

    return {1, "allowed", 0}
  `;

  const result = await redisClient.eval(script, {
    keys: [`${key}:window`, `${key}:cooldown`],
    arguments: [String(limit), String(windowSeconds), String(cooldownSeconds)],
  });

  return {
    allowed: Number(result[0]) === 1,
    reason: result[1],
    retryAfter: Number(result[2]),
  };
};
