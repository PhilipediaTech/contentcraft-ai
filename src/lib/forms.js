import { z } from "zod";
import { UserError } from "./limits";

export function parse(shape, values) {
  const result = z.object(shape).safeParse(values);
  if (result.success) return result.data;
  const fields = {};
  for (const issue of result.error.issues) fields[issue.path[0]] ??= issue.message;
  throw new UserError("Please check the form.", fields);
}

export const optional = (max) => z.string().trim().max(max, `Use ${max} characters or fewer.`).default("");
