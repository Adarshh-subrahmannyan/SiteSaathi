import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { askQuestionSchema } from "@/lib/ask-contract";
import { getSupabasePublicConfig } from "@/lib/env";
import { askSiteQuestion } from "@/lib/gemini";
import {
  getCurrentUser,
  getRetrievedSiteEvents,
  getSite,
} from "@/lib/site-data";

const siteIdSchema = z.string().uuid();

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ siteId: string }> },
) {
  if (!getSupabasePublicConfig()) {
    return NextResponse.json(
      { error: "Database service is not configured." },
      { status: 503 },
    );
  }

  const { siteId } = await params;
  if (!siteIdSchema.safeParse(siteId).success) {
    return NextResponse.json({ error: "Invalid site ID." }, { status: 400 });
  }

  let user;
  try {
    user = await getCurrentUser();
  } catch {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 },
    );
  }

  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 },
    );
  }

  const site = await getSite(siteId);
  if (!site) {
    return NextResponse.json(
      { error: "Site not found or access denied." },
      { status: 404 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload. JSON expected." },
      { status: 400 },
    );
  }

  const parsed = askQuestionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          "Invalid question. Minimum 2 characters required.",
      },
      { status: 400 },
    );
  }

  const question = parsed.data.question;

  try {
    const events = await getRetrievedSiteEvents(siteId, question);
    const result = await askSiteQuestion(question, site.name, events);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to process site memory query.",
      },
      { status: 500 },
    );
  }
}
