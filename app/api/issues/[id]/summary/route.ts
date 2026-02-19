// app/api/issues/[id]/summary/route.ts
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function getIdFromUrl(req: Request) {
  const url = new URL(req.url);
  const parts = url.pathname.split("/").filter(Boolean);
  // /api/issues/<id>/summary
  return parts[parts.length - 2] ?? null;
}

export async function POST(req: Request) {
  const id = getIdFromUrl(req);
  if (!id) return Response.json({ error: "Missing id" }, { status: 400 });

  try {
    const body = await req.json();
    const newSummary = String(body.summary ?? "").trim();
    const by = body.by ? String(body.by) : "user";

    if (!newSummary) {
      return Response.json({ error: "summary is required" }, { status: 400 });
    }

    const updated = await prisma.issue.update({
      where: { id },
      data: {
        summary: newSummary,
        history: {
          // ✅ store only the new summary as the audit message
          create: [{ by, event: newSummary }],
        },
      },
      include: { history: { orderBy: { at: "desc" }, take: 5 } },
    });

    return Response.json(updated, { status: 200 });
  } catch (err: any) {
    console.error("POST /api/issues/[id]/summary failed:", err);
    return Response.json(
      { error: "summary update failed", message: err?.message ?? String(err) },
      { status: 500 }
    );
  }
}

