import { registerUser } from "../services/auth.service.js";
import { sendSuccess } from "../../shared/utils/response.util.js";

export const register = async (req, res) => {
  const user = await registerUser(req.validated.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: "Account registered successfully",
    data: { user },
  });
};
