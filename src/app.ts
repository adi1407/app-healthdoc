import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { isProduction } from './config/env';
import { HttpError } from './errors/http-errors';
import authRoutes from './modules/auth/auth.routes';
import profileRoutes from './modules/profile/profile.routes';
import documentsRoutes from './modules/documents/documents.routes';
import accountRoutes from './modules/account/account.routes';

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware (simple version for production)
app.use((req: Request, _res: Response, next: NextFunction) => {
  if (!isProduction) {
    console.log(`${req.method} ${req.path}`);
  }
  next();
});

// Health check route
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// Root route
app.get('/', (_req: Request, res: Response) => {
  res.json({
    message: 'Express API Server',
    version: '1.0.0',
  });
});

// API routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/profile', profileRoutes);
app.use('/api/v1/documents', documentsRoutes);
app.use('/api/v1/account', accountRoutes);

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    error: 'Not Found',
    message: 'The requested resource was not found',
  });
});

// Error handling middleware
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Error:', err);
  
  const statusCode = err instanceof HttpError ? err.statusCode : 500;
  const message = isProduction && statusCode === 500 ? 'An error occurred' : err.message;
  
  res.status(statusCode).json({
    error: err instanceof HttpError ? err.name : 'Internal Server Error',
    message,
  });
});

export default app;