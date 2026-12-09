import { Response, NextFunction } from "express";
import prisma from "../lib/prisma";
import { isAdminUser } from "../lib/admin";
import { AuthRequest } from "./auth";

export async function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { email: true, role: true },
    });

    if (!isAdminUser(user)) {
      return res.status(403).json({ error: "Forbidden" });
    }

    next();
  } catch (err) {
    res.status(500).json({ error: "Something went wrong" });
  }
}
