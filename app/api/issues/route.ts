// app/api/issues/route.ts
import { PrismaClient, IssueState, Risk } from "@prisma/client";

const prisma = new PrismaClient();

function parseState(v: any): IssueState {
  const s = String(v ?? "open").toLowerCase();
  if (s === "open" || s === "in_progress" || s === "resolved" || s === "closed") return s as IssueState;
  return "open";
}

function parseRisk(v: any): Risk {
  const r = String(v ?? "medium").toLowerCase();
  if (r === "low" || r === "medium" || r === "high") return r as Risk;
  return "medium";
}

function parseTags(input: any): string[] {
  if (!input) return [];
  if (Array.isArray(input)) return input.map((t) => String(t).trim()).filter(Boolean);
  return String(input)
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

async function nextIssueKey() {
  // Find the most recent key and increment.
  // Keys look like "ISS-000001"
  const last = await prisma.issue.findFirst({
    orderBy: { createdAt: "desc" },
    select: { key: true },
  });

  const lastKey = last?.key ?? "";
  const m = lastKey.match(/^ISS-(\d+)$/i);
  const n = m ? parseInt(m[1], 10) : 0;
  const next = n + 1;
  return `ISS-${String(next).padStart(6, "0")}`;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const tab = (url.searchParams.get("tab") ?? "active").toLowerCase();
  const q = (url.searchParams.get("q") ?? "").trim();
  const state = (url.searchParams.get("state") ?? "all").toLowerCase();
  const risk = (url.searchParams.get("risk") ?? "all").toLowerCase();

  const where: any = {};

  if (tab === "active") {
    where.state = { notIn: ["closed"] };
  } else if (tab === "history") {
    where.state = "closed";
  }

  if (state !== "all") where.state = state;
  if (risk !== "all") where.saRisk = risk;

  if (q) {
    where.OR = [
      { project: { contains: q, mode: "insensitive" } },
      { summary: { contains: q, mode: "insensitive" } },
      { platform: { contains: q, mode: "insensitive" } },
      { key: { contains: q, mode: "insensitive" } },
      { pr: { contains: q, mode: "insensitive" } },
      { owner: { contains: q, mode: "insensitive" } },
    ];
  }

  const issues = await prisma.issue.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    include: { history: { orderBy: { at: "desc" }, take: 25 } },
  });

  const countsRaw = await prisma.issue.groupBy({
    by: ["state"],
    _count: { state: true },
  });

  const counts: Record<IssueState, number> = { open: 0, in_progress: 0, resolved: 0, closed: 0 };
  for (const r of countsRaw) counts[r.state] = r._count.state;

  return Response.json({ issues, counts }, { status: 200 });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const project = String(body.project ?? "").trim();
    const summary = String(body.summary ?? "").trim();
    const platform = String(body.platform ?? "—").trim();
    const saRisk = parseRisk(body.saRisk);
    const state = parseState(body.state);

    const pr = body.pr ? String(body.pr).trim() : null;
    const owner = body.owner ? String(body.owner).trim() : null;
    const tags = parseTags(body.tags);
    const description = body.description ? String(body.description).trim() : null;

    const by = body.by ? String(body.by) : owner || "user";

    if (!project || !summary) {
      return Response.json({ error: "project and summary are required" }, { status: 400 });
    }

    const key = await nextIssueKey();

    const created = await prisma.issue.create({
      data: {
        key,
        project,
        summary,
        platform,
        saRisk,
        state,
        pr,
        owner,
        tags,
        description,

        // ✅ Seed audit trail with the initial summary
        history: {
          create: [{ by, event: `Update: ${summary}` }],
        },
      },
      include: { history: { orderBy: { at: "desc" }, take: 25 } },
    });

    return Response.json(created, { status: 201 });
  } catch (err: any) {
    console.error("POST /api/issues failed:", err);
    return Response.json(
      { error: "create failed", message: err?.message ?? String(err) },
      { status: 500 }
    );
  }
}



