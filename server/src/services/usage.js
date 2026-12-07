import { prisma } from '../lib/prisma.js';
import { tooMany } from '../lib/errors.js';

export const dailyLimit = () => Number(process.env.DAILY_GENERATION_LIMIT || 20);

const sameUtcDay = (a, b) => a.toISOString().slice(0, 10) === b.toISOString().slice(0, 10);

/** Reset the counter if the last reset was on an earlier (UTC) day. */
async function resetIfNewDay(user) {
  const now = new Date();
  if (sameUtcDay(user.generationsResetAt, now)) return user;
  return prisma.user.update({
    where: { id: user.id },
    data: { generationsToday: 0, generationsResetAt: now },
  });
}

export async function getUsage(userId) {
  let user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  user = await resetIfNewDay(user);
  return { used: user.generationsToday, limit: dailyLimit() };
}

/** Atomically uses one generation from today's allowance, or throws 429. */
export async function consumeGeneration(userId) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  await resetIfNewDay(user);

  const { count } = await prisma.user.updateMany({
    where: { id: userId, generationsToday: { lt: dailyLimit() } },
    data: { generationsToday: { increment: 1 } },
  });
  if (count === 0) {
    throw tooMany(`You've used all ${dailyLimit()} generations for today. The limit resets at midnight UTC.`);
  }
}

/** Gives a generation back when the AI call failed before producing anything. */
export async function refundGeneration(userId) {
  await prisma.user.updateMany({
    where: { id: userId, generationsToday: { gt: 0 } },
    data: { generationsToday: { decrement: 1 } },
  });
}
