import { logAudit } from "./audit";
import { addBookmark, loadBookmarks, saveBookmarks } from "./bookmarks";
import { loadHistory, recordVisit, resolveOmnibox, saveHistory } from "./history";
import { createPlan, loadTasks, saveTasks } from "./agentTasks";
import { notifyStorageChange, writeStored } from "./storageSync.js";
const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
export const AGENT_TOOLS = ["open_app", "search", "bookmark", "memory_note", "note", "file", "task_list", "terminal", "external"];
const GATED_WORDS = ["send", "email", "publish", "post", "pay", "buy", "spend", "delete", "remove", "share", "upload", "submit", "book", "order"];
export function openApp(app) { window.dispatchEvent(new CustomEvent("eidion:open-app", { detail: { app } })); }
function refresh() { window.dispatchEvent(new CustomEvent("eidion:vc-refresh")); }
function readJson(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key) || "null"); return v == null ? fallback : v; } catch { return fallback; } }
function writeJson(key, value) { writeStored(key, value); }
export function fallbackPlan(goal) {
  const lower = goal.toLowerCase();
  const steps = [
    { tool: "open_app", app: "browser", title: "Open Virtual Computer browser" },
    { tool: "search", query: goal, title: "Search the web for the goal" },
    { tool: "bookmark", title: "EIDION Agent result", url: "https://duckduckgo.com/?q=" + encodeURIComponent(goal) },
    { tool: "memory_note", text: "Agent goal: " + goal, title: "Save a memory note" },
    { tool: "task_list", goal, title: "Create a task list" },
  ];
  if (GATED_WORDS.some((word) => new RegExp("\\b" + word + "\\b").test(lower))) steps.push({ tool: "external", title: "External action requested", detail: goal });
  steps.push({ tool: "note", text: "Agent report for: " + goal, title: "Write final note" });
  return steps;
}
function sanitizeSteps(raw, goal) {
  const steps = (Array.isArray(raw) ? raw : []).filter((s) => s && AGENT_TOOLS.includes(s.tool)).slice(0, 8).map((s) => ({
    tool: s.tool, title: String(s.title || s.tool).slice(0, 160),
    query: s.query ? String(s.query).slice(0, 500) : undefined,
    url: s.url ? String(s.url).slice(0, 2048) : undefined,
    app: s.app ? String(s.app).slice(0, 40) : undefined,
    text: s.text ? String(s.text).slice(0, 1000) : undefined,
    goal: s.goal ? String(s.goal).slice(0, 500) : undefined,
    detail: s.detail ? String(s.detail).slice(0, 500) : undefined,
  }));
  return steps.length >= 3 ? steps : fallbackPlan(goal);
}
export async function planViaWorker(goal) {
  if (!API_URL) return { steps: fallbackPlan(goal), source: "local fallback" };
  const prompt = "You are EIDION agent planner. Break this goal into at most 7 steps using ONLY these tools: open_app (app: files|notes|terminal|browser|tasks|memory), search (query), bookmark (title,url), memory_note (text), note (text), file (title,text), task_list (goal), terminal (text), external (title,detail) for anything that sends, publishes, spends, deletes or leaves the browser. Reply with ONLY a JSON array of step objects. No markdown. Goal: " + goal;
  const response = await fetch(API_URL + "/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: prompt, history: [] }) });
  if (!response.ok) throw new Error("Worker chat failed: " + response.status);
  const data = await response.json();
  const text = String(data.reply || "");
  const start = text.indexOf("["); const end = text.lastIndexOf("]");
  if (start < 0 || end <= start) return { steps: fallbackPlan(goal), source: "local fallback (unparsable AI plan)" };
  return { steps: sanitizeSteps(JSON.parse(text.slice(start, end + 1)), goal), source: "Worker AI plan" };
}
export function isGated(step) {
  if (step.tool === "external") return true;
  const text = (step.title + " " + (step.detail || "") + " " + (step.text || "")).toLowerCase();
  return step.tool !== "search" && step.tool !== "bookmark" && GATED_WORDS.some((word) => new RegExp("\\b" + word + "\\b").test(text));
}
export async function executeStep(step, goal) { logAudit("agent", "Tool " + step.tool + ": " + (step.title || goal));
  await new Promise((resolve) => setTimeout(resolve, 450));
  if (step.tool === "open_app") { openApp(step.app || "browser"); return "Opened " + (step.app || "browser") + " in Virtual Computer."; }
  if (step.tool === "search") {
    openApp("browser");
    const resolved = resolveOmnibox(step.query || goal);
    if (!resolved) throw new Error("Could not resolve search.");
    saveHistory(recordVisit(loadHistory(), resolved)); refresh();
    return "Searched: " + resolved.title + " -> " + resolved.url;
  }
  if (step.tool === "bookmark") {
    openApp("browser");
    const url = step.url || "https://duckduckgo.com/?q=" + encodeURIComponent(goal); const added = addBookmark(loadBookmarks(), step.title || "EIDION Agent", url); if (!added.ok) throw new Error(added.error); saveBookmarks(added.bookmarks);
    refresh(); return "Bookmarked " + url;
  }
  if (step.tool === "memory_note") {
    openApp("memory");
    const memory = readJson("eidion.memory.v1", { version: 1, conversationId: null, messages: [] });
    const messages = Array.isArray(memory.messages) ? memory.messages : [];
    messages.push({ role: "assistant", content: step.text || ("Agent note: " + goal) });
    writeJson("eidion.memory.v1", { version: 1, conversationId: memory.conversationId || null, messages: messages.slice(-60) });
    refresh(); return "Saved memory note.";
  }
  if (step.tool === "note") {
    openApp("notes");
    const existing = localStorage.getItem("eidion.notes.v1") || "";
    localStorage.setItem("eidion.notes.v1", (existing ? existing + "\n\n" : "") + (step.text || goal)); notifyStorageChange("eidion.notes.v1");
    refresh(); return "Wrote note in Virtual Computer Notes.";
  }
  if (step.tool === "file") {
    openApp("files");
    const files = readJson("eidion.files.v1", []);
    files.unshift({ id: Date.now() + "-agent", name: (step.title || "agent-report") + ".txt", content: step.text || goal, ts: Date.now() });
    writeJson("eidion.files.v1", files.slice(0, 50)); refresh();
    return "Created local file " + (step.title || "agent-report") + ".txt";
  }
  if (step.tool === "task_list") {
    openApp("tasks");
    const plan = createPlan(step.goal || goal);
    if (plan) saveTasks([plan, ...loadTasks()].slice(0, 30));
    refresh(); return "Created task list with " + (plan ? plan.steps.length : 0) + " steps.";
  }
  if (step.tool === "terminal") {
    openApp("terminal");
    const log = readJson("eidion.terminal.v1", []);
    log.push("$ " + (step.text || "status"), "EIDION agent: safe simulated command completed.");
    writeJson("eidion.terminal.v1", log.slice(-80)); refresh();
    return "Ran safe simulated terminal command.";
  }
  if (step.tool === "external") return "Approved by you. No external system was contacted from the browser; ready for your final manual send.";
  throw new Error("Unknown tool: " + step.tool);
}
