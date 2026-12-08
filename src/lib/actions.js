"use server";

import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isId, prisma } from "./db";
import { returnCredits, takeCredits } from "./credits";
import { UserError, clientIp, limit } from "./limits";
import { PLANS, TONES, TYPES } from "./plans";
import { addSampleData } from "./sample-data";
import { endSession, requireUser, startSession } from "./session";
import { titleFor, write } from "./writer";

const ROUNDS = 12;
const name = z.string().trim().min(1, "Enter your name.").max(80);
const email = z.string().trim().toLowerCase().max(200).pipe(z.email("Enter a valid email address."));
// bcrypt only reads the first 72 bytes.
const password = z.string().min(8, "Use at least 8 characters.").refine((value) => Buffer.byteLength(value) <= 72, "Use 72 characters or fewer.");
const anyPassword = z.string().min(1, "Enter your password.").max(200);

function parse(shape, form) {
  const result = z.object(shape).safeParse(Object.fromEntries(form));
  if (result.success) return result.data;
  const fields = {};
  for (const issue of result.error.issues) fields[issue.path[0]] ??= issue.message;
  throw new UserError("Please check the form.", fields);
}

/** Turns expected problems into messages and hides the details of the rest. */
async function attempt(work) {
  try {
    return (await work()) ?? { ok: true };
  } catch (error) {
    if (error.digest?.startsWith?.("NEXT_")) throw error;
    if (error instanceof UserError) return { error: error.message, fields: error.fields };
    console.error(error);
    return { error: "Something went wrong. Please try again in a minute." };
  }
}

// ---------- Accounts ----------

export async function signUp(form) {
  const result = await attempt(async () => {
    const data = parse({ name, email, password }, form);
    await limit(`sign-up:${await clientIp()}`, 10, 60);
    const taken = new UserError("There is already an account with this email.", { email: "There is already an account with this email." });
    if (await prisma.user.findUnique({ where: { email: data.email } })) throw taken;
    const passwordHash = await bcrypt.hash(data.password, ROUNDS);
    const user = await prisma.user.create({ data: { name: data.name, email: data.email, passwordHash } }).catch((error) => {
      throw error.code === "P2002" ? taken : error;
    });
    await startSession(user.id);
  });
  return result.ok ? redirect("/app") : result;
}

let dummyHash;
export async function signIn(form) {
  const result = await attempt(async () => {
    const data = parse({ email, password: anyPassword }, form);
    await limit(`sign-in:${await clientIp()}`, 30, 15);
    await limit(`sign-in:${data.email}`, 10, 15);
    const user = await prisma.user.findUnique({ where: { email: data.email } });
    // An unknown email takes as long as a wrong password, so emails can't be guessed.
    dummyHash ??= await bcrypt.hash(crypto.randomUUID(), ROUNDS);
    const right = await bcrypt.compare(data.password, user?.passwordHash ?? dummyHash);
    if (!user || !right) throw new UserError("The email or password is wrong.");
    await startSession(user.id);
  });
  return result.ok ? redirect("/app") : result;
}

// Each visitor gets their own demo account, deleted after a day.
export async function startDemo() {
  const result = await attempt(async () => {
    await limit(`demo:${await clientIp()}`, 10, 60);
    const user = await prisma.user.create({
      data: { name: "Sam Taylor", email: `demo-${crypto.randomUUID()}@example.com`, passwordHash: "!", demoUntil: new Date(Date.now() + 86_400_000) },
    });
    await addSampleData(user.id);
    await startSession(user.id);
  });
  return result.ok ? redirect("/app") : result;
}

export async function signOut() {
  await endSession();
  redirect("/");
}

export async function saveProfile(form) {
  const user = await requireUser();
  return attempt(async () => {
    await prisma.user.update({ where: { id: user.id }, data: parse({ name }, form) });
    revalidatePath("/app", "layout");
    return { ok: true, message: "Saved" };
  });
}

async function checkPassword(user, value) {
  await limit(`password:${user.id}`, 10, 15);
  if (!(await bcrypt.compare(value, user.passwordHash))) throw new UserError("Please check the form.", { current: "This password is wrong." });
}

export async function changePassword(form) {
  const user = await requireUser();
  return attempt(async () => {
    if (user.demoUntil) throw new UserError("The demo account has no password.");
    const data = parse({ current: anyPassword, password }, form);
    await checkPassword(user, data.current);
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(data.password, ROUNDS) } });
    await prisma.session.deleteMany({ where: { userId: user.id } });
    await startSession(user.id);
    return { ok: true, message: "Password changed" };
  });
}

export async function deleteAccount(form) {
  const user = await requireUser();
  const result = await attempt(async () => {
    if (!user.demoUntil) await checkPassword(user, parse({ current: anyPassword }, form).current);
    await endSession();
    await prisma.user.delete({ where: { id: user.id } });
  });
  return result.ok ? redirect("/") : result;
}

export async function changePlan(form) {
  const user = await requireUser();
  return attempt(async () => {
    const { plan } = parse({ plan: z.enum(Object.keys(PLANS)) }, form);
    await prisma.user.update({ where: { id: user.id }, data: { plan } });
    revalidatePath("/app", "layout");
    return { ok: true, message: `You are on the ${PLANS[plan].name} plan` };
  });
}

// ---------- Writing ----------

const optional = (max) => z.string().trim().max(max, `Use ${max} characters or fewer.`).default("");

async function ownProject(user, id) {
  if (!id) return null;
  if (!isId(id) || !(await prisma.project.findFirst({ where: { id, userId: user.id } }))) throw new UserError("That project is not there any more.");
  return id;
}

export async function createDraft(form) {
  const user = await requireUser();
  let id;
  const result = await attempt(async () => {
    const data = parse({
      type: z.enum(Object.keys(TYPES)),
      topic: z.string().trim().min(3, "Say what it should be about.").max(200, "Use 200 characters or fewer."),
      audience: optional(100),
      tone: z.enum(TONES),
      points: optional(1000),
      projectId: optional(24),
    }, form);
    const projectId = await ownProject(user, data.projectId);
    await limit(`write:${user.id}`, 10, 1);
    const cost = TYPES[data.type].credits;
    await takeCredits(user, cost);
    try {
      const points = data.points.split("\n").map((line) => line.replace(/^\s*[-•*]\s*/, "").trim()).filter(Boolean).slice(0, 8);
      const { body, source } = await write({ type: data.type, topic: data.topic, audience: data.audience, tone: data.tone, points });
      const saved = await prisma.content.create({
        data: { userId: user.id, projectId, type: data.type, title: titleFor(data.type, body, data.topic), brief: data.topic, body, source, credits: cost },
      });
      id = saved.id;
    } catch (error) {
      await returnCredits(user, cost);
      throw error;
    }
    revalidatePath("/app", "layout");
  });
  return id ? redirect(`/app/library/${id}`) : result;
}

async function change(id, data) {
  const user = await requireUser();
  return attempt(async () => {
    if (!isId(id)) throw new UserError("That draft is not there any more.");
    const values = await data(user);
    const { count } = await prisma.content.updateMany({ where: { id, userId: user.id }, data: values });
    if (!count) throw new UserError("That draft is not there any more.");
    revalidatePath("/app", "layout");
    return { ok: true, message: "Saved" };
  });
}

export async function saveDraft(id, form) {
  return change(id, async (user) => {
    const data = parse({
      title: z.string().trim().min(1, "Enter a title.").max(120, "Use 120 characters or fewer."),
      body: z.string().min(1, "The draft is empty.").max(20_000, "This draft is too long."),
      projectId: optional(24),
    }, form);
    return { ...data, projectId: await ownProject(user, data.projectId) };
  });
}

export async function setFavourite(id, favourite) {
  return change(id, async () => ({ favourite: favourite === true }));
}

export async function deleteDraft(id) {
  const user = await requireUser();
  const result = await attempt(async () => {
    if (isId(id)) await prisma.content.deleteMany({ where: { id, userId: user.id } });
    revalidatePath("/app", "layout");
  });
  return result.ok ? redirect("/app/library") : result;
}

// ---------- Projects ----------

const projectName = z.string().trim().min(1, "Enter a name.").max(60, "Use 60 characters or fewer.");

export async function createProject(form) {
  const user = await requireUser();
  return attempt(async () => {
    const data = parse({ name: projectName }, form);
    if ((await prisma.project.count({ where: { userId: user.id } })) >= 50) throw new UserError("You can have up to 50 projects.");
    await prisma.project.create({ data: { ...data, userId: user.id } });
    revalidatePath("/app", "layout");
    return { ok: true, message: "Project added" };
  });
}

export async function renameProject(id, form) {
  const user = await requireUser();
  return attempt(async () => {
    const data = parse({ name: projectName }, form);
    if (isId(id)) await prisma.project.updateMany({ where: { id, userId: user.id }, data });
    revalidatePath("/app", "layout");
    return { ok: true, message: "Saved" };
  });
}

/** The drafts inside are kept; they just stop belonging to a project. */
export async function deleteProject(id) {
  const user = await requireUser();
  return attempt(async () => {
    if (isId(id)) {
      await prisma.content.updateMany({ where: { projectId: id, userId: user.id }, data: { projectId: null } });
      await prisma.project.deleteMany({ where: { id, userId: user.id } });
    }
    revalidatePath("/app", "layout");
    return { ok: true, message: "Project deleted. Its drafts are still in your library." };
  });
}
