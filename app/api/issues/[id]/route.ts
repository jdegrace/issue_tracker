// app/api/issues/[id]/route.ts
import { PrismaClient, IssueState, Risk } from "@prisma/client";

const prisma = new PrismaClient();

function getIdFromUrl(req: Request) {
  const url = new URL(req.url);
  const parts = url.pathname.split("/").filter(Boolean);
  // /api/issues/<id>
  return parts[parts.length - 1] ?? null;
}

function parseTags(input: any): string[] | undefined {
  if (input === undefined) return undefined;
  if (Array.isArray(input)) return input.map((t) => String(t).trim()).filter(Boolean);
  return String(input ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

export async function PATCH(req: Request) {
  const id = getIdFromUrl(req);
  if (!id) return Response.json({ error: "Missing id" }, { status: 400 });

  try {
    const body = await req.json();

    const data: any = {};

    if (body.project !== undefined) data.project = String(body.project).trim();
    if (body.platform !== undefined) data.platform = String(body.platform).trim();
    if (body.saRisk !== undefined) data.saRisk = String(body.saRisk).toLowerCase() as Risk;
    if (body.state !== undefined) data.state = String(body.state).toLowerCase() as IssueState;

    if (body.pr !== undefined) data.pr = body.pr ? String(body.pr).trim() : null;
    if (body.owner !== undefined) data.owner = body.owner ? String(body.owner).trim() : null;

    if (body.tags !== undefined) data.tags = parseTags(body.tags);

    if (body.description !== undefined) data.description = body.description ? String(body.description).trim() : null;

    if (body.summary !== undefined) data.summary = body.summary ? String(body.summary).trim() : "";

    const by = body.by ? String(body.by) : "user";
    const event = body.event ? String(body.event) : "edited";

    const updated = await prisma.issue.update({
      where: { id },
      data: {
        ...data,
        history: {
          create: [{ by, event }],
        },
      },
      include: { history: { orderBy: { at: "desc" }, take: 25 } },
    });

    return Response.json(updated, { status: 200 });
  } catch (err: any) {
    console.error("PATCH /api/issues/[id] failed:", err);
    return Response.json(
      { error: "update failed", message: err?.message ?? String(err) },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const id = getIdFromUrl(req);
  if (!id) return Response.json({ error: "Missing id" }, { status: 400 });

  try {
    // Delete all history rows + issue row
    // (works even if your relation isn't set to cascade)
    await prisma.$transaction([
      prisma.issueEvent.deleteMany({ where: { issueId: id } }),
      prisma.issue.delete({ where: { id } }),
    ]);

    return Response.json({ ok: true }, { status: 200 });
  } catch (err: any) {
    console.error("DELETE /api/issues/[id] failed:", err);
    return Response.json(
      { error: "delete failed", message: err?.message ?? String(err) },
      { status: 500 }
    );
  }
}


