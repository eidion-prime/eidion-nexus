import { notifyStorageChange } from "./storageSync.js";

export const AGENT_TASKS_KEY = "eidion.agentTasks.v1";
export const MAX_TASKS = 30;
export const MAX_GOAL_CHARS = 500;
const APPROVAL_WORDS = ["send", "email", "publish", "post", "pay", "buy", "delete", "remove", "share", "upload", "submit", "book", "order"];
function uid() { return Date.now() + "-" + Math.random().toString(36).slice(2, 8); }
function needsApproval(text) {
  const lower = " " + String(text || "").toLowerCase() + " ";
  return APPROVAL_WORDS.some((word) => lower.includes(word));
}
export function createPlan(rawGoal) {
  const goal = String(rawGoal || "").trim().slice(0, MAX_GOAL_CHARS);
  if (!goal) return null;
  const gated = needsApproval(goal);
  const steps = [
    { title: "Understand the goal", detail: "Confirm scope, constraints and success criteria for: " + goal, requiresApproval: false },
    { title: "Gather information", detail: "Collect the facts, sources and inputs needed. Read-only research only.", requiresApproval: false },
    { title: "Draft the work", detail: "Prepare a draft or proposed changes for review. Nothing is sent or published.", requiresApproval: false },
    { title: gated ? "Execute external action" : "Carry out the plan", detail: gated ? "This step may affect people or systems outside this device, so it needs your explicit approval first." : "Complete the agreed work inside the approved scope.", requiresApproval: gated },
    { title: "Review and report", detail: "Verify the result, note anything unresolved, and report back before closing.", requiresApproval: false },
  ].map((step) => ({ id: uid(), status: "pending", approved: !step.requiresApproval, ...step }));
  return { id: uid(), goal, createdAt: Date.now(), steps };
}
function sanitize(list) {
  return (Array.isArray(list) ? list : [])
    .filter((t) => t && typeof t.goal === "string" && Array.isArray(t.steps))
    .map((t) => ({
      id: typeof t.id === "string" ? t.id : uid(),
      goal: t.goal.slice(0, MAX_GOAL_CHARS),
      createdAt: Number(t.createdAt) || 0,
      steps: t.steps.filter((s) => s && typeof s.title === "string").map((s) => ({
        id: typeof s.id === "string" ? s.id : uid(),
        title: s.title.slice(0, 200),
        detail: typeof s.detail === "string" ? s.detail.slice(0, 500) : "",
        requiresApproval: Boolean(s.requiresApproval),
        approved: Boolean(s.approved) || !s.requiresApproval,
        status: s.status === "done" ? "done" : "pending",
      })),
    }))
    .slice(0, MAX_TASKS);
}
export function loadTasks() {
  try { return sanitize(JSON.parse(localStorage.getItem(AGENT_TASKS_KEY) || "[]")); } catch { return []; }
}
export function saveTasks(list) {
  try {
    if (!list.length) localStorage.removeItem(AGENT_TASKS_KEY);
    else localStorage.setItem(AGENT_TASKS_KEY, JSON.stringify(sanitize(list)));
    notifyStorageChange(AGENT_TASKS_KEY);
    return true;
  } catch { return false; }
}
export function canComplete(step) {
  return !step.requiresApproval || step.approved;
}
