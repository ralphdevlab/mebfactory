import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import prisma from "../lib/prisma";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { isAdminUser, isReservedEmail } from "../lib/admin";

const router = Router();

const USER_SELECT = { id: true, email: true, firstName: true, lastName: true, role: true, createdAt: true } as const;

// The shape every auth endpoint returns: never the password hash, always the
// computed isAdmin flag so the frontend doesn't need its own admin rules.
function publicUser(user: {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
  createdAt: Date;
}) {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    createdAt: user.createdAt,
    isAdmin: isAdminUser(user),
  };
}

function signToken(userId: string) {
  return jwt.sign({ userId }, process.env.JWT_SECRET as string, { expiresIn: "7d" });
}

router.post("/register", async (req, res) => {
  try {
    const { email, password, firstName, lastName } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    // Generic on purpose: don't reveal that the domain is reserved.
    if (isReservedEmail(String(email))) {
      return res.status(400).json({ error: "Unable to create an account with this email" });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: "Email already in use" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: { email, password: hashedPassword, firstName, lastName },
    });

    const token = signToken(user.id);

    res.status(201).json({
      token,
      user: publicUser(user),
    });
  } catch (err) {
    res.status(500).json({ error: "Something went wrong" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = signToken(user.id);

    res.json({
      token,
      user: publicUser(user),
    });
  } catch (err) {
    res.status(500).json({ error: "Something went wrong" });
  }
});

router.get("/me", requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: USER_SELECT,
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(publicUser(user));
  } catch (err) {
    res.status(500).json({ error: "Something went wrong" });
  }
});

router.patch("/me", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { firstName, lastName } = req.body;

    const user = await prisma.user.update({
      where: { id: req.userId },
      data: { firstName, lastName },
      select: USER_SELECT,
    });

    res.json(publicUser(user));
  } catch (err) {
    res.status(500).json({ error: "Something went wrong" });
  }
});

export default router;
