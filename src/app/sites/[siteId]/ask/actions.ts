"use server";

import { redirect } from "next/navigation";
import { askQuestionSchema, type AskSiteResult } from "@/lib/ask-contract";
import { askSiteQuestion } from "@/lib/gemini";
import {
  getCurrentUser,
  getRetrievedSiteEvents,
  getSite,
} from "@/lib/site-data";

export type AskFormState = {
  result?: AskSiteResult;
  error?: string;
};

export async function askSiteAction(
  siteId: string,
  _prevState: AskFormState,
  formData: FormData,
): Promise<AskFormState> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/auth/login");
  }

  const site = await getSite(siteId);
  if (!site) {
    return { error: "Site not found or access denied." };
  }

  const rawQuestion = formData.get("question");
  const parsed = askQuestionSchema.safeParse({
    question: typeof rawQuestion === "string" ? rawQuestion : "",
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Please provide a valid question to search site records.",
    };
  }

  const question = parsed.data.question;

  try {
    const events = await getRetrievedSiteEvents(siteId, question);
    const result = await askSiteQuestion(question, site.name, events);
    return { result };
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? err.message
          : "An unexpected error occurred while searching site records. Please try again.",
    };
  }
}
