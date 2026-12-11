import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../config/db.js";
import { getJwtSecret } from "../middleware/authMiddleware.js";

const SALT_ROUNDS = 10;

export class AuthError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
}

export async function registerUser({ name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await pool.query(
    "SELECT id FROM users WHERE email = $1",
    [normalizedEmail]
  );
  if (existing.rows.length > 0) {
    throw new AuthError("Email is already registered", 409);
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const result = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'USER')
     RETURNING id, name, email, role, created_at`,
    [name.trim(), normalizedEmail, passwordHash]
  );

  return result.rows[0];
}

export async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  const result = await pool.query(
    "SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = $1",
    [normalizedEmail]
  );
  if (result.rows.length === 0) {
    throw new AuthError("Invalid email or password", 401);
  }

  const userRow = result.rows[0];
  const isMatch = await bcrypt.compare(password, userRow.password_hash);
  if (!isMatch) {
    throw new AuthError("Invalid email or password", 401);
  }

  const token = jwt.sign(
    { sub: userRow.id, email: userRow.email, role: userRow.role },
    getJwtSecret(),
    { expiresIn: "7d" }
  );

  const { password_hash: _ignored, ...user } = userRow;
  return { token, user };
}

export async function getUserById(id) {
  const result = await pool.query(
    "SELECT id, name, email, role, created_at FROM users WHERE id = $1",
    [id]
  );
  return result.rows[0] || null;
}
