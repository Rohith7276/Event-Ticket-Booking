import { z } from "zod";
import {
  getUserById,
  loginUser,
  registerUser,
} from "../services/authService.js";
import { AppError, parseSchema } from "../utils/errors.js";

const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  email: z.string().trim().email("Valid email is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required"),
  password: z.string().min(1, "Password is required"),
});

export async function register(req, res, next) {
  try {
    const input = parseSchema(registerSchema, req.body);
    const user = await registerUser(input);
    return res.status(201).json({ user });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const input = parseSchema(loginSchema, req.body);
    const result = await loginUser(input);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

export async function me(req, res, next) {
  try {
    const user = await getUserById(req.user.id);
    if (!user) {
      throw new AppError("User not found", 404);
    }
    return res.json({ user });
  } catch (err) {
    return next(err);
  }
}
