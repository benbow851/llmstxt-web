// Production configuration
module.exports = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // CORS settings for production
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    credentials: true
  },
  
  // Request timeout settings
  requestTimeout: 10000,
  
  // Concurrency settings
  defaultConcurrency: 5,
  maxConcurrency: 10
};
