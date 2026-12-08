import { prisma } from "./db";
import { UserError } from "./limits";
import { PLANS, thisMonth } from "./plans";

const oid = (id) => ({ $oid: id });

/**
 * Takes credits in single database steps: two clicks at once can't spend the
 * same credit twice.
 */
export async function takeCredits(user, cost) {
  const month = thisMonth();
  const total = (PLANS[user.plan] ?? PLANS.free).credits;
  await prisma.$runCommandRaw({
    findAndModify: "User",
    query: { _id: oid(user.id), usageMonth: { $ne: month } },
    update: { $set: { usageMonth: month, creditsUsed: 0 } },
  });
  const result = await prisma.$runCommandRaw({
    findAndModify: "User",
    query: { _id: oid(user.id), usageMonth: month, creditsUsed: { $lte: total - cost } },
    update: { $inc: { creditsUsed: cost } },
  });
  if (!result.value) throw new UserError(`You don’t have enough credits left for this. It needs ${cost}.`);
}

export async function returnCredits(user, cost) {
  await prisma.$runCommandRaw({
    findAndModify: "User",
    query: { _id: oid(user.id), usageMonth: thisMonth(), creditsUsed: { $gte: cost } },
    update: { $inc: { creditsUsed: -cost } },
  });
}
