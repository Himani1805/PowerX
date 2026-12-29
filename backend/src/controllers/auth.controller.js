import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../utils/prisma.js';
import AppError from '../utils/AppError.js';
import { frontendUrl } from '../utils/origins.js';
import { sendPasswordResetEmail } from '../services/email.service.js';
import { isDemoAccount } from '../../prisma/seedData.js';

const MIN_PASSWORD_LENGTH = 6;

const generateToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1d' });

const normalizeEmail = (email) => (typeof email === 'string' ? email.toLowerCase().trim() : '');

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const publicUser = { id: true, name: true, email: true, role: true, createdAt: true };

/**
 * @desc Register a new user
 * @route POST /api/v1/auth/register
 * @access Public
 */
export const register = async (req, res, next) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const email = normalizeEmail(req.body.email);
  const { password } = req.body;

  if (!name || !email || typeof password !== 'string' || !password) {
    return next(new AppError('Please provide name, email, and password.', 400));
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return next(new AppError('Please provide a valid email address.', 400));
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return next(new AppError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`, 400));
  }

  try {
    const newUser = await prisma.user.create({
      data: {
        name,
        email,
        password: await bcrypt.hash(password, 10),
        role: 'SALES_EXECUTIVE',
      },
      select: publicUser,
    });

    res.status(201).json({
      status: 'success',
      message: 'User registered successfully',
      user: newUser,
      token: generateToken({ id: newUser.id, role: newUser.role }),
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return next(new AppError('User already exists with this email address.', 400));
    }
    next(error);
  }
};

/**
 * @desc Log in a user and return a JWT
 * @route POST /api/v1/auth/login
 * @access Public
 */
export const login = async (req, res, next) => {
  const email = normalizeEmail(req.body.email);
  const { password } = req.body;

  if (!email || typeof password !== 'string' || !password) {
    return next(new AppError('Please provide email and password.', 400));
  }

  try {
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return next(new AppError('Invalid credentials (email or password).', 401));
    }

    res.status(200).json({
      status: 'success',
      message: 'Login successful',
      token: generateToken({ id: user.id, role: user.role }),
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc Request password reset
 * @route POST /api/v1/auth/forgot-password
 * @access Public
 */
export const forgotPassword = async (req, res, next) => {
  const email = normalizeEmail(req.body.email);
  if (!email) {
    return next(new AppError('Please provide an email address.', 400));
  }
  if (isDemoAccount(email)) {
    return next(new AppError('Demo account passwords cannot be reset.', 400));
  }

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return next(new AppError('There is no user with that email address.', 404));
    }

    const resetToken = crypto.randomBytes(32).toString('hex');

    await prisma.user.update({
      where: { email },
      data: {
        resetPasswordToken: hashToken(resetToken),
        resetPasswordExpires: new Date(Date.now() + 10 * 60 * 1000),
      },
    });

    const sent = await sendPasswordResetEmail(user.email, `${frontendUrl}/reset-password/${resetToken}`);
    if (!sent) {
      return next(new AppError('Could not send the reset email right now. Please try again later.', 503));
    }

    res.status(200).json({ status: 'success', message: 'Token sent to email!' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc Reset password
 * @route PATCH /api/v1/auth/reset-password/:token
 * @access Public
 */
export const resetPassword = async (req, res, next) => {
  const { token } = req.params;
  const { password } = req.body;

  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    return next(new AppError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`, 400));
  }

  try {
    const user = await prisma.user.findFirst({
      where: {
        resetPasswordToken: hashToken(token),
        resetPasswordExpires: { gt: new Date() },
      },
    });

    if (!user) {
      return next(new AppError('Token is invalid or has expired.', 400));
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: await bcrypt.hash(password, 10),
        resetPasswordToken: null,
        resetPasswordExpires: null,
      },
    });

    res.status(200).json({
      status: 'success',
      message: 'Password updated successfully!',
      token: generateToken({ id: user.id, role: user.role }),
    });
  } catch (error) {
    next(error);
  }
};
