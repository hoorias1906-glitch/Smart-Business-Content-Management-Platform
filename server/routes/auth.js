import express from 'express';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import User from '../models/User.js';
import { generateToken, generateTempTwoFactorToken, protect } from '../middleware/auth.js';
import {
  generateTwoFactorSecret,
  verifyTOTP,
  buildOtpAuthUri,
  generateBackupCodes,
  hashBackupCode,
} from '../utils/twoFactor.js';

const router = express.Router();

const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array(),
    });
  }
  next();
};

// @POST /api/auth/register
router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
    body('email').trim().isEmail().withMessage('Please enter a valid email').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('role').optional().isIn(['admin', 'manager', 'editor']).withMessage('Invalid role'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { name, email, password, role } = req.body;
      const normalizedEmail = email.toLowerCase();
      const existing = await User.findOne({ email: normalizedEmail });
      if (existing) {
        return res.status(400).json({ success: false, message: 'Email already registered' });
      }
      const user = await User.create({
        name,
        email: normalizedEmail,
        password,
        role: role || 'editor',
      });
      const token = generateToken(user._id);
      res.status(201).json({
        success: true,
        message: 'Registration successful',
        data: { user, token },
      });
    } catch (err) {
      next(err);
    }
  }
);

// @POST /api/auth/login
router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { email, password } = req.body;
      const user = await User.findOne({ email: email.toLowerCase().trim() });
      if (!user) {
        return res.status(401).json({ success: false, message: 'Invalid email or password' });
      }
      const isMatch = await user.matchPassword(password);
      if (!isMatch) {
        return res.status(401).json({ success: false, message: 'Invalid email or password' });
      }
      if (!user.isActive) {
        return res.status(401).json({ success: false, message: 'Account deactivated. Contact admin.' });
      }
      if (user.twoFactorEnabled) {
        const tempToken = generateTempTwoFactorToken(user._id);
        return res.json({
          success: true,
          requiresTwoFactor: true,
          message: 'Two-factor authentication required',
          data: { tempToken, user },
        });
      }
      const token = generateToken(user._id);
      res.json({
        success: true,
        requiresTwoFactor: false,
        message: 'Login successful',
        data: { user, token },
      });
    } catch (err) {
      next(err);
    }
  }
);

// @GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  res.json({ success: true, data: { user: req.user } });
});

// @PUT /api/auth/profile
router.put(
  '/profile',
  protect,
  [
    body('name').optional().trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
    body('avatar').optional().isString().withMessage('Avatar must be a string URL'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const updates = {};
      if (req.body.name !== undefined) updates.name = req.body.name;
      if (req.body.avatar !== undefined) updates.avatar = req.body.avatar;

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ success: false, message: 'No valid profile fields provided' });
      }

      const user = await User.findByIdAndUpdate(req.user._id, updates, {
        new: true,
        runValidators: true,
      });
      res.json({ success: true, message: 'Profile updated', data: { user } });
    } catch (err) {
      next(err);
    }
  }
);

// @PUT /api/auth/change-password
router.put(
  '/change-password',
  protect,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { currentPassword, newPassword } = req.body;
      const user = await User.findById(req.user._id);
      const isMatch = await user.matchPassword(currentPassword);
      if (!isMatch) {
        return res.status(400).json({ success: false, message: 'Current password is incorrect' });
      }
      user.password = newPassword;
      await user.save();
      res.json({ success: true, message: 'Password changed successfully' });
    } catch (err) {
      next(err);
    }
  }
);

// @POST /api/auth/2fa/setup - Generate TOTP secret and otpauth URI
router.post('/2fa/setup', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    if (user.twoFactorEnabled) {
      return res.status(400).json({ success: false, message: '2FA is already enabled on this account' });
    }

    const secret = generateTwoFactorSecret();
    user.twoFactorSecret = secret;
    await user.save();

    const otpauthUrl = buildOtpAuthUri(user.email, secret, 'SBCMP');
    res.json({
      success: true,
      message: '2FA secret generated. Scan or enter the secret in your authenticator app and verify with a 6-digit code.',
      data: { secret, otpauthUrl },
    });
  } catch (err) {
    next(err);
  }
});

// @POST /api/auth/2fa/enable - Verify TOTP code and enable 2FA
router.post(
  '/2fa/enable',
  protect,
  [body('code').trim().matches(/^\d{6}$/).withMessage('A valid 6-digit 2FA code is required')],
  handleValidation,
  async (req, res, next) => {
    try {
      const user = await User.findById(req.user._id);
      if (!user || !user.twoFactorSecret) {
        return res.status(400).json({ success: false, message: 'Please run 2FA setup first' });
      }
      if (user.twoFactorEnabled) {
        return res.status(400).json({ success: false, message: '2FA is already enabled' });
      }

      const valid = verifyTOTP(user.twoFactorSecret, req.body.code);
      if (!valid) {
        return res.status(400).json({ success: false, message: 'Invalid or expired 2FA code' });
      }

      const { plainCodes, hashedCodes } = generateBackupCodes(6);
      user.twoFactorEnabled = true;
      user.twoFactorBackupCodes = hashedCodes;
      await user.save();

      res.json({
        success: true,
        message: 'Two-factor authentication enabled successfully',
        data: { user, backupCodes: plainCodes },
      });
    } catch (err) {
      next(err);
    }
  }
);

// @POST /api/auth/2fa/verify-login - Complete login using TOTP code or backup code
router.post(
  '/2fa/verify-login',
  [
    body('tempToken').notEmpty().withMessage('Temporary 2FA token is required'),
    body('code').trim().notEmpty().withMessage('Verification code is required'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { tempToken, code } = req.body;
      let decoded;
      try {
        decoded = jwt.verify(tempToken, process.env.JWT_SECRET);
      } catch {
        return res.status(401).json({ success: false, message: '2FA session expired or invalid. Please log in again.' });
      }

      if (!decoded.twoFactorPending) {
        return res.status(401).json({ success: false, message: 'Invalid 2FA token type' });
      }

      const user = await User.findById(decoded.id);
      if (!user || !user.isActive || !user.twoFactorEnabled) {
        return res.status(401).json({ success: false, message: 'Invalid 2FA user state' });
      }

      const isTotpValid = verifyTOTP(user.twoFactorSecret, code);
      let isBackupValid = false;

      if (!isTotpValid) {
        const hashed = hashBackupCode(code);
        const matchIdx = user.twoFactorBackupCodes.indexOf(hashed);
        if (matchIdx !== -1) {
          isBackupValid = true;
          user.twoFactorBackupCodes.splice(matchIdx, 1);
          await user.save();
        }
      }

      if (!isTotpValid && !isBackupValid) {
        return res.status(401).json({ success: false, message: 'Invalid 2FA verification code' });
      }

      const token = generateToken(user._id);
      res.json({
        success: true,
        message: '2FA verification successful',
        data: { user, token },
      });
    } catch (err) {
      next(err);
    }
  }
);

// @POST /api/auth/2fa/disable - Disable 2FA after confirming password
router.post(
  '/2fa/disable',
  protect,
  [body('password').notEmpty().withMessage('Password is required to disable 2FA')],
  handleValidation,
  async (req, res, next) => {
    try {
      const user = await User.findById(req.user._id);
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }
      const isMatch = await user.matchPassword(req.body.password);
      if (!isMatch) {
        return res.status(400).json({ success: false, message: 'Incorrect password' });
      }

      user.twoFactorEnabled = false;
      user.twoFactorSecret = '';
      user.twoFactorBackupCodes = [];
      await user.save();

      res.json({
        success: true,
        message: 'Two-factor authentication disabled',
        data: { user },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;

