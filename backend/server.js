const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { setIO } = require('./services/socketService');
const { razorpayWebhook } = require('./controllers/razorpayWebhookController');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');

const connectDB = require('./config/db');
const { apiLimiter } = require('./middleware/rateLimitMiddleware');
const { mongoSanitizeMiddleware } = require('./utils/sanitize');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const { seedCatalogData } = require('./utils/seedData');

const authRoutes = require('./routes/authRoutes');
const customerRoutes = require('./routes/customerRoutes');
const adminRoutes = require('./routes/adminRoutes');
const workerRoutes = require('./routes/workerRoutes');
const complaintRoutes = require('./routes/complaintRoutes');
const brandRoutes = require('./routes/brandRoutes');
const billRoutes = require('./routes/billRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

const app = express();
const httpServer = http.createServer(app);
const io = new Server(httpServer, { cors: { origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true } });
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = decoded;
    next();
  } catch (_error) { next(new Error('Invalid socket token')); }
});
io.on('connection', (socket) => {
  const userId = socket.user.id || socket.user._id;
  if (userId) socket.join(`user:${String(userId)}`);
  if (socket.user.role === 'admin') socket.join('role:admin');
});
setIO(io);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  })
);

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));

app.post('/api/webhooks/razorpay', express.raw({ type: 'application/json' }), razorpayWebhook);

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

app.use(mongoSanitizeMiddleware);
app.use('/api', apiLimiter);

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'CoolCare API is running.'
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/customer', customerRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/worker', workerRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/catalog', brandRoutes);
app.use('/api/bills', billRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/notifications', notificationRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

async function startServer() {
  await connectDB();
  await seedCatalogData();

  const server = httpServer.listen(PORT, () => {
    console.log(`CoolCare API server listening on port ${PORT}`);
  });

  return server;
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error('Failed to start CoolCare API:', error);
    process.exit(1);
  });
}

module.exports = { app, startServer, io };
