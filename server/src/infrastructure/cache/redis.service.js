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
