import { z } from "zod";
import { isId, prisma } from "@/lib/db";
import { returnCredits, takeCredits } from "@/lib/credits";
import { optional, parse } from "@/lib/forms";
import { UserError, limit } from "@/lib/limits";
import { TONES, TYPES } from "@/lib/plans";
import { ownProject } from "@/lib/projects";
import { readRequest, refuse, streamLines } from "@/lib/stream";
import { aiConnected, titleFor, writeDraft } from "@/lib/writer";

export const maxDuration = 60;

const type = z.enum(Object.keys(TYPES));
const newShape = {
  type,
  topic: z.string().trim().min(3, "Say what it should be about.").max(200, "Use 200 characters or fewer."),
  audience: optional(100),
  tone: z.enum(TONES),
  points: optional(1000),
  projectId: optional(24),
};

/** Turns the request into a brief: either a new idea, or a draft to rewrite in another format. */
async function briefFrom(user, values) {
  if (!values.sourceId) {
    const data = parse(newShape, values);
    const points = data.points.split("\n").map((line) => line.replace(/^\s*[-•*]\s*/, "").trim()).filter(Boolean).slice(0, 8);
    return { ...data, points, projectId: await ownProject(user, data.projectId) };
  }
  const data = parse({ type, sourceId: z.string() }, values);
  const source = isId(data.sourceId) && (await prisma.content.findFirst({ where: { id: data.sourceId, userId: user.id } }));
  if (!source) throw new UserError("That draft is not there any more.");
  if (!aiConnected()) throw new UserError("AI is switched off on this site, so drafts can’t be rewritten.");
  return { type: data.type, topic: source.title, tone: "Friendly", points: [], original: source.body, projectId: source.projectId };
}

export async function POST(request) {
  try {
    const { user, values } = await readRequest(request);
    const brief = await briefFrom(user, values);
    await limit(`write:${user.id}`, 10, 1);
    const cost = TYPES[brief.type].credits;
    await takeCredits(user, cost);
    return streamLines(async (send) => {
      try {
        let body = "";
        let source;
        for await (const step of writeDraft(brief, user)) {
          if (step.reset) body = "";
          if (step.text) body += step.text;
          if (step.source) source = step.source;
          else send(step);
        }
        body = body.trim().slice(0, 20_000);
        const saved = await prisma.content.create({
          data: { userId: user.id, projectId: brief.projectId, type: brief.type, title: titleFor(brief.type, body, brief.topic), brief: brief.topic, body, source, credits: cost },
        });
        send({ id: saved.id });
      } catch (error) {
        await returnCredits(user, cost);
        throw error;
      }
    });
  } catch (error) {
    return refuse(error);
  }
}
