import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    env: {
      NODE_ENV: "test",
      PORT: "5001",
      DATABASE_URL: "postgresql://test:test@127.0.0.1:5432/briefberry_test",
      REDIS_URL: "redis://127.0.0.1:6379",
      LOG_LEVEL: "silent",
    },
    clearMocks: true,
    restoreMocks: true,
  },
});
