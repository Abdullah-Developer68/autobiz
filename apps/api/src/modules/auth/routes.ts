// Auth module routes (GET /api/me; Better Auth owns /api/auth/*).
import { Router, type Router as ExpressRouter } from "express";
import { requireAuth } from "../../middleware/requireAuth";
import { getCurrentUserProfile } from "./service";

export const authRouter: ExpressRouter = Router();

authRouter.get("/me", requireAuth, async (req, res, next) => {
  try {
    const profile = await getCurrentUserProfile(req.auth!);
    res.json(profile);
  } catch (err) {
    next(err);
  }
});
