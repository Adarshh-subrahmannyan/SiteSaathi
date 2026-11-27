# SiteSaathi --- AI Agent Behavior Specification

This document constrains AI-assisted features. The model does not have
unrestricted authority over site records.

## Responsibilities

AI may transcribe/interpret supported audio, extract candidate facts,
classify updates, normalize quantities, summarize retrieved records, and
help find relevant entries.

AI must never: - Create a confirmed record without human review. -
Invent dates, quantities, names, locations, or evidence. - Treat a
future plan as completed work. - Claim a photo proves facts it cannot
establish. - Access records outside the authenticated user's
permissions. - Answer site-specific questions without retrieved site
context. - Silently turn uncertain or disputed information into fact.

## Extraction contract

Illustrative response shape:

``` json
{
  "language": "ml",
  "transcript": "ഇന്ന് സൈറ്റിൽ 50 bags cement എത്തി.",
  "event_type": "material_delivery",
  "occurred_at": null,
  "fields": {
    "material": "cement",
    "quantity": 50,
    "unit": "bags"
  },
  "uncertainties": [
    "Delivery date was not explicitly stated."
  ],
  "confirmation_required": true
}
```

This is an example schema, not an actual model result.

Rules: - Preserve the source transcript. - Use `null` when information
is not stated. - Record uncertainty explicitly. - Preserve original
wording and technical terms. - Do not infer exact quantities from vague
phrases. - Validate model output against a server-side schema.

## Human review

Every extraction begins as a candidate: 1. Show the transcript. 2. Show
candidate fields and uncertainties. 3. Allow edits. 4. Require explicit
confirmation. 5. Record who confirmed or disputed the entry and when. 6.
Preserve meaningful correction history.

## Ask Your Site

1.  Authenticate the user.
2.  Verify access to the requested site.
3.  Retrieve relevant records.
4.  Pass only authorized retrieved context to the model.
5.  Require citations to real record IDs.
6.  Say when records do not contain enough information.

Illustrative answer:

``` json
{
  "answer": "The site timeline records 50 cement bags as delivered.",
  "sources": [
    {
      "event_id": "real-database-event-id",
      "evidence_ids": ["real-evidence-id"]
    }
  ],
  "confidence_note": "The delivery quantity was confirmed by a supervisor."
}
```

Never invent citation IDs.

## Language and audio

Initial target languages are Malayalam, Hindi, and English, including
mixed-language speech. Test noisy site recordings, allow transcript
correction, and ask for a repeat when audio is unclear. Do not assume
language detection or recognition is perfect.

## Privacy

Do not log API keys, passwords, raw audio, or sensitive evidence
unnecessarily. Restrict evidence access by site membership. Use
synthetic names and site data for evaluator accounts.

## Acceptance tests

-   Correct extraction of material, quantity, unit, attendance, and
    progress.
-   Missing values remain missing rather than guessed.
-   Malayalam, Hindi, English, and code-switching are tested.
-   No hallucinated site facts.
-   Uncertain and disputed records remain clearly labeled.
-   Ask Your Site links to real source records.
-   Two users cannot access each other's private site data.
