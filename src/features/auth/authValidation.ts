import { z } from "zod";

const emailSchema = z.string().email("Please enter a valid email address");

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters")
  .refine((password) => /[a-z]/.test(password), "Password must contain at least one lowercase letter")
  .refine((password) => /[A-Z]/.test(password), "Password must contain at least one uppercase letter")
  .refine((password) => /[0-9]/.test(password), "Password must contain at least one number")
  .refine(
    (password) => /[^a-zA-Z0-9]/.test(password),
    "Password must contain at least one special character",
  );

const commonPasswords = new Set([
  "password",
  "password1",
  "password123",
  "123456",
  "12345678",
  "qwerty",
  "welcome",
  "admin",
  "letmein",
  "monkey",
  "dragon",
  "master",
  "iloveyou",
  "trustno1",
  "sunshine",
  "princess",
]);

function firstIssueMessage(result: z.SafeParseReturnType<string, string>): string | null {
  return result.success ? null : result.error.issues[0]?.message ?? null;
}

export function validateEmail(email: string): string | null {
  return firstIssueMessage(emailSchema.safeParse(email));
}

export function validatePassword(password: string): string | null {
  if (commonPasswords.has(password.toLowerCase())) {
    return "This password is too common. Please choose a stronger password.";
  }

  return firstIssueMessage(passwordSchema.safeParse(password));
}
