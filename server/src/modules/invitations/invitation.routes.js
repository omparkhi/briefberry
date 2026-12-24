import { Router } from "express";
import { z } from "zod";
import { AppError } from "../../middleware/errorHandler.js";
import { requireAuth } from "../auth/auth.middleware.js";
import { acceptInvitation } from "./invitation.service.js";

const router = Router();

const acceptInvitationSchema = z.object({
  token: z.string().trim().min(16, "Invitation token is required"),
});

router.post("/accept", requireAuth, async (req, res, next) => {
  try {
    const parsed = acceptInvitationSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return next(
        new AppError(
          parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
          400,
          "VALIDATION_ERROR"
        )
      );
    }

    const result = await acceptInvitation({
      token: parsed.data.token,
      user: req.user,
      requestId: req.id,
      ipAddress: req.ip,
    });

    return res.status(200).json({
      success: true,
      organization: result.organization,
      membership: result.membership,
      invitation: result.invitation,
      requestId: req.id,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
