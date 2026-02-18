import { MemoMode } from '@/types';

export const BRIEF_FIELDS = [
  { key: 'contractorName', label: 'Contractor Name', required: true },
  { key: 'contractorRole', label: 'Role / Skill', required: true },
  { key: 'projectName', label: 'Project Name', required: false },
  { key: 'client', label: 'Client', required: false },
  { key: 'projectDescription', label: 'Project Description', required: true },
  { key: 'estimatedHours', label: 'Estimated Hours', required: true },
  { key: 'rate', label: 'Rate ($/hr or flat)', required: true },
  { key: 'totalBudget', label: 'Total Budget', required: true },
  { key: 'timeline', label: 'Timeline / Deadline', required: true },
  { key: 'callToAction', label: 'Call to Action', required: false },
];

export const MEMO_FIELDS = [
  { key: 'contractorName', label: 'Contractor Name', required: true },
  { key: 'contractorRole', label: 'Role / Skill', required: true },
  { key: 'projectName', label: 'Project Name', required: false },
  { key: 'client', label: 'Client', required: false },
  { key: 'objective', label: 'Objective', required: true },
  { key: 'theIdea', label: 'The Idea / Context', required: true },
  { key: 'yourRole', label: 'Your Role', required: true },
  { key: 'deliverables', label: 'Deliverables', required: true },
  { key: 'timeline', label: 'Timeline', required: true },
  { key: 'budget', label: 'Budget', required: true },
  { key: 'notes', label: 'Additional Notes', required: false },
];

export function buildExtractionPrompt(mode: MemoMode, transcript: string): string {
  const fields = mode === 'brief' ? BRIEF_FIELDS : MEMO_FIELDS;
  const fieldList = fields.map(f => `- ${f.key}: ${f.label}${f.required ? ' (REQUIRED)' : ' (optional)'}`).join('\n');

  const modeDescription = mode === 'brief'
    ? 'a short 1-paragraph Mission Brief — a casual contractor hook sent early to gauge interest'
    : 'a full Mission Memo — a 1-3 page formal directive sent to a contractor after they agree to take the job';

  return `You are an AI assistant that processes voice transcripts into structured ${mode === 'brief' ? 'Mission Briefs' : 'Mission Memos'} for a creative agency.

Your job: Extract specific fields from the transcript AND critically evaluate what's missing or vague.

## Context
This is ${modeDescription}. The speaker (Brian, agency owner) tends to be conversational and rambling. He often forgets to mention key details like exact rates, timelines, or deliverables. Your job is to catch those gaps.

## Fields to extract
${fieldList}

## Strictness criteria for each status:
- "filled" = An explicit, specific, actionable value is present. NOT vague. "$75/hr" is filled. "A fair rate" is NOT filled — that's partial.
- "partial" = Something was mentioned but it's vague, unclear, or incomplete. "A few weeks" is partial for timeline. "Design stuff" is partial for deliverables.
- "missing" = Not mentioned at all, or only implied with zero specifics.

## Transcript:
"""
${transcript}
"""

## Response format
Respond with ONLY valid JSON:
{
  "fields": {
    ${fields.map(f => `"${f.key}": { "value": "<extracted value or empty string>", "status": "filled|partial|missing" }`).join(',\n    ')}
  },
  "followUpQuestions": [
    { "fieldKey": "<the field key this question is about>", "question": "<conversational question>" }
  ],
  "isComplete": <true ONLY if every REQUIRED field has status "filled">
}

## Rules for follow-up questions:
- Each followUpQuestion is an object with "fieldKey" (matching the field key) and "question" (the text)
- Write questions like a smart assistant talking to Brian — casual, direct, specific
- Name the EXACT field that's missing: "Looks like you didn't mention what you're paying them — what's the rate, hourly or flat?"
- For partial fields, acknowledge what was said and ask for specifics: "You mentioned 'a couple weeks' for the timeline — can you give me actual dates or a deadline?"
- One question per missing/partial required field
- If EVERYTHING required is truly filled, followUpQuestions should be an empty array
- Be thorough — if deliverables are vague (e.g. "design work"), ask for a specific list
- If budget info is missing ANY component (rate, hours, or total), flag it
- Do NOT invent or assume information. If it's not explicitly in the transcript, it's missing.`;
}

export function buildMergePrompt(mode: MemoMode, transcript: string, answers: string, existingJson: string): string {
  const fields = mode === 'brief' ? BRIEF_FIELDS : MEMO_FIELDS;

  return `You previously extracted these fields from a voice transcript:
${existingJson}

The user has now answered follow-up questions. Here are their answers:
"""
${answers}
"""

Original transcript for additional context:
"""
${transcript}
"""

## Your task:
1. Merge the new answers into the existing fields
2. Re-evaluate EVERY field status using strict criteria:
   - "filled" = explicit, specific, actionable value
   - "partial" = vague or incomplete
   - "missing" = still not provided
3. If there are STILL missing or partial REQUIRED fields after merging, generate NEW follow-up questions for those specific gaps
4. Only set isComplete to true if ALL required fields are "filled"

Fields:
${fields.map(f => `- ${f.key}: ${f.label}${f.required ? ' (REQUIRED)' : ''}`).join('\n')}

## Rules for follow-up questions:
- Each followUpQuestion is an object with "fieldKey" (matching the field key) and "question" (the text)
- Be specific about what's still missing
- Acknowledge what they just told you: "Got it on the rate. But I still need the timeline — when does this need to be done?"
- If they gave a vague answer, push for specifics: "You said 'soon' — can you give me an actual deadline?"
- If everything required is now filled, return an empty followUpQuestions array

Respond with ONLY valid JSON:
{
  "fields": {
    ${fields.map(f => `"${f.key}": { "value": "<value>", "status": "filled|partial|missing" }`).join(',\n    ')}
  },
  "followUpQuestions": [{ "fieldKey": "<key>", "question": "<text>" }, ...],
  "isComplete": <true|false>
}`;
}

export function buildRenderPrompt(mode: MemoMode, fieldsJson: string): string {
  if (mode === 'brief') {
    return `Given these extracted fields for a Mission Brief:
${fieldsJson}

RULES (do NOT include these rules in the output — they are internal instructions only):
- For ANY field that is empty or missing, substitute "CLASSIFIED" in its place
- Tone: Direct, confident, casual but professional. Like a real human wrote it. Not corporate-speak.
- Do NOT output these rules or any meta-instructions. Output ONLY the brief itself.

Write a Mission Brief using EXACTLY this format and nothing else:

THE DEPARTMENT OF GROWTH
MISSION BRIEF

From: Brian Dema
To: [Contractor Name or CLASSIFIED]

[Single flowing paragraph. Include: contractor name (first name), what they'll be doing, estimated hours, rate/budget, rough timeline. End with a clear ask like "You in?" or "Does that work for you?"]

Respond with ONLY the brief. No preamble, no commentary, no instructions.`;
  } else {
    return `Given these extracted fields for a Mission Memo:
${fieldsJson}

RULES (do NOT include these rules in the output — they are internal instructions only):
- For ANY field that is empty, missing, or has no value, substitute "CLASSIFIED" in its place
- Always include "From: Brian Dema" and "To: [contractor name or CLASSIFIED]"
- Tone: Confident, clear, mission-focused. Professional but not stuffy. Like a real directive from a real agency.
- Do NOT output these rules, labels like "IMPORTANT RULES", or any meta-instructions. Output ONLY the memo itself.

Write a full Mission Memo using EXACTLY this structure and nothing else:

THE DEPARTMENT OF GROWTH
MISSION MEMO
[Project Name or CLASSIFIED] — [Contractor Role or CLASSIFIED]

From: Brian Dema
To: [Contractor Name or CLASSIFIED]

---

OBJECTIVE
[2-4 sentences on what we're trying to accomplish]

THE IDEA
[Context, background, creative direction — 3-6 sentences]

YOUR ROLE
[What this specific contractor does on this project — 2-4 sentences]

DELIVERABLES
• [item 1]
• [item 2]
• [item 3]

TIMELINE
[Start date, key milestones, deadline]

BUDGET
[Rate, estimated hours, total]

ADDITIONAL INTEL
[Any notes, preferences, or other relevant info — or "None at this time."]

---

Respond with ONLY the memo. No preamble, no commentary, no instructions.`;
  }
}
