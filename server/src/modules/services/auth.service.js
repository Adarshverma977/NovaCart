import User from "../models/user.model.js";
import AppError from "../../shared/errors/AppError.js";
import { hashPassword, comparePassword } from "../../shared/utils/password.util.js";

export const registerUser = async (userData) => {
  const { name, email, password } = userData;

  const normalizedEmail = email.toLowerCase().trim();

  const existingUser = await User.findOne({
    email: normalizedEmail,
  });

  if (existingUser) {
    throw new AppError("Email is already registered", 409);
  }

  const hashedPassword = await hashPassword(password);

  const user = await User.create({
    name,
    email: normalizedEmail,
    password: hashedPassword,
  });

  const userObject = user.toObject();
  delete userObject.password;

  return userObject;
};


export const loginUser = async (loginData) => {
  const { email, password } = loginData;

  const normalizedEmail = email.toLowerCase().trim();

  const user = await User.findOne({
    email: normalizedEmail
  }).select("+password");

  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  const isPasswordValid = await comparePassword(
    password,
    user.password
  );

  if (!isPasswordValid) {
    throw new AppError("Invalid email or password", 401);
  }

  const userObject = user.toObject();
  delete userObject.password;

  return userObject;
};

