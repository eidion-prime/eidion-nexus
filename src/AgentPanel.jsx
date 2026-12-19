import { useEffect, useState } from "react";
import { canComplete, createPlan, loadTasks, saveTasks } from "./agentTasks";
import "./AgentPanel.css";

export default function AgentPanel() {
  const [goal, setGoal] = useState("");
  const [tasks, setTasks] = useState(loadTasks);
  useEffect(() => { saveTasks(tasks); }, [tasks]);
  function addPlan(event) {
    event.preventDefault();
    const plan = createPlan(goal);
    if (!plan) return;
    setTasks((previous) => [plan, ...previous].slice(0, 30));
    setGoal("");
  }
  function updateStep(taskId, stepId, patch) {
    setTasks((previous) => previous.map((task) => task.id !== taskId ? task : { ...task, steps: task.steps.map((step) => step.id === stepId ? { ...step, ...patch } : step) }));
  }
  return (
    <section className="agent-panel" aria-label="EIDION agent planner">
      <div className="agent-heading">
        <div>
          <p className="agent-kicker">EIDION AGENT</p>
          <h2>Agent planner</h2>
          <p>Planning only. EIDION will not execute steps without your approval. Plans stay on this device.</p>
        </div>
        <span className="agent-count">{tasks.length}</span>
      </div>
      <form className="agent-form" onSubmit={addPlan}>
        <input aria-label="Agent goal" placeholder="Describe a goal, e.g. Research venues and send a summary email" value={goal} maxLength={500} onChange={(event) => setGoal(event.target.value)} />
        <button type="submit" disabled={!goal.trim()}>Create plan</button>
      </form>
      {tasks.length ? (
        <div className="agent-actions">
          <button type="button" onClick={() => setTasks([])}>Clear all plans</button>
        </div>
      ) : <p className="agent-empty">No plans yet. Describe a goal above.</p>}
      {tasks.map((task) => (
        <article className="agent-task" key={task.id}>
          <div className="agent-task-heading">
            <h3>{task.goal}</h3>
            <button type="button" aria-label={"Delete plan " + task.goal} onClick={() => setTasks((previous) => previous.filter((item) => item.id !== task.id))}>Delete plan</button>
          </div>
          <ol className="agent-steps">
            {task.steps.map((step) => (
              <li key={step.id} className={step.status === "done" ? "done" : ""}>
                <div className="agent-step-text">
                  <strong>{step.title}</strong>
                  <span>{step.detail}</span>
                  {step.requiresApproval ? <span className="agent-gate">{step.approved ? "Approval granted" : "Approval required before this step"}</span> : null}
                </div>
                <div className="agent-step-actions">
                  {step.requiresApproval && !step.approved ? (
                    <button type="button" onClick={() => updateStep(task.id, step.id, { approved: true })}>Approve step</button>
                  ) : null}
                  <button type="button" disabled={!canComplete(step) || step.status === "done"} onClick={() => updateStep(task.id, step.id, { status: "done" })}>
                    {step.status === "done" ? "Done" : "Mark done"}
                  </button>
                </div>
              </li>
            ))}
          </ol>
        </article>
      ))}
    </section>
  );
}
