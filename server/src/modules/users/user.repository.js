import prisma from "../../config/prisma.js";

export const PUBLIC_USER_SELECT = {
  id: true,
  email: true,
  name: true,
  status: true,
  createdAt: true,
  updatedAt: true,
};

export function normalizeEmail(email) {
  if (typeof email !== "string") {
    return "";
  }
  return email.trim().toLowerCase();
}

export function serializeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name ?? null,
    status: user.status,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function createUser({ email, passwordHash, name = null }) {
  return prisma.user.create({
    data: {
      email: normalizeEmail(email),
      passwordHash,
      name: name ? name.trim() : null,
    },
    select: PUBLIC_USER_SELECT,
  });
}

// Internal auth lookup only — includes passwordHash. Never return directly to clients.
export async function findUserByEmailWithPassword(email) {
  return prisma.user.findUnique({
    where: {
      email: normalizeEmail(email),
    },
  });
}

export async function findUserByEmail(email) {
  return prisma.user.findUnique({
    where: {
      email: normalizeEmail(email),
    },
    select: PUBLIC_USER_SELECT,
  });
}

export async function findUserById(id) {
  return prisma.user.findUnique({
    where: { id },
    select: PUBLIC_USER_SELECT,
  });
}

export async function updateUserPassword(userId, passwordHash, tx = prisma) {
  return tx.user.update({
    where: { id: userId },
    data: { passwordHash },
    select: PUBLIC_USER_SELECT,
  });
}