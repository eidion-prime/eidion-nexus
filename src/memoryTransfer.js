// EIDION Memory Engine — Phase 4, stage 2: user-controlled export/import.
//
// The user owns their on-device memory: export downloads it as a JSON
// file they keep; import restores such a file (e.g. on a new device).
// Nothing leaves the device except the file the user explicitly saves.
// Import is defensive: size-capped, format-checked, and every message
// re-sanitised to the same caps the chat storage uses, so a tampered
// or oversized file can never break the chat or burn engine quota.

export const MEMORY_EXPORT_FORMAT = "eidion.memory";
export const MEMORY_EXPORT_VERSION = 1;
export const MAX_IMPORT_BYTES = 512 * 1024;
const MAX_MESSAGES = 60; // matches ChatPanel storage cap
const MAX_MESSAGE_CHARS = 4000; // matches Worker cap

function sanitizeMessages(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const m of raw) {
    if (!m || typeof m !== "object") continue;
    if (m.role !== "user" && m.role !== "assistant") continue;
    if (typeof m.content !== "string") continue;
    const content = m.content.slice(0, MAX_MESSAGE_CHARS);
    if (!content.trim()) continue;
    out.push({ role: m.role, content });
  }
  return out.slice(-MAX_MESSAGES);
}

/** Serialise memory to the export file contents (pretty JSON string). */
export function exportMemory({ messages, conversationId } = {}) {
  return JSON.stringify(
    {
      format: MEMORY_EXPORT_FORMAT,
      version: MEMORY_EXPORT_VERSION,
      exportedAt: new Date().toISOString(),
      conversationId:
        typeof conversationId === "string" && conversationId
          ? conversationId
          : null,
      messages: sanitizeMessages(messages),
    },
    null,
    2,
  );
}

/**
 * Parse an import file's text.
 * Returns { ok: true, messages, conversationId } or { ok: false, error }.
 * Accepts the export format, a bare { messages: [...] } object, or a
 * bare message array (older/manual backups), always re-sanitised.
 */
export function parseMemoryImport(text) {
  if (typeof text !== "string") {
    return { ok: false, error: "The file is empty." };
  }
  if (text.length > MAX_IMPORT_BYTES) {
    return { ok: false, error: "The file is too large to be EIDION memory." };
  }
  if (!text.trim()) {
    return { ok: false, error: "The file is empty." };
  }
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "The file is not valid JSON." };
  }
  if (
    data &&
    typeof data === "object" &&
    !Array.isArray(data) &&
    "format" in data &&
    data.format !== MEMORY_EXPORT_FORMAT
  ) {
    return { ok: false, error: "That file is not an EIDION memory export." };
  }
  const rawMessages = Array.isArray(data) ? data : data?.messages;
  const messages = sanitizeMessages(rawMessages);
  if (messages.length === 0) {
    return { ok: false, error: "No usable messages found in that file." };
  }
  const conversationId =
    data &&
    !Array.isArray(data) &&
    typeof data.conversationId === "string" &&
    data.conversationId.length <= 200
      ? data.conversationId
      : null;
  return { ok: true, messages, conversationId };
}
