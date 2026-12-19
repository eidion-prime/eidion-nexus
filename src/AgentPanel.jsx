import { useRef, useState } from "react";
import { executeStep, isGated, planViaWorker } from "./agentRuntime";
import "./AgentPanel.css";

export default function AgentPanel() {
  const [goal, setGoal] = useState("");
  const [steps, setSteps] = useState([]);
  const [source, setSource] = useState("");
  const [running, setRunning] = useState(false);
  const [report, setReport] = useState("");
  const approvalRef = useRef(null);
  function updateStep(index, patch) {
    setSteps((previous) => previous.map((step, i) => (i === index ? { ...step, ...patch } : step)));
  }
  function waitApproval(index) {
    updateStep(index, { status: "waiting approval" });
    return new Promise((resolve) => { approvalRef.current = resolve; });
  }
  async function runAgent(event) {
    event.preventDefault();
    const cleanGoal = goal.trim();
    if (!cleanGoal || running) return;
    setRunning(true); setReport(""); setSteps([]); setSource("Planning with Worker AI…");
    let plan;
    try { plan = await planViaWorker(cleanGoal); }
    catch { plan = { steps: [], source: "Planning failed" }; }
    const planned = plan.steps.map((step) => ({ ...step, status: "pending", result: "" }));
    setSteps(planned); setSource(plan.source);
    let done = 0; let rejected = 0; let failed = 0;
    for (let index = 0; index < planned.length; index += 1) {
      const step = planned[index];
      if (isGated(step)) {
        const approved = await waitApproval(index);
        if (!approved) { rejected += 1; updateStep(index, { status: "rejected", result: "Not executed — approval denied." }); continue; }
        updateStep(index, { status: "approved" });
      }
      updateStep(index, { status: "running" });
      try {
        const result = await executeStep(step, cleanGoal);
        done += 1; updateStep(index, { status: "done", result });
      } catch (error) {
        failed += 1; updateStep(index, { status: "error", result: String(error && error.message ? error.message : error) });
      }
    }
    setReport("Agent report: " + done + " step(s) completed, " + rejected + " gated step(s) rejected, " + failed + " failed. Safe tools ran inside EIDION; external/send/spend/delete actions were approval-gated and no external system was contacted from the browser.");
    setRunning(false);
  }
  return (
    <section className="agent-panel" aria-label="EIDION agent mode">
      <p className="agent-kicker">EIDION AGENT MODE</p>
      <h2>Agent</h2>
      <p>Give EIDION a goal. The Worker AI breaks it into steps; EIDION executes safe in-browser tools itself and opens the Virtual Computer apps it uses. Approval is required before external, send, spend or delete steps.</p>
      <form onSubmit={runAgent} className="agent-form">
        <input aria-label="Agent goal" value={goal} onChange={(event) => setGoal(event.target.value)} placeholder="Research EIDION, bookmark it, save a note, create tasks, then send a summary" maxLength={500} />
        <button type="submit" disabled={running || !goal.trim()}>{running ? "Agent running…" : "Run agent"}</button>
      </form>
      {source ? <p className="agent-source">{source}</p> : null}
      {steps.length ? (
        <ol className="agent-steps">
          {steps.map((step, index) => (
            <li key={index} className={"agent-step status-" + step.status.replace(/\s/g, "-")}>
              <div><strong>{index + 1}. {step.title}</strong><span>{step.tool} · {step.status}</span></div>
              {step.detail ? <p>{step.detail}</p> : null}
              {step.result ? <p className="agent-result">{step.result}</p> : null}
              {step.status === "waiting approval" ? (
                <div className="agent-approval">
                  <strong>Approval required before this step.</strong>
                  <button type="button" onClick={() => approvalRef.current && approvalRef.current(true)}>Approve step</button>
                  <button type="button" onClick={() => approvalRef.current && approvalRef.current(false)}>Reject step</button>
                </div>
              ) : null}
            </li>
          ))}
        </ol>
      ) : null}
      {report ? <p className="agent-report" role="status">{report}</p> : null}
      <p className="agent-note">Tools: search omnibox, bookmark, memory note, notes, files, task list, safe terminal, open Virtual Computer apps. No keys in the frontend.</p>
    </section>
  );
}
