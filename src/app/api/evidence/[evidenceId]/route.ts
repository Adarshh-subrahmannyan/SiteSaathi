import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { EVIDENCE_BUCKET } from "@/lib/evidence";
import { getSupabasePublicConfig } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ evidenceId: string }> },
) {
  if (!getSupabasePublicConfig()) {
    return NextResponse.json(
      { error: "Evidence storage is not configured." },
      { status: 503 },
    );
  }

  const { evidenceId } = await params;
  if (!z.string().uuid().safeParse(evidenceId).success) {
    return NextResponse.json({ error: "Evidence not found." }, { status: 404 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) {
    throw new Error(`Unable to verify the current user: ${userError.message}`);
  }
  if (!userData.user) {
    return NextResponse.json({ error: "Sign in to view evidence." }, { status: 401 });
  }

  const { data: evidence, error: evidenceError } = await supabase
    .from("evidence")
    .select("storage_path, file_name, bucket_id")
    .eq("id", evidenceId)
    .maybeSingle();

  if (evidenceError) {
    throw new Error(`Unable to load evidence: ${evidenceError.message}`);
  }
  if (!evidence || evidence.bucket_id !== EVIDENCE_BUCKET) {
    return NextResponse.json({ error: "Evidence not found." }, { status: 404 });
  }

  const download = request.nextUrl.searchParams.get("download") === "1";
  const { data: signedUrl, error: signedUrlError } = await supabase.storage
    .from(EVIDENCE_BUCKET)
    .createSignedUrl(evidence.storage_path, 60, {
      download: download ? evidence.file_name : false,
    });

  if (signedUrlError) {
    throw new Error(`Unable to create an evidence link: ${signedUrlError.message}`);
  }

  const response = NextResponse.redirect(signedUrl.signedUrl);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
