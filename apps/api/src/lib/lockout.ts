// FR1.2: an account is locked for 15 minutes after 5 failed sign-in attempts in a row.
// Counters live in Upstash Redis; tests (or a missing Redis config) use an in-memory map.
import { Redis } from "@upstash/redis";
import { env } from "../config/env";

export const MAX_FAILED_SIGN_INS = 5;
export const LOCKOUT_SECONDS = 15 * 60;

type CounterStore = {
  get(key: string): Promise<number>;
  increment(key: string, ttlSeconds: number): Promise<number>;
  clear(key: string): Promise<void>;
};

function memoryStore(): CounterStore {
  const counters = new Map<string, { count: number; expiresAt: number }>();
  const live = (key: string) => {
    const entry = counters.get(key);
    if (entry && entry.expiresAt <= Date.now()) counters.delete(key);
    return counters.get(key);
  };
  return {
    async get(key) {
      return live(key)?.count ?? 0;
    },
    async increment(key, ttlSeconds) {
      const entry = live(key) ?? { count: 0, expiresAt: Date.now() + ttlSeconds * 1000 };
      entry.count += 1;
      counters.set(key, entry);
      return entry.count;
    },
    async clear(key) {
      counters.delete(key);
    },
  };
}

function redisStore(redis: Redis): CounterStore {
  return {
    async get(key) {
      return Number((await redis.get<number>(key)) ?? 0);
    },
    async increment(key, ttlSeconds) {
      const count = await redis.incr(key);
      // The window starts at the first failure and is not extended by later ones.
      if (count === 1) await redis.expire(key, ttlSeconds);
      return count;
    },
    async clear(key) {
      await redis.del(key);
    },
  };
}

let store: CounterStore | null = null;

function getStore(): CounterStore {
  if (!store) {
    const useRedis =
      env.NODE_ENV !== "test" && env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN;
    store = useRedis
      ? redisStore(
          new Redis({ url: env.UPSTASH_REDIS_REST_URL!, token: env.UPSTASH_REDIS_REST_TOKEN! }),
        )
      : memoryStore();
  }
  return store;
}

const keyFor = (email: string) => `signin-failures:${email.trim().toLowerCase()}`;

export const signInLockout = {
  async isLocked(email: string): Promise<boolean> {
    return (await getStore().get(keyFor(email))) >= MAX_FAILED_SIGN_INS;
  },

  async recordFailure(email: string): Promise<void> {
    await getStore().increment(keyFor(email), LOCKOUT_SECONDS);
  },

  async reset(email: string): Promise<void> {
    await getStore().clear(keyFor(email));
  },
};
