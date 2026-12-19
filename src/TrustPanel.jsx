import { useState } from "react";
const API = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const host = (() => { try { return API ? new URL(API).host : "not configured"; } catch { return API; } })();
const card = { background: "rgba(10,16,30,.72)", border: "1px solid rgba(212,175,55,.35)", borderRadius: 16, padding: 16, margin: "14px auto", maxWidth: 980, textAlign: "left", color: "#dbeafe", lineHeight: 1.55 };
const h2 = { color: "#f3d27a", margin: "0 0 8px", fontSize: 20 };
const btn = { background: "rgba(212,175,55,.16)", color: "#f3d27a", border: "1px solid rgba(212,175,55,.6)", borderRadius: 999, padding: "8px 14px", cursor: "pointer", fontWeight: 600 };
const mono = { fontFamily: "ui-monospace, monospace", fontSize: 12, background: "rgba(0,0,0,.35)", borderRadius: 10, padding: 10, overflowX: "auto", whiteSpace: "pre-wrap", wordBreak: "break-word" };
const link = { color: "#7dd3fc" };
function BackendProof() {
  const [busy, setBusy] = useState("");
  const [out, setOut] = useState("Not tested yet in this session. Press a test button — results below are measured live in your browser, not pre-written.");
  async function run(kind) {
    if (!API) { setOut("VITE_API_URL is not configured in this build, so no backend can be tested."); return; }
    setBusy(kind); const t0 = performance.now();
    try {
      const res = kind === "health"
        ? await fetch(`${API}/api/health`)
        : await fetch(`${API}/api/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: "Reply with exactly: EIDION OK", history: [] }) });
      const ms = Math.round(performance.now() - t0);
      const text = await res.text(); let data = null; try { data = JSON.parse(text); } catch {}
      const fields = data ? Object.entries(data).filter(([k]) => ["status","provider","model","version","ok","reply"].includes(k)).map(([k,v]) => `${k}: ${String(v).slice(0,160)}`).join("\n") : text.slice(0,300);
      setOut(`${kind === "health" ? "GET /api/health" : "POST /api/chat (test ping)"}\nHTTP ${res.status} · latency ${ms} ms · host ${host}\n${fields || "(empty response body)"}`);
    } catch (e) { setOut(`${kind} test failed after ${Math.round(performance.now()-t0)} ms: ${e.message}. The backend may be offline or blocking this origin — this panel reports that honestly instead of faking a green status.`); }
    setBusy("");
  }
  return (<section style={card} aria-labelledby="backend-proof-h">
    <h2 id="backend-proof-h" style={h2}>Live backend proof</h2>
    <p>Chat runs on a Cloudflare Worker backend at <strong>{host}</strong> (configured via VITE_API_URL). Provider and model are whatever the backend reports in its response — the chat header shows the active provider, and the test below prints the raw fields returned.</p>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      <button type="button" style={btn} disabled={!!busy} aria-busy={busy === "health"} onClick={() => run("health")}>{busy === "health" ? "Testing…" : "Test health"}</button>
      <button type="button" style={btn} disabled={!!busy} aria-busy={busy === "chat"} onClick={() => run("chat")}>{busy === "chat" ? "Pinging…" : "Send test ping"}</button>
    </div>
    <pre style={mono} aria-live="polite">{out}</pre>
  </section>);
}
const FEATURES = [
  ["Chat + streaming", "Ask in the chat panel; replies stream token by token from the Worker.", "Demo output: \"EIDION OK\" (use Send test ping above for a live one)"],
  ["Neural Core zoom", "Wheel, two-finger pinch, +/− buttons, R or 0 to reset. Camera distance is clamped 3–9 with smooth damping.", "Demo: press + twice — the brain dollies in; R restores framing"],
  ["Hand gestures (opt-in)", "Hand control button requests the camera. MediaPipe Hands runs on-device; preview is hidden by default with a tiny green indicator and Show/Hide preview toggle.", "Demo gestures: pinch=zoom · open palm=pause · swipe=rotate · fist=reset"],
  ["Advanced suite", "The Advanced button in the dock opens the suite panels already in the app (agents, tools, memory and settings surfaces).", "Demo: tap Advanced in the bottom dock, then Back to return"],
  ["Voice + media", "Where your browser supports it, voice input/output and media attachments are available from the chat composer.", "Demo: tap the mic in the composer and dictate a prompt"],
];
function SuiteDocs() {
  return (<section style={card} aria-labelledby="suite-h">
    <h2 id="suite-h" style={h2}>Advanced suite — docs & demo outputs</h2>
    {FEATURES.map(([name, doc, demo]) => (<article key={name} style={{ borderTop: "1px solid rgba(255,255,255,.12)", padding: "10px 0" }}>
      <h3 style={{ margin: "0 0 4px", color: "#fff" }}>{name}</h3><p style={{ margin: 0 }}>{doc}</p><p style={{ margin: "4px 0 0", color: "#a5f3fc" }}>{demo}</p>
    </article>))}
    <p>Demo outputs above are labelled examples of what each feature produces; the backend panel above and the chat itself give live, unscripted output.</p>
  </section>);
}
function Privacy() {
  return (<section style={card} id="privacy" aria-labelledby="privacy-h">
    <h2 id="privacy-h" style={h2}>Privacy policy</h2>
    <ul>
      <li><strong>Camera:</strong> opt-in only, processed on-device (MediaPipe in your browser). Video is never uploaded, recorded, or stored. Preview is hidden by default; Stop camera ends all tracks.</li>
      <li><strong>Chat:</strong> messages you send go to the Worker backend above and its AI provider to generate replies. Do not paste secrets you would not send to an AI service.</li>
      <li><strong>Local data:</strong> preferences and chat history features use your browser storage on this device; clearing site data removes them.</li>
      <li><strong>Tracking:</strong> this static site sets no advertising cookies and runs no third-party analytics scripts. The only third-party code loaded on demand is the MediaPipe CDN when you enable hand control.</li>
      <li><strong>Hosting:</strong> GitHub Pages serves the frontend; Cloudflare Workers run the backend. Their platform logs are governed by their policies.</li>
    </ul>
    <p>Audit / open source: frontend source is public at <a style={link} href="https://github.com/eidion-prime/eidion-nexus" target="_blank" rel="noreferrer">github.com/eidion-prime/eidion-nexus</a> — read every line that runs in your browser, check the Actions deploy history, and diff releases. No independent security audit has been commissioned yet; that is stated plainly rather than implied.</p>
  </section>);
}
function Pricing() {
  return (<section style={card} id="pricing" aria-labelledby="pricing-h">
    <h2 id="pricing-h" style={h2}>Pricing, changelog & benchmarks — honest edition</h2>
    <p><strong>Pricing: free ($0).</strong> No paid tier, no card, no trial clock. Running costs are kept at $0 on free tiers (GitHub Pages, Cloudflare Workers free plan, free MediaPipe CDN). If that ever changes, it will be announced here before any charge exists.</p>
    <p><strong>Domain:</strong> this site uses the free github.io address. A custom domain is pending owner approval and would cost money, so nothing has been spent and no domain has been bought.</p>
    <h3 style={{ color: "#fff" }}>Changelog (recent)</h3>
    <ul>
      <li>2026-12-20 — Camera preview hidden by default with minimized indicator + show/hide toggle.</li>
      <li>2026-12-20 — Neural Core zoom (wheel/pinch/buttons/reset) and on-device hand gestures.</li>
      <li>2026-12-20 — This trust panel: live backend proof, suite docs, privacy, pricing.</li>
    </ul>
    <h3 style={{ color: "#fff" }}>Benchmarks</h3>
    <p>No independent benchmarks exist yet, so none are claimed. What you can measure yourself: the health/test-ping latency above (live, from your device), and the production JS bundle size reported by the build in the public Actions logs. Treat any future benchmark here as reproducible or it will not be posted.</p>
  </section>);
}
export default function TrustPanel() {
  return (<div>
    <BackendProof />
    <SuiteDocs />
    <Privacy />
    <Pricing />
    <footer style={{ ...card, textAlign: "center" }} aria-label="Site footer">
      <nav aria-label="Footer" style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" }}>
        <a style={link} href="#privacy">Privacy</a>
        <a style={link} href="#pricing">Pricing</a>
        <a style={link} href="https://github.com/eidion-prime/eidion-nexus" target="_blank" rel="noreferrer">Open source / audit</a>
        <a style={link} href="https://github.com/eidion-prime/eidion-nexus/issues" target="_blank" rel="noreferrer">Contact (GitHub issues)</a>
      </nav>
      <p><strong>Terms:</strong> EIDION NEXUS is provided free, as-is, without warranty. AI replies can be wrong — verify important answers. Do not use it for unlawful purposes or to submit other people's private data. Features may change or stop without notice while costs stay at $0.</p>
      <p><strong>License:</strong> frontend code is public in the repository above; see the repository for license terms before reusing code or assets. Third-party libraries keep their own licenses.</p>
      <p>Contact: open an issue on the public repository. Custom domain pending owner approval — no spend has been made.</p>
    </footer>
  </div>);
}
