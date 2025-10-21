import { z } from 'zod';
import mongoose from 'mongoose';

// Common validation schemas
export const objectIdSchema = z.string().refine(
  (val) => mongoose.Types.ObjectId.isValid(val),
  { message: 'Invalid ObjectId format' }
);

export const emailSchema = z.string()
  .min(1, 'Email is required')
  .email('Please provide a valid email address')
  .toLowerCase();

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character');

export const urlSchema = z.string().url();

export const phoneSchema = z.string().regex(
  /^\+?[1-9]\d{1,14}$/,
  'Invalid phone number format'
);

export const dateSchema = z.union([
  z.string().transform((str) => {
    const date = new Date(str);
    if (isNaN(date.getTime())) {
      throw new Error('Invalid date format. Please provide a valid date (e.g., YYYY-MM-DD, MM/DD/YYYY)');
    }
    // Check if date is reasonable (not too far in the past or future)
    const now = new Date();
    const minDate = new Date('1900-01-01');
    const maxDate = new Date(now.getFullYear() + 1, 11, 31);
    
    if (date < minDate || date > maxDate) {
      throw new Error('Date must be between 1900 and next year');
    }
    return date;
  }),
  z.date()
]);

// Sanitize input to prevent XSS
export const sanitizeString = (str: string): string => {
  return str
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
};

// Validate and parse JSON
export const parseJSON = <T>(str: string): T | null => {
  try {
    return JSON.parse(str) as T;
  } catch {
    return null;
  }
};
