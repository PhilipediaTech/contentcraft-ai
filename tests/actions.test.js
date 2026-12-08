import { execSync } from "node:child_process";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";

// Stands in for the browser and for Next.js.
const jar = new Map();
let ip = 0;
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (key) => (jar.has(key) ? { value: jar.get(key) } : undefined),
    set: (key, value) => jar.set(key, value),
    delete: (key) => jar.delete(key),
  }),
  headers: async () => new Headers({ "x-real-ip": `10.0.0.${ip}` }),
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (to) => {
    throw Object.assign(new Error(`to ${to}`), { digest: `NEXT_REDIRECT;${to}`, to });
  },
}));
vi.mock("react", async (original) => ({ ...(await original()), cache: (fn) => fn }));

let mongo, actions, prisma;
const form = (values) => Object.entries(values).reduce((data, [key, value]) => (data.set(key, value), data), new FormData());
const goesTo = async (promise) => promise.then((value) => value, (error) => error.to ?? Promise.reject(error));

let people = 0;
async function newPerson() {
  jar.clear();
  ip++;
  const email = `person${++people}@test.example`;
  expect(await goesTo(actions.signUp(form({ name: "Test", email, password: "correct horse" })))).toBe("/app");
  return { email, user: await prisma.user.findUnique({ where: { email } }), cookie: jar.get("session") };
}
const brief = (extra) => form({ type: "social", topic: "Spring sale", audience: "", tone: "Friendly", points: "", projectId: "", ...extra });
const draft = async (extra) => (await goesTo(actions.createDraft(brief(extra)))).split("/").pop();

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.DATABASE_URL = mongo.getUri("contentcraft_test");
  process.env.OPENAI_API_KEY = "";
  execSync("npx prisma db push --skip-generate", { env: process.env, stdio: "ignore" });
  actions = await import("@/lib/actions");
  ({ prisma } = await import("@/lib/db"));
});
afterAll(async () => {
  await prisma?.$disconnect();
  await mongo?.stop();
});
beforeEach(() => jar.clear());

describe("accounts", () => {
  it("signs up, out and in", async () => {
    const { email } = await newPerson();
    await goesTo(actions.signOut());
    expect(jar.has("session")).toBe(false);
    expect((await actions.signIn(form({ email, password: "wrong" }))).error).toMatch(/wrong/);
    expect(await goesTo(actions.signIn(form({ email: email.toUpperCase(), password: "correct horse" })))).toBe("/app");
  });

  it("refuses a used email and a weak password", async () => {
    const { email } = await newPerson();
    expect((await actions.signUp(form({ name: "B", email, password: "correct horse" }))).fields.email).toBeTruthy();
    expect((await actions.signUp(form({ name: "B", email: "new@test.example", password: "short" }))).fields.password).toBeTruthy();
  });

  it("limits password guessing", async () => {
    const { email } = await newPerson();
    let last;
    for (let i = 0; i < 11; i++) last = await actions.signIn(form({ email, password: "wrong" }));
    expect(last.error).toMatch(/Too many/);
  });

  it("needs a sign-in to do anything", async () => {
    expect(await goesTo(actions.createDraft(brief()))).toBe("/sign-in");
    expect(await goesTo(actions.deleteProject("a".repeat(24)))).toBe("/sign-in");
  });

  it("deletes an account with everything in it", async () => {
    const { user } = await newPerson();
    await draft();
    expect((await actions.deleteAccount(form({ current: "wrong" }))).fields.current).toBeTruthy();
    expect(await goesTo(actions.deleteAccount(form({ current: "correct horse" })))).toBe("/");
    expect(await prisma.content.count({ where: { userId: user.id } })).toBe(0);
    expect(await prisma.session.count({ where: { userId: user.id } })).toBe(0);
  });
});

describe("credits", () => {
  it("can’t be overspent by clicking fast", async () => {
    const { user } = await newPerson();
    const { takeCredits } = await import("@/lib/credits");
    const tries = await Promise.allSettled(Array.from({ length: 10 }, () => takeCredits(user, 5)));
    expect(tries.filter((t) => t.status === "fulfilled")).toHaveLength(6);
    expect((await prisma.user.findUnique({ where: { id: user.id } })).creditsUsed).toBe(30);
  });

  it("aren’t refilled by changing plan", async () => {
    const { user } = await newPerson();
    const { creditsFor } = await import("@/lib/plans");
    await draft({ type: "blog" });
    await actions.changePlan(form({ plan: "pro" }));
    await actions.changePlan(form({ plan: "free" }));
    expect(creditsFor(await prisma.user.findUnique({ where: { id: user.id } })).left).toBe(25);
    expect((await actions.changePlan(form({ plan: "owner" }))).error).toBeTruthy();
  });

  it("start again each month", async () => {
    const { user } = await newPerson();
    await prisma.user.update({ where: { id: user.id }, data: { usageMonth: "2020-01", creditsUsed: 30 } });
    await draft();
    expect((await prisma.user.findUnique({ where: { id: user.id } })).creditsUsed).toBe(1);
  });
});

describe("drafts", () => {
  it("are written, saved, starred and deleted", async () => {
    await newPerson();
    const id = await draft({ points: "- Starts Friday\n- 20% off" });
    const saved = await prisma.content.findUnique({ where: { id } });
    expect(saved).toMatchObject({ source: "template", credits: 1 });
    expect(saved.body).toContain("→ Starts Friday");
    expect((await actions.saveDraft(id, form({ title: "New", body: "Hello", projectId: "" }))).ok).toBe(true);
    await actions.setFavourite(id, true);
    expect(await prisma.content.findUnique({ where: { id } })).toMatchObject({ title: "New", body: "Hello", favourite: true });
    expect(await goesTo(actions.deleteDraft(id))).toBe("/app/library");
    expect(await prisma.content.findUnique({ where: { id } })).toBeNull();
  });

  it("stay private", async () => {
    const me = await newPerson();
    const id = await draft();
    await actions.createProject(form({ name: "Mine" }));
    const project = await prisma.project.findFirst({ where: { userId: me.user.id } });
    await newPerson();
    expect((await actions.saveDraft(id, form({ title: "x", body: "x" }))).error).toBeTruthy();
    expect((await actions.setFavourite(id, true)).error).toBeTruthy();
    expect((await actions.createDraft(brief({ projectId: project.id }))).error).toBeTruthy();
    await goesTo(actions.deleteDraft(id));
    await actions.deleteProject(project.id);
    expect(await prisma.content.findUnique({ where: { id } })).toMatchObject({ favourite: false });
    expect(await prisma.project.findUnique({ where: { id: project.id } })).toBeTruthy();
  });

  it("outlive their project", async () => {
    const { user } = await newPerson();
    await actions.createProject(form({ name: "Launch" }));
    const project = await prisma.project.findFirst({ where: { userId: user.id } });
    const id = await draft({ projectId: project.id });
    await actions.deleteProject(project.id);
    expect(await prisma.content.findUnique({ where: { id } })).toMatchObject({ projectId: null });
  });
});

describe("demo", () => {
  it("opens with drafts inside and is cleared when its day is over", async () => {
    ip++;
    expect(await goesTo(actions.startDemo())).toBe("/app");
    const user = await prisma.user.findFirst({ where: { demoUntil: { not: null } } });
    expect(await prisma.content.count({ where: { userId: user.id } })).toBe(5);
    await prisma.user.update({ where: { id: user.id }, data: { demoUntil: new Date(0) } });
    const { GET } = await import("@/app/api/daily/route");
    expect(await (await GET()).json()).toEqual({ demosDeleted: 1 });
    expect(await prisma.content.count({ where: { userId: user.id } })).toBe(0);
  });
});
