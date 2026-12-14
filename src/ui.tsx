import { useEffect, useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import type { CaseRecord } from "./domain.js";
import type { Evidence, Mode } from "./workflow.js";
import { destinations } from "./frame.js";
import "./design.css";
import "./style.css";

type Run = { id: string; mode: Mode; status: string; evidence?: Evidence; error?: string; decision?: string; reason?: string; superseded?: boolean };
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.message ?? "Request failed.");
  return data as T;
}

function App() {
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [selected, setSelected] = useState(location.hash.slice(1) || "AB-104");
  const [loadingRuns, setLoadingRuns] = useState(true);
  const [runs, setRuns] = useState<Run[]>([]);
  const [active, setActive] = useState("");
  const [mode, setMode] = useState<Mode>("fixture");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [key, setKey] = useState("");
  const [decision, setDecision] = useState("Confirm exception");
  const [reason, setReason] = useState("");
  const [acknowledged, setAcknowledged] = useState<string[]>([]);
  const [pdf, setPdf] = useState("");
  const record = cases.find(item => item.id === selected);
  const run = runs.find(item => item.id === active) ?? runs[0];
  const evidence = run?.evidence;
  const findings = evidence?.findings ?? (evidence?.finding
    ? [{ ...evidence.finding, code: evidence.finding.code ?? "legacy_finding" }] : []);
  const refresh = (id: string) => request<Run[]>(`/api/cases/${encodeURIComponent(id)}/runs`).then(setRuns);
  useEffect(() => { request<CaseRecord[]>("/api/cases").then(setCases).catch(error => setMessage(error.message)); }, []);
  useEffect(() => {
    let current = true; setLoadingRuns(true);
    request<Run[]>(`/api/cases/${encodeURIComponent(selected)}/runs`)
      .then(data => { if (current) setRuns(data); }).catch(error => { if (current) setMessage(error.message); }).finally(() => { if (current) setLoadingRuns(false); });
    return () => { current = false; };
  }, [selected]);

  async function analyze() {
    setBusy(true); setMessage("Analyzing case…");
    try {
      const { id } = await request<{ id: string }>(`/api/cases/${selected}/runs`, {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mode })
      });
      const completed = await request<Run[]>(`/api/cases/${selected}/runs`);
      setReason(""); setPdf(""); setRuns(completed); setActive(id); setAcknowledged([]);
      setMessage(completed.find(item => item.id === id)?.status === "failed"
        ? "Analysis failed. See the error below and start another run."
        : "Analysis complete. Evidence is ready for review.");
    } catch (error) { setMessage((error as Error).message); }
    finally { setBusy(false); }
  }
  async function review(event: FormEvent) {
    event.preventDefault();
    if (!run) return;
    setBusy(true);
    try {
      await request(`/api/runs/${run.id}/review`, {
        method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
        body: JSON.stringify({ decision, reason, acknowledgedFindings: acknowledged })
      });
      await refresh(selected); setMessage("Review saved."); setReason(""); setKey("");
    } catch (error) { setMessage((error as Error).message); }
    finally { setBusy(false); }
  }
  return <><a className="skip" href="#content">Skip to content</a><header className="mast"><div className="bar"><strong className="brand">AuditBridge</strong><nav aria-label="Workspace">{destinations.map(([href,label,name]) => <a key={href} href={href} aria-label={name} aria-current={href === "/" ? "page" : undefined}>{label}</a>)}</nav></div></header>
    <div className="layout"><aside><h2>Case queue</h2>{cases.map(item => <button key={item.id} disabled={busy}
      aria-pressed={selected === item.id} className={selected === item.id ? "case chosen" : "case"} onClick={() => {
        location.hash = item.id; setSelected(item.id); setRuns([]); setActive(""); setPdf(""); setReason(""); setKey(""); setMessage(""); setAcknowledged([]);
      }}><b>{item.id}</b><span>{item.supplier}</span></button>)}</aside>
      <main id="content"><div className="intro"><div><p className="kicker">Accounts payable · Synthetic demo</p><h1>{record?.id ?? "Case workspace"}</h1>
      <p className="supplier">{record?.supplier}</p></div><div className="actions"><label>Analysis mode <select value={mode} disabled={busy}
      onChange={event => setMode(event.target.value as Mode)}><option value="fixture">Recorded fixture</option>
      <option value="rules">Rules only</option><option value="live">Live model</option></select></label>
      <button className="primary" disabled={!record || busy} onClick={analyze}>Run analysis</button></div></div>
      <div role="status">{message}</div>{mode === "live" && <p className="notice">Running this mode sends a model request and may incur provider charges.</p>}
      {record && <div className="facts"><div><small>Expedited freight</small><b>{new Intl.NumberFormat("en", { style: "currency", currency: record.currency }).format(record.feeCents / 100)}</b></div>
      <div><small>Units invoiced / received</small><b>{record.invoiceQuantity} / {record.receivedQuantity}</b></div>
      <div><small>Shipment</small><b>{record.shipment.slice(0, 10)}</b></div></div>}
      {run && <section><p className="kicker">Analysis history</p><label>Analysis run <select value={run.id} onChange={event => { setActive(event.target.value); setReason(""); setMessage(""); setPdf(""); setAcknowledged([]); }}>
      {runs.map(item => <option value={item.id} key={item.id}>{item.mode} · {item.status} · {item.id.slice(0, 8)}</option>)}</select></label>
      {run.error && <p role="alert">{run.error}</p>}{run.superseded && <p>Superseded by newer evidence.</p>}
      {evidence && <><p className="flag">{run.mode === "fixture" ? "Recorded fixture" : run.mode === "live" ? "Live model run" : "Rules only"} · {run.status}</p><h2>{evidence.finding.label}</h2><p>{evidence.finding.reason}</p>
        <p>Purchasing approval: {evidence.record.approval ?? "No record available"}</p>
        <div className="actions"><button onClick={() => setPdf(`/api/runs/${run.id}/invoice.pdf#page=1`)}>Invoice · page 1</button>
        {evidence.clause && <button onClick={() => setPdf(`/api/contract.pdf#page=${evidence.clause?.page}`)}>{evidence.clause.version} · page {evidence.clause.page}</button>}</div>
        {evidence.clause && <blockquote>{evidence.clause.text}</blockquote>}
        {pdf && <><p><a href={pdf} target="_blank" rel="noreferrer">Open source PDF in a new tab</a></p><iframe title="Source PDF" src={pdf} /></>}
        {run.decision && <p><b>{run.decision}</b> · {run.reason}</p>}
        <p className="actions"><a href={`/api/runs/${run.id}/export?format=html`} target="_blank" rel="noreferrer">Open workpaper</a>
        <a href={`/api/runs/${run.id}/export`} download>Download JSON</a></p></>}
      {run.status === "awaiting review" && !run.superseded && <form onSubmit={review}><h3>Record review</h3><fieldset><legend>Findings reviewed · {acknowledged.length} / {findings.length}</legend>
      {findings.map(finding => <label key={finding.code}>
        <span><input type="checkbox" checked={acknowledged.includes(finding.code)} onChange={event =>
          setAcknowledged(current => event.target.checked ? [...current, finding.code] : current.filter(code => code !== finding.code))} />
          Reviewed · {finding.reason}</span></label>)}</fieldset>
      <label>Reviewer key <input type="password" value={key} onChange={event => setKey(event.target.value)} required /></label>
      <label>Decision <select value={decision} onChange={event => setDecision(event.target.value)}>
      {["Confirm exception", "Dismiss finding", "Request evidence"].map(item => <option key={item}>{item}</option>)}</select></label>
      <label>Reason <textarea value={reason} onChange={event => setReason(event.target.value)} required /></label>
      <button disabled={busy || findings.some(finding => !acknowledged.includes(finding.code))} className="primary">Save invoice review</button></form>}
      </section>}
      {loadingRuns && <p>Loading analysis history…</p>}{!run && !loadingRuns && record && !message && <section><h2>Ready to reconcile</h2><p>Run an analysis to match transaction records with contract evidence.</p></section>}
      </main></div></>;
}
createRoot(document.getElementById("root")!).render(<App />);
