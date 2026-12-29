import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth.routes.js';
import leadRoutes from './routes/lead.routes.js';
import activityRoutes from './routes/activity.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import { getAllActivities } from './controllers/activity.controller.js';
import { authenticate, authorize } from './middleware/auth.middleware.js';
import { errorHandler } from './middleware/error.middleware.js';
import { allowedOrigins } from './utils/origins.js';
import AppError from './utils/AppError.js';

const app = express();

// Render sits behind a proxy; needed for per-client rate limiting.
app.set('trust proxy', 1);

app.use(cors({
  origin: allowedOrigins,
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
  credentials: true,
  maxAge: 7200,
  optionsSuccessStatus: 200,
}));

app.use(helmet());

const createLimiter = (limit) => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { status: 'fail', message: 'Too many requests. Please try again in a few minutes.' },
});

app.use('/api', createLimiter(1000));
app.use('/api/v1/auth', createLimiter(60));

app.use(compression());
app.use(morgan('dev'));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use((req, res, next) => {
  req.body ??= {};
  next();
});

app.get('/', (req, res) => {
  res.status(200).json({
    message: 'PowerX CRM API is running!',
    version: '1.0.0',
    status: 'OK',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/leads', leadRoutes);
app.use('/api/v1/leads/:leadId/activities', activityRoutes);
app.get('/api/v1/activities', authenticate, authorize(['ADMIN', 'MANAGER', 'SALES_EXECUTIVE']), getAllActivities);
app.use('/api/v1/dashboard', dashboardRoutes);

app.use((req, res, next) => {
  next(new AppError(`Not Found - ${req.originalUrl}`, 404));
});

app.use(errorHandler);

export default app;
