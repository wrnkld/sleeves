import { z } from "zod";

/**
 * Centralized validation schemas for user inputs.
 * 
 * These schemas enforce length limits and format requirements
 * to prevent data integrity issues and potential injection attacks.
 * 
 * All validation is done client-side for UX and should be complemented
 * by RLS policies and database constraints for security.
 */

// Profile validation
export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters")
  .max(30, "Username must be less than 30 characters")
  .regex(/^[a-zA-Z0-9_-]+$/, "Username can only contain letters, numbers, underscores, and hyphens");

export const profileNameSchema = z
  .string()
  .trim()
  .max(50, "Name must be less than 50 characters")
  .optional()
  .transform(val => val || null);

export const bioSchema = z
  .string()
  .trim()
  .max(500, "Bio must be less than 500 characters")
  .optional()
  .transform(val => val || null);

export const profileSchema = z.object({
  username: usernameSchema,
  first_name: profileNameSchema,
  last_name: profileNameSchema,
  bio: bioSchema,
});

// Review validation
export const ratingSchema = z
  .number()
  .min(0.5, "Rating must be at least 0.5")
  .max(5, "Rating must be at most 5")
  .multipleOf(0.5, "Rating must be in 0.5 increments");

export const reviewBodySchema = z
  .string()
  .trim()
  .max(5000, "Review must be less than 5000 characters")
  .optional()
  .transform(val => val || null);

export const reviewSchema = z.object({
  rating: ratingSchema,
  body: reviewBodySchema,
});

// List validation
export const listTitleSchema = z
  .string()
  .trim()
  .min(1, "Title cannot be empty")
  .max(100, "Title must be less than 100 characters");

export const listDescriptionSchema = z
  .string()
  .trim()
  .max(500, "Description must be less than 500 characters")
  .optional()
  .transform(val => val || null);

export const listSchema = z.object({
  title: listTitleSchema,
  description: listDescriptionSchema,
});

// URL validation (for avatars and artwork)
export const httpsUrlSchema = z
  .string()
  .trim()
  .refine(
    (url) => !url || url.startsWith("https://"),
    "URL must use HTTPS"
  )
  .optional()
  .nullable();

export type ValidationSuccess<T> = { success: true; data: T };
export type ValidationError = { success: false; error: string };
export type ValidationResult<T> = ValidationSuccess<T> | ValidationError;

/**
 * Type guard to check if validation failed
 */
export function isValidationError<T>(result: ValidationResult<T>): result is ValidationError {
  return !result.success;
}

/**
 * Validates data against a schema and returns the result.
 * Returns { success: true, data } or { success: false, error }
 */
export function validateInput<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): ValidationResult<T> {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data } as ValidationSuccess<T>;
  }
  return { success: false, error: result.error.errors[0]?.message || "Invalid input" } as ValidationError;
}
