import { isId, prisma } from "./db";
import { UserError } from "./limits";

export async function ownProject(user, id) {
  if (!id) return null;
  if (!isId(id) || !(await prisma.project.findFirst({ where: { id, userId: user.id } }))) throw new UserError("That project is not there any more.");
  return id;
}
