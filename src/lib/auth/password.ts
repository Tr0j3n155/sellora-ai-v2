import bcrypt from "bcryptjs";

const ROUNDS = 12;

export const hashPassword = async (password: string): Promise<string> => {
  if (password.length < 8) throw new Error("Password must be at least 8 characters");
  return bcrypt.hash(password, ROUNDS);
};

export const verifyPassword = async (password: string, hash: string | null): Promise<boolean> => {
  if (!hash) return false;
  return bcrypt.compare(password, hash);
};
