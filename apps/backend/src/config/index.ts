export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  host: process.env.HOST || '0.0.0.0',
  nodeEnv: process.env.NODE_ENV || 'development',

  database: {
    connectionString:
      process.env.DATABASE_URL ||
      'postgresql://postgres:postgres@localhost:5432/eventplatform',
    poolSize: parseInt(process.env.DB_POOL_SIZE || '10', 10),
  },

  worker: {
    concurrency: parseInt(process.env.WORKER_CONCURRENCY || '5', 10),
    pollInterval: parseInt(process.env.WORKER_POLL_INTERVAL || '1000', 10),
  },

  rules: {
    defaultTimeout: parseInt(process.env.RULE_DEFAULT_TIMEOUT || '5000', 10),
  },
} as const;
