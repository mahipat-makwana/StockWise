import registerBusiness from "../services/authService.js";
import loginUser from "../services/loginService.js";
import refreshAccessToken from "../services/refreshTokenService.js";
import logoutUser from "../services/logoutService.js";

async function register(req, res, next) {
  try {
    const { business, owner } = req.body;
    const result = await registerBusiness(business, owner);
    return res.status(201).json({
      success: true,
      message: "Business registered successfully",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const { accessToken, refreshToken, user } = await loginUser(
      email,
      password,
    );
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        accessToken,
        user,
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function refresh(req, res, next) {
  try {
    const refreshToken = req.cookies?.refreshToken;
    const accessToken = await refreshAccessToken(refreshToken);
    return res.status(200).json({
      success: true,
      message: "Access token refreshed",
      data: { accessToken },
    });
  } catch (error) {
    return next(error);
  }
}

async function logout(req, res, next) {
  try {
    const refreshToken = req.cookies?.refreshToken;
    await logoutUser(refreshToken);
  } catch (error) {
    return next(error);
  } finally {
    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    });
  }
  return res.status(200).json({
    success: true,
    message: "Logout successful",
  });
}

export { register, login, refresh, logout };
