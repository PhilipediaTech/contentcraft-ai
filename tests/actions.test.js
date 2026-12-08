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
/** Posts to one of our streaming routes and gives back every line. */
async function post(path, values, headers = {}) {
  const { POST } = await import(`@/app/api/${path}/route.js`);
  const response = await POST(new Request(`http://localhost/api/${path}`, { method: "POST", headers: { host: "localhost", origin: "http://localhost", ...headers }, body: JSON.stringify(values) }));
  return (await response.text()).split("\n").filter(Boolean).map((line) => JSON.parse(line));
}
const write = (extra) => post("draft", Object.fromEntries(brief(extra)));
const draft = async (extra) => (await write(extra)).at(-1).id;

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
    expect((await write())[0].error).toMatch(/sign in/);
    expect((await post("edit", { text: "Hi", edit: "fix" }))[0].error).toMatch(/sign in/);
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
    expect((await write({ projectId: project.id }))[0].error).toBeTruthy();
    expect((await post("draft", { sourceId: id, type: "email" }))[0].error).toMatch(/not there/);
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

describe("AI", () => {
  let ai;
  const credits = async (user) => (await prisma.user.findUnique({ where: { id: user.id } })).creditsUsed;
  beforeAll(async () => {
    ai = await (await import("../scripts/fake-ai.mjs")).startFakeAi(0, 0);
    process.env.OPENAI_BASE_URL = ai.url;
    process.env.OPENAI_API_KEY = "sk-test";
  });
  afterAll(() => {
    ai.stop();
    process.env.OPENAI_API_KEY = "";
  });

  it("writes a draft a piece at a time, then saves it", async () => {
    await newPerson();
    const lines = await write({ topic: "Bakery opening", points: "Free bread" });
    expect(lines.filter((line) => line.text).length).toBeGreaterThan(2);
    const saved = await prisma.content.findUnique({ where: { id: lines.at(-1).id } });
    expect(saved).toMatchObject({ source: "ai", body: lines.map((line) => line.text ?? "").join("").trim() });
  });

  it("falls back to a template if the connection breaks half-way", async () => {
    await newPerson();
    const lines = await write({ topic: "please break" });
    expect(lines.some((line) => line.reset)).toBe(true);
    expect(await prisma.content.findUnique({ where: { id: lines.at(-1).id } })).toMatchObject({ source: "template" });
  });

  it("suggests an edit for one credit, and gives it back if that fails", async () => {
    const { user } = await newPerson();
    const good = await post("edit", { text: "One. Two. Three. Four.", edit: "shorter" });
    expect(good.map((line) => line.text ?? "").join("")).toBe("One. Two.");
    expect(await credits(user)).toBe(1);
    expect((await post("edit", { text: "please fail", edit: "fix" })).at(-1).error).toBeTruthy();
    expect(await credits(user)).toBe(1);
    expect((await post("edit", { text: "Hi", edit: "custom", instruction: "" }))[0].error).toBeTruthy();
    expect((await post("edit", { text: "Hi", edit: "toString" }))[0].error).toBeTruthy();
  });

  it("turns a draft into another format", async () => {
    await newPerson();
    const id = await draft();
    const lines = await post("draft", { sourceId: id, type: "email" });
    expect(await prisma.content.findUnique({ where: { id: lines.at(-1).id } })).toMatchObject({ type: "email", source: "ai" });
    expect(await prisma.content.count({ where: { id } })).toBe(1);
  });

  it("only takes requests from our own pages", async () => {
    await newPerson();
    expect((await post("draft", {}, { origin: "https://elsewhere.example" }))[0].error).toMatch(/not allowed/);
    expect((await post("edit", {}, { origin: "null" }))[0].error).toMatch(/not allowed/);
  });

  it("saves the person’s own voice", async () => {
    const { user } = await newPerson();
    await actions.saveVoice(form({ voiceAbout: "A bakery", voiceStyle: "Warm", voiceAvoid: "unlock" }));
    expect(await prisma.user.findUnique({ where: { id: user.id } })).toMatchObject({ voiceAbout: "A bakery", voiceAvoid: "unlock" });
  });
});

describe("versions and planning", () => {
  it("keeps what was there before each change, up to twenty", async () => {
    await newPerson();
    const id = await draft();
    const first = (await prisma.content.findUnique({ where: { id } })).body;
    const save = (body, extra) => actions.saveDraft(id, form({ title: "T", body, ...extra }));
    await save("Second");
    await save("Second");
    expect(await prisma.version.findMany({ where: { contentId: id } })).toMatchObject([{ body: first }]);
    for (let i = 0; i < 22; i++) await save(`Change ${i}`);
    expect(await prisma.version.count({ where: { contentId: id } })).toBe(20);
    await newPerson();
    await save("Not mine");
    expect(await prisma.version.count({ where: { contentId: id } })).toBe(20);
  });

  it("plans a draft for a real day", async () => {
    await newPerson();
    const id = await draft();
    const save = (extra) => actions.saveDraft(id, form({ title: "T", body: "B", ...extra }));
    expect((await save({ status: "ready", planDate: "2026-12-25" })).ok).toBe(true);
    expect(await prisma.content.findUnique({ where: { id } })).toMatchObject({ status: "ready", planDate: "2026-12-25" });
    expect((await save({ planDate: "2026-02-31" })).fields.planDate).toBeTruthy();
    expect((await save({ status: "owned" })).fields.status).toBeTruthy();
  });
});
