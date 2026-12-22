# 06 --- AI and Agent Design

## Principle

Use AI for language and judgment-support tasks. Use deterministic code
for permissions, billing, suppression, scheduling, limits, state
transitions and external side effects. An LLM cannot decide whether it
is authorized to send or charge credits.

## Initial AI tasks

  Task                      Expected structured output
  ------------------------- ---------------------------------------------
  Website understanding     Business profile draft
  ICP suggestion            Editable ICP criteria
  Natural-language search   Validated filters
  Lead research             Summary with evidence references
  Qualification             Score recommendation and reason codes
  Personalization           Subject/body draft plus evidence references
  Reply classification      Allowed category, confidence and reason
  Reply drafting            Draft requiring configured approval

## LLM service wrapper

Provide a small internal interface: -
`generateStructuredOutput(task, input, schema, options)` -
`generateText(task, input, options)` -
`classify(task, input, allowedLabels, options)`

Centralize model selection, timeout, bounded retry, token usage,
estimated cost, trace ID and provider errors. Start with one primary
model provider; add fallback only when justified.

Use direct OpenAI/Anthropic SDK calls for simple work. Use LangGraph.js
only for stateful multi-step workflows with branching or human
checkpoints. Do not use LangGraph for every prompt.

## Structured output and evidence

Validate AI JSON against a schema. On invalid output, allow one
constrained correction attempt; otherwise fail safely and send to
review. Factual personalization must reference evidence. If evidence is
absent, phrase uncertainty or omit the claim.

Example:

``` json
{
  "fit": "high",
  "scoreRecommendation": 82,
  "reasons": ["Industry matches ICP", "Role matches decision-maker criteria"],
  "evidence": [{"claim":"Company operates in manufacturing","sourceUrl":"https://example.com/about"}],
  "unknowns": ["Current buying intent not established"]
}
```

## Agent lifecycle

`draft → active → running → waiting → completed`; other states:
`paused`, `failed`, `cancelled`, `needs_approval`.

Each run stores agent/org, ICP/config version, trigger, timestamps,
tools used, records processed, proposed/executed actions, approval
decisions, provider/token usage, errors and final state.

## Permissions and autonomy

Define capabilities such as `search_leads`, `read_company_data`,
`enrich_leads`, `draft_messages`, `enroll_leads`, `send_messages`,
`update_crm`. Default: discovery/research automatic within budget;
enrichment within configured credit limit; message drafting automatic;
initial campaign launch and sending require approval. Autonomous sending
later requires strict daily limits, time windows, suppression checks,
audit and emergency pause.

## Cost control

Use task-specific short prompts; send only relevant fields; reuse
versioned summaries; use cheaper models for extraction/classification
only after evaluation; cap input/output tokens; track cost per
successful qualified lead and meeting, not just tokens. Cache only safe
reusable outputs and invalidate when source/config changes.

## Evaluation

Maintain fixed test datasets for ICP extraction, query parsing,
personalization grounding, reply classification, hallucinations and JSON
validity. Compare measured quality before changing model/prompt. Prompt
wording that sounds better is not proof of higher accuracy.

## Human review

Provide preview, approval queue, edit/reject, evidence, pause/stop and
run history. AI must never bypass compliance, suppression, campaign,
mailbox or authorization checks.
