import Razorpay from "razorpay";
import { env } from "./env.js";
import AppError from "../shared/errors/AppError.js";

let razorpayInstance;

const getRazorpay = () => {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    throw new AppError("Payment gateway is not configured", 503);
  }

  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET,
    });
  }

  return razorpayInstance;
};

export default getRazorpay;
