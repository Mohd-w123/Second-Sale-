import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import connectDB from './config/db.js';
import errorHandler from './middleware/errorHandler.js';

import authRoutes from './routes/auth.routes.js';
import deviceRoutes from './routes/device.routes.js';
import orderRoutes from './routes/order.routes.js';
import userRoutes from './routes/user.routes.js';
import adminRoutes from './routes/admin.routes.js';
import partnerRoutes from './routes/partner.routes.js';
import pincodeRoutes from './routes/pincode.routes.js';
import siteSettingsRoutes from './routes/siteSettings.routes.js';
import categoryRoutes from './routes/category.routes.js';
import tvLeadRoutes from './routes/tvLead.routes.js';
import refurbishedRoutes from './routes/refurbished.routes.js';
import homepageRoutes from './routes/homepage.routes.js';
import customPageRoutes from './routes/customPage.routes.js';
import quizRoutes from './routes/quiz.routes.js';
import brandRoutes from './routes/brand.routes.js';
import repairRoutes from './routes/repair.routes.js';

const app = express();

// Connect to MongoDB
connectDB();

// Middleware
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:3000",
  ...(process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',').map((u) => u.trim()) : []),
  "https://second-sale.vercel.app",
  "https://secondsale.in",
  "https://www.secondsale.in",
  "http://secondsale.in",
  "http://www.secondsale.in",
].filter(Boolean);

app.use(cors({
  origin: function (origin, callback) {
    if (
      !origin ||
      allowedOrigins.includes(origin) ||
      /^https?:\/\/([a-z0-9-]+\.)?secondsale\.in(:\d+)?$/i.test(origin) ||
      /\.vercel\.app$/.test(origin) ||
      /^http:\/\/localhost:\d+$/.test(origin) ||
      /^http:\/\/127\.0\.0\.1:\d+$/.test(origin)
    ) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true,
}));

app.use(express.json());
app.use(cookieParser());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/devices', deviceRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/partners', partnerRoutes);
app.use('/api/pincodes', pincodeRoutes);
app.use('/api/site-settings', siteSettingsRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/tv-leads', tvLeadRoutes);
app.use('/api/refurbished', refurbishedRoutes);
app.use('/api/homepage', homepageRoutes);
app.use('/api/pages', customPageRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/brands', brandRoutes);
app.use('/api/repairs', repairRoutes);
app.use('/api/repair-orders', repairRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handler
app.use(errorHandler);

if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
}

export default app;

