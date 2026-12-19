import mongoose from 'mongoose';
import app from './app.js';
import cacheService from './config/redis.js';

const PORT = process.env.PORT || 5001;
const MONGO_URI = process.env.MONGO_URI;

const connectWithRetry = async () => {
  if (!MONGO_URI) {
    console.error('❌ MONGO_URI is missing in environment variables.');
    return false;
  }
  const maxRetries = 5;
  for (let i = 1; i <= maxRetries; i++) {
    try {
      await mongoose.connect(MONGO_URI, {
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000,
        family: 4, // Force IPv4 to avoid DNS issues on Windows
      });
      console.log('✅ Connected to MongoDB Atlas');
      return true;
    } catch (err) {
      console.error(`❌ MongoDB attempt ${i}/${maxRetries}: ${err.message}`);
      if (i < maxRetries) {
        console.log('⏳ Retrying in 3 seconds...');
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
  }
  return false;
};

// Start server regardless of MongoDB (shows 503 in API if DB not connected)
const server = app.listen(PORT, async () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  const connected = await connectWithRetry();
  if (!connected) {
    console.error('❌ Could not connect to MongoDB after retries. API will return 503.');
  }
});

const shutdown = async (signal) => {
  console.log(`\n🛑 Received ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    await cacheService.quit();
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
    process.exit(0);
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
