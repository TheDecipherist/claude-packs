// Whether the user's prompt asks for a full run of the tests or the build: the one reading suite-once (the whole test suite) and
// build-guard (the lead's build or test run of everything, KWB-535) both take.
//   askedForFull(prompt) -> true only for a request in the user's own words, or a session that grants it of itself

// The user asks for a full run, as a request in their own words: "run the full suite", "do a complete run", "start all the
// tests". A question about a full run, or a sentence that only mentions one ("why is the entire suite running", "full runs
// only when I ask"), is no request.
const ASKS_FULL = /\b(?:run|start|do|launch|kick off)\s+(?:\w+\s+){0,2}?(?:full|whole|complete|entire|every|all(?: of)?(?: the)?)\s+(?:\w+\s+){0,2}?(?:suite|run|tests?|gates?)\b/i;
// A session started to run the whole suite says so of itself: a work order's run.sh passes "this session runs the whole suite"
// (KWB-168); a complaint about an agent that runs it ("the agent runs the whole suite") is no grant.
const GRANTS_FULL = /\bthis\s+session\s+(?:may\s+)?runs?\s+the\s+(?:full|whole|complete|entire)\s+(?:test\s+)?suite\b/i;

/** Whether `prompt` asks for a full run (a request, or a session's own grant); no prompt asks nothing. */
export const askedForFull = (prompt: string | null | undefined): boolean => ASKS_FULL.test(prompt ?? '') || GRANTS_FULL.test(prompt ?? '');
