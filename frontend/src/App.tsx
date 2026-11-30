import { useEffect,useRef,useState,lazy,Suspense } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  ChevronRight,
  FileText,
  FlaskConical,
  LayoutDashboard,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Upload,
  Wallet,
  X,
  Download,
  Copy,
  LoaderCircle,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import {
  api,
  money,
  defaultScenarios,
  emptyScenario,
  paymentKinds,
} from "./types";
import type {
  Analysis,
  CashEvent,
  Deal,
  Extraction,
  Kind,
  Options,
  Report,
  Scenario,
  Solution,
} from "./types";
const CashChart=lazy(() => import("./Chart"));
type View=
  "overview"|"setup"|"timeline"|"stress"|"counteroffer"|"report";
const today=() => new Intl.DateTimeFormat("en-CA").format(new Date());
const blankDeal=(): Deal => ({
  name: "Untitled deal",
  currency: "INR",
  opening_cash: "",
  opening_date: today(),
  contract_value: "",
  reserve: "",
  events: [],
  confirmed: false,
  notes: "",
});
const blankOptions=(date=today()): Options => ({
  max_advance_pct: 60,
  step_pct: 1,
  advance_date: date,
  milestone_pct: 0,
  milestone_date: null,
  final_date: null,
  protect_scenario: null,
});
const links=[
  { id: "overview",icon: LayoutDashboard,label: "Overview" },
  { id: "setup",icon: FileText,label: "Deal & inputs" },
  { id: "timeline",icon: Wallet,label: "Cash timeline" },
  { id: "stress",icon: FlaskConical,label: "Stress tests" },
  { id: "counteroffer",icon: SlidersHorizontal,label: "Counteroffer" },
  { id: "report",icon: ShieldCheck,label: "Report" },
] as const;

function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint? <small>{hint}</small>:null}
    </label>
  );
}
function Empty({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="panel empty">
      <div className="empty-icon">
        <FileText size={28} />
      </div>
      <h2>{title}</h2>
      <p>{children}</p>
    </section>
  );
}

export default function App() {
  const [view,setView]=useState<View>("overview");
  const [deal,setDeal]=useState<Deal>(blankDeal);
  const [analysis,setAnalysis]=useState<Analysis|null>(null);
  const [solution,setSolution]=useState<Solution|null>(null);
  const [report,setReport]=useState<Report|null>(null);
  const [draft,setDraft]=useState("");
  const [extraction,setExtraction]=useState<Extraction|null>(null);
  const [text,setText]=useState("");
  const [options,setOptions]=useState<Options>(blankOptions);
  const [custom,setCustom]=useState<Scenario>({ ...emptyScenario });
  const [busy,setBusy]=useState("");
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [aiConfigured,setAIConfigured]=useState(false);
  const [sample,setSample]=useState(false);
  const upload=useRef<HTMLInputElement>(null);
  const dealInputs=useRef<HTMLFieldSetElement>(null);
  const stressInputs=useRef<HTMLFieldSetElement>(null);
  const solverInputs=useRef<HTMLFieldSetElement>(null);
  useEffect(() => {
    api<{ ai_configured: boolean; }>("/health")
      .then((r) => setAIConfigured(r.ai_configured))
      .catch(() =>
        setError(
          "The backend is unavailable. Start the API server using the README instructions.",
        ),
      );
  },[]);
  useEffect(() => {
    if(!notice) return;
    const timer=setTimeout(() => setNotice(""),4000);
    return () => clearTimeout(timer);
  },[notice]);
  // Step 2 of intake: after an upload/extraction, bring the review
  // panel into view so the user verifies (and edits) the fields.
  useEffect(() => {
    if(!extraction) return;
    document
      .getElementById("extraction-review")
      ?.scrollIntoView({ behavior: "smooth",block: "start" });
  },[extraction]);
  useEffect(() => {
    window.scrollTo({ top: 0,behavior: "auto" });
  },[view]);
  const currency=deal.currency;
  const fmt=(v: string|number) => money(v,currency);
  function clearResults() {
    setAnalysis(null);
    setSolution(null);
    setReport(null);
    setDraft("");
  }
  function edit(next: Partial<Deal>) {
    setDeal((prev) => ({
      ...prev,
      ...next,
      confirmed: false,
      term_evidence:
        next.term_evidence||
        (next.contract_value!==undefined||next.currency!==undefined
          ? prev.term_evidence?.map((source) => ({
            ...source,
            status: "user_corrected" as const,
          }))
          :prev.term_evidence),
    }));
    clearResults();
    setError("");
  }
  function changeOptions(next: Partial<Options>) {
    setOptions((prev) => ({ ...prev,...next }));
    setSolution(null);
    setReport(null);
    setDraft("");
  }
  function patchEvent(id: string,next: Partial<CashEvent>) {
    edit({
      events: deal.events.map((e) =>
        e.id===id
          ? {
            ...e,
            ...next,
            source: e.source
              ? { ...e.source,status: "user_corrected" }
              :undefined,
          }
          :e,
      ),
    });
  }
  async function perform(label: string,fn: () => Promise<void>) {
    setBusy(label);
    setError("");
    try {
      await fn();
    } catch(e) {
      setError(
        e instanceof Error
          ? e.message
          :"Something went wrong. Please try again.",
      );
    } finally {
      setBusy("");
    }
  }
  async function loadSample() {
    await perform("Loading fictional example",async () => {
      const data=await api<{ deal: Deal; contract_text: string; }>("/sample");
      setDeal(data.deal);
      setText(data.contract_text);
      setOptions(blankOptions(data.deal.opening_date));
      setExtraction(null);
      clearResults();
      setCustom({ ...emptyScenario });
      setSample(true);
      setView("setup");
      setNotice(
        "Example loaded. Review and confirm the inputs.",
      );
    });
  }
  function startNew() {
    setDeal(blankDeal());
    setText("");
    setExtraction(null);
    clearResults();
    setOptions(blankOptions());
    setCustom({ ...emptyScenario });
    setNotice("");
    setSample(false);
    setView("setup");
    setError("");
  }
  function useExtraction(result: Extraction) {
    setExtraction(result);
    if(result.opening_date)
      setOptions((prev) => ({ ...prev,advance_date: result.opening_date! }));
    edit({
      contract_value: result.contract_value||deal.contract_value,
      currency: result.currency||deal.currency,
      opening_cash: result.opening_cash||deal.opening_cash,
      reserve: result.reserve||deal.reserve,
      opening_date: result.opening_date||deal.opening_date,
      term_evidence: result.fields.map((f) => f.source),
      events: [
        ...result.payments,
        ...(result.costs?.length
          ? result.costs
          :deal.events.filter((e) => !paymentKinds.includes(e.kind))),
      ],
      notes:
        result.warnings.length&&deal.notes
          ? `${deal.notes}\n${result.warnings.join("\n")}`
          :result.warnings.join("\n")||deal.notes,
    });
    setNotice(
      "Review the extracted terms, then confirm your inputs.",
    );
  }
  async function extractText() {
    await perform("Reading payment terms",async () =>
      useExtraction(
        await api<Extraction>("/extract/text",{
          text,
          name: "Pasted payment terms",
        }),
      ),
    );
  }
  async function extractFile(file: File) {
    const form=new FormData();
    form.append("file",file);
    await perform("Reading your document",async () =>
      useExtraction(await api<Extraction>("/extract/upload",undefined,form)),
    );
  }
  function validateInputs(section: HTMLFieldSetElement|null) {
    const controls=section?.querySelectorAll<
      HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement
    >("input, select, textarea");
    const invalid=Array.from(controls||[]).find((control) => !control.checkValidity());
    if(invalid) {
      const label=invalid.getAttribute("aria-label")||
        invalid.labels?.[0]?.querySelector("span")?.textContent||"this field";
      setError(invalid.validity.valueMissing
        ? `Enter ${label.toLowerCase()}.`
        :`Check ${label.toLowerCase()}: ${invalid.validationMessage}`);
      invalid.reportValidity();
      return false;
    }
    return true;
  }
  async function calculate(target: View="timeline") {
    if(!validateInputs(dealInputs.current)) return;
    await perform("Calculating the dated ledger",async () => {
      const data=await api<Analysis>("/analyze",{
        deal,
        scenarios: defaultScenarios,
      });
      setAnalysis(data);
      setView(target);
    });
  }
  async function runCustom() {
    if(!validateInputs(stressInputs.current)) return;
    await perform("Testing your assumptions",async () => {
      const result=await api<Analysis>("/analyze",{
        deal,
        scenarios: [...defaultScenarios,custom],
      });
      setAnalysis(result);
      setReport(null);
      setDraft("");
    });
  }
  async function findTerms() {
    if(!validateInputs(solverInputs.current)) return;
    await perform("Searching and verifying schedules",async () => {
      setSolution(await api<Solution>("/solve",{ deal,options }));
      setReport(null);
      setDraft("");
    });
  }
  async function buildReport() {
    await perform("Preparing evidence and calculations",async () => {
      const data=await api<Report>("/report",{
        deal,
        scenarios:
          analysis?.scenarios.map((s) => s.assumptions)||defaultScenarios,
        options: solution? options:null,
      });
      setReport(data);
      setDraft(data.draft);
    });
  }
  function download(name: string,content: string,type="text/markdown") {
    const url=URL.createObjectURL(new Blob([content],{ type }));
    const a=document.createElement("a");
    a.href=url;
    a.download=name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  }
  function addEvent(kind: Kind) {
    edit({
      events: [
        ...deal.events,
        {
          id: crypto.randomUUID(),
          label:
            kind==="expense"
              ? "Project expense"
              :kind==="other_inflow"
                ? "Other receipt"
                :"Payment",
          date: deal.opening_date,
          amount: "",
          kind,
        },
      ],
    });
  }
  function confirm(checked: boolean) {
    setDeal((prev) => ({
      ...prev,
      confirmed: checked,
      term_evidence: prev.term_evidence?.map((s) => ({
        ...s,
        status:
          s.status==="user_corrected"? "user_corrected":"user_confirmed",
      })),
      events: prev.events.map((e) => ({
        ...e,
        source: e.source
          ? {
            ...e.source,
            status:
              e.source.status==="user_corrected"
                ? "user_corrected"
                :"user_confirmed",
          }
          :null,
      })),
    }));
    clearResults();
  }
  const titles: Record<View,{ title: string; sub: string; }>=
  {
    overview: {
      title: analysis? deal.name:"Can you afford this deal?",
      sub: analysis? "Your cash position under the confirmed payment terms.":"Check whether your cash will cover costs before the customer pays.",
    },
    setup: {
      title: "Deal & inputs",
      sub: "Add your terms and costs. Review before calculating.",
    },
    timeline: {
      title: "Cash timeline",
      sub: "Your balance after each payment and cost.",
    },
    stress: {
      title: "Stress tests",
      sub: "What if payments are late or costs rise? Scenarios, not predictions.",
    },
    counteroffer: {
      title: "Find better terms",
      sub: "Find the smallest tested advance that maintains your cash reserve.",
    },
    report: {
      title: "Decision report",
      sub: "Save your analysis and review a negotiation draft.",
    },
  };

  function resultSummary() {
    if(!analysis) return null;
    return (
      <div className="metrics">
        <article>
          <span>LOWEST BALANCE</span>
          <strong
            className={
              Number(analysis.baseline.minimum_balance)<
                Number(deal.reserve)
                ? "negative"
                :""
            }
          >
            {fmt(analysis.baseline.minimum_balance)}
          </strong>
          <small>On {analysis.baseline.minimum_date}</small>
        </article>
        <article>
          <span>RESERVE GAP</span>
          <strong>{fmt(analysis.baseline.additional_funding)}</strong>
          <small>Reserve target: {fmt(deal.reserve)}</small>
        </article>
        <article>
          <span>CASH RESERVE</span>
          <strong className="metric-status">
            {analysis.baseline.reserve_met? (
              <CheckCircle2 size={23} />
            ):(
              <AlertTriangle size={23} />
            )}
            {analysis.baseline.reserve_met
              ? "Maintained"
              :"Below reserve"}
          </strong>
          <small>Based on your inputs</small>
        </article>
      </div>
    );
  }

  function eventTable(events: CashEvent[],payments: boolean) {
    return (
      <div className="event-list">
        {events.map((event,i) => (
          <div className="event-edit" key={event.id}>
            <span className="row-number">{String(i+1).padStart(2,"0")}</span>
            <Field label="Description">
              <input
                aria-label={`${payments? "Payment":"Cost"} ${i+1} description`}
                value={event.label}
                onChange={(e) =>
                  patchEvent(event.id,{ label: e.target.value })
                }
                required
                maxLength={200}
              />
            </Field>
            <Field label="Type">
              <select
                aria-label={`${payments? "Payment":"Cost"} ${i+1} type`}
                value={event.kind}
                onChange={(e) =>
                  patchEvent(event.id,{ kind: e.target.value as Kind })
                }
              >
                {(payments
                  ? paymentKinds
                  :["expense","other_inflow","other_outflow"]
                ).map((k) => (
                  <option value={k} key={k}>
                    {k.replaceAll("_"," ")}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={`Amount (${currency})`}>
              <input
                aria-label={`${payments? "Payment":"Cost"} ${i+1} amount`}
                type="number"
                min="0"
                step="0.01"
                max="1000000000000"
                value={event.amount}
                onChange={(e) =>
                  patchEvent(event.id,{ amount: e.target.value })
                }
                required
              />
            </Field>
            <Field label="Calendar date">
              <input
                aria-label={`${payments? "Payment":"Cost"} ${i+1} date`}
                type="date"
                min={deal.opening_date}
                value={event.date}
                onChange={(e) => patchEvent(event.id,{ date: e.target.value })}
                required
              />
            </Field>
            <button
              className="icon-button delete"
              aria-label={`Remove ${event.label}`}
              onClick={() =>
                edit({ events: deal.events.filter((e) => e.id!==event.id) })
              }
              type="button"
            >
              <Trash2 size={16} />
            </button>
            {event.source? (
              <details className="row-source">
                <summary>
                  Source evidence · {event.source.document}
                  {event.source.page
                    ? ` · page ${event.source.page}`
                    :""} · {event.source.status.replaceAll("_"," ")}
                </summary>
                <blockquote>{event.source.quote}</blockquote>
                {event.source.status==="user_corrected"? (
                  <small>
                    The current value was edited by you; the original passage is
                    preserved.
                  </small>
                ):null}
              </details>
            ):null}
          </div>
        ))}
        {!events.length? (
          <p className="muted">
            {payments
              ? "Add the customer’s payment schedule. Its total must equal the contract value."
              :"Add delivery costs and any other known cash movements."}
          </p>
        ):null}
      </div>
    );
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Skip to workspace
      </a>
      <aside className="sidebar">
        <button
          className="brand"
          disabled={!!busy}
          onClick={() => setView("overview")}
          aria-label="TermWise overview"
        >
          <span className="brand-mark">
            tw<span>↗</span>
          </span>
          <span>
            TermWise<span className="brand-ai">AI</span>
          </span>
        </button>
        <nav aria-label="Workspace">
          {links.map(({ id,label,icon: Icon }) => (
            <button
              key={id}
              className={`nav-link ${view===id? "active":""}`}
              aria-current={view===id? "page":undefined}
              disabled={!!busy}
              onClick={() => setView(id)}
            >
              <Icon size={18} />
              <span>{label}</span>
              {view===id? <span className="active-dot" />:null}
            </button>
          ))}
        </nav>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div>
            Workspace <ChevronRight size={14} />
            <strong>{links.find((l) => l.id===view)?.label}</strong>
          </div>
          <span className="privacy">
            <span className="status-dot" /> Not saved after refresh
          </span>
        </header>
        <main id="main" tabIndex={-1}>
          {error? (
            <div className="alert error" role="alert">
              <AlertTriangle size={19} />
              <div>
                <strong>Let’s check that input.</strong>
                <pre>{error}</pre>
              </div>
              <button onClick={() => setError("")} aria-label="Dismiss error">
                <X size={18} />
              </button>
            </div>
          ):null}
          {notice? (
            <div className="toast" role="status">
              <CheckCircle2 size={17} />
              {notice}
            </div>
          ):null}
          {busy? (
            <div className="progress" role="status">
              <LoaderCircle size={16} className="spin" />
              {busy}…
            </div>
          ):null}
          <div className="page-heading">
            <div>
              <h1>{titles[view].title}</h1>
              <p className="subtitle">{titles[view].sub}</p>
              {sample&&view!=="setup"? <span className="pill soft">Fictional example</span>:null}
            </div>
            {view!=="overview"||analysis? (
              <button
                className="button secondary compact"
                onClick={startNew}
                disabled={!!busy}
              >
                <Plus size={16} />
                New deal
              </button>
            ):null}
          </div>

          {view==="overview"&&!analysis? (
            <section className="panel start-panel" aria-label="Start a cash-flow analysis">
              <div className="actions">
                <button className="button primary" onClick={startNew} disabled={!!busy}>
                  Analyze a new deal <ArrowUpRight size={18} />
                </button>
                <button className="button secondary" onClick={loadSample} disabled={!!busy}>
                  Try the supplier example <ArrowRight size={16} />
                </button>
              </div>
              <ol className="start-steps" aria-label="How it works">
                <li><FileText size={20} /><span>Add terms & costs</span></li>
                <li><Wallet size={20} /><span>Check your cash</span></li>
                <li><SlidersHorizontal size={20} /><span>Compare payment options</span></li>
              </ol>
              <p className="small muted">Your work stays in this tab. Refreshing clears it.</p>
            </section>
          ):null}

          {view==="overview"&&analysis? (
            <>
              {resultSummary()}
              <section className="panel">
                <h2>{analysis.baseline.reserve_met? "Your reserve is maintained":"Your cash needs support"}</h2>
                <p className="small">
                  {Number(analysis.baseline.cash_shortfall)>0
                    ? `Cash falls ${fmt(analysis.baseline.cash_shortfall)} below zero.`
                    :analysis.baseline.reserve_met
                      ? "The modeled payments cover costs while maintaining your reserve."
                      :"Cash stays at or above zero, but falls below your chosen reserve."}
                  {" "}Lowest balance follows {analysis.baseline.timeline.find((row) => row.balance===analysis.baseline.minimum_balance)?.label||"opening cash"} on {analysis.baseline.minimum_date}.
                </p>
                <div className="actions">
                  <button className="button secondary" onClick={() => setView("timeline")}>View cash timeline <Wallet size={17} /></button>
                  <button className="button primary" onClick={() => setView("counteroffer")}>Find workable terms <ArrowUpRight size={17} /></button>
                </div>
              </section>
            </>
          ):null}

          {view==="setup"? (
            <fieldset ref={dealInputs} className="page-fieldset" disabled={!!busy}>
              {sample? (
                <div className="sample-banner">
                  <FlaskConical size={17} />
                  <span>
                    Fictional supplier example. Review before calculating.
                  </span>
                  <button className="text-button" onClick={startNew}>
                    Clear example <X size={14} />
                  </button>
                </div>
              ):null}
              <div className="setup-grid">
                <section className="panel intake">
                  <div className="panel-heading">
                    <div>
                      <h2>Contract</h2>
                    </div>
                    <FileText size={22} />
                  </div>
                  <button
                    className="upload-zone"
                    onClick={() => upload.current?.click()}
                  >
                    <Upload size={26} />
                    <strong>Upload contract</strong>
                    <span>PDF, DOCX, TXT or Markdown · up to 10 MB</span>
                  </button>
                  <input
                    ref={upload}
                    type="file"
                    accept=".pdf,.docx,.txt,.md"
                    hidden
                    onChange={(e) => {
                      if(e.target.files?.[0])
                        void extractFile(e.target.files[0]);
                      e.target.value="";
                    }}
                  />
                  <p className="small muted">
                    Text PDFs only. Scans need manual entry.
                    {aiConfigured? " Document text is sent to your configured AI provider.":""}
                  </p>
                  <div className="or-divider">OR PASTE THE TERMS</div>
                  <label className="field">
                    <span>Payment clauses</span>
                    <textarea
                      aria-label="Payment clauses"
                      rows={6}
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder="Paste your payment terms here"
                      maxLength={60000}
                    />
                  </label>
                  <button
                    className="button secondary full"
                    onClick={extractText}
                    disabled={!text.trim()||!!busy}
                  >
                    Extract & review terms <ArrowRight size={16} />
                  </button>
                  <div className="provider-note">
                    <span className="status-dot" />
                    {aiConfigured
                      ? "AI extraction: review required"
                      :"Rule-based extraction: no live AI"}
                  </div>
                </section>
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Cash available</h2>
                    </div>
                  </div>
                  <div className="form-grid">
                    <Field label="Deal name">
                      <input
                        value={deal.name}
                        onChange={(e) => edit({ name: e.target.value })}
                        required
                        maxLength={200}
                      />
                    </Field>
                    <Field label="Currency">
                      <select
                        value={currency}
                        onChange={(e) => edit({ currency: e.target.value })}
                      >
                        {["INR","USD","EUR","GBP"].map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </Field>
                    <Field label={`Contract value (${currency})`}>
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        max="1000000000000"
                        value={deal.contract_value}
                        required
                        onChange={(e) =>
                          edit({ contract_value: e.target.value })
                        }
                        placeholder="Enter amount"
                      />
                    </Field>
                    <Field label="Opening cash available on">
                      <input
                        type="date"
                        value={deal.opening_date}
                        required
                        onChange={(e) => {
                          edit({ opening_date: e.target.value });
                          changeOptions({ advance_date: e.target.value });
                        }}
                      />
                    </Field>
                    <Field label={`Opening cash (${currency})`}>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        max="1000000000000"
                        value={deal.opening_cash}
                        required
                        onChange={(e) => edit({ opening_cash: e.target.value })}
                        placeholder="Enter amount"
                      />
                    </Field>
                    <Field
                      label={`Minimum cash reserve (${currency})`}
                      hint="Cash you want to keep available."
                    >
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        max="1000000000000"
                        value={deal.reserve}
                        required
                        onChange={(e) => edit({ reserve: e.target.value })}
                        placeholder="Enter amount"
                      />
                    </Field>
                  </div>
                  <p className="small muted">Use calendar dates; resolve any payment triggers first.</p>
                </section>
              </div>
              {extraction? (
                <section className="panel evidence" id="extraction-review">
                  <div className="panel-heading">
                    <div>
                      <h2>Review extracted terms</h2>
                    </div>
                    <span className="pill soft">
                      {extraction.mode.replaceAll("_"," ")}
                    </span>
                  </div>
                  <p className="small muted">
                    {extraction.mode==="local_rules"
                      ? "Local rule-based extraction, not semantic AI. Review amounts and dates."
                      :"AI-assisted extraction. Check amounts and dates against the source."}
                  </p>
                  {extraction.warnings.length? (
                    <div className="alert warning">
                      <AlertTriangle size={19} />
                      <ul>
                        {extraction.warnings.map((w,i) => (
                          <li key={i}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  ):null}
                  <div className="evidence-grid">
                    {extraction.fields.map((f,i) => (
                      <article className="evidence-card" key={i}>
                        <div>
                          <strong>{f.name}</strong>
                          <span>
                            {f.source.page
                              ? `PAGE ${f.source.page}`
                              :"SOURCE EXCERPT"}
                          </span>
                        </div>
                        <p>{f.value}</p>
                        <blockquote>{f.source.quote}</blockquote>
                      </article>
                    ))}
                  </div>
                  <details>
                    <summary>View document text</summary>
                    {extraction.pages.map((p,i) => (
                      <pre className="source-text" key={i}>
                        {p.page? `Page ${p.page}\n`:""}
                        {p.text}
                      </pre>
                    ))}
                  </details>
                </section>
              ):null}
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Customer payments</h2>
                  </div>
                  <button
                    className="button secondary compact"
                    onClick={() => addEvent("final")}
                  >
                    <Plus size={16} />
                    Add payment
                  </button>
                </div>
                {eventTable(
                  deal.events.filter((e) => paymentKinds.includes(e.kind)),
                  true,
                )}
                <p className="small muted">
                  Payments must add up to the contract value.
                </p>
              </section>
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Costs & other cash</h2>
                  </div>
                  <button
                    className="button secondary compact"
                    onClick={() => addEvent("expense")}
                  >
                    <Plus size={16} />
                    Add cash event
                  </button>
                </div>
                {eventTable(
                  deal.events.filter((e) => !paymentKinds.includes(e.kind)),
                  false,
                )}
              </section>
              <section className="panel">
                <Field label="Notes & assumptions">
                  <textarea
                    rows={3}
                    value={deal.notes}
                    onChange={(e) => edit({ notes: e.target.value })}
                    placeholder="Note uncertain dates, payment conditions, or other assumptions."
                    maxLength={4000}
                  />
                </Field>
                <div className="confirm-row">
                  <label>
                    <input
                      type="checkbox"
                      checked={deal.confirmed}
                      onChange={(e) => confirm(e.target.checked)}
                    />
                    <span>
                      I reviewed the source and confirm the amounts, dates, and assumptions.
                    </span>
                  </label>
                  <button
                    className="button primary"
                    disabled={!deal.confirmed||!!busy}
                    onClick={() => calculate()}
                  >
                    Calculate cash flow <ArrowRight size={17} />
                  </button>
                </div>
              </section>
            </fieldset>
          ):null}

          {["timeline","stress","counteroffer","report"].includes(view)&&
            !analysis? (
            <Empty title="Add your deal first">
              Review and confirm your inputs to see results.
              <br />
              <button
                className="button primary"
                onClick={() => setView("setup")}
              >
                Go to deal & inputs <ArrowRight size={16} />
              </button>
            </Empty>
          ):null}

          {view==="timeline"&&analysis? (
            <>
              {resultSummary()}
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Cash balance</h2>
                  </div>
                  <span className="chart-legend">
                    <span />
                    Baseline <i />
                    Reserve
                  </span>
                </div>
                <Suspense fallback={<p>Loading chart…</p>}>
                  <CashChart
                    result={analysis.baseline}
                    reserve={deal.reserve}
                    currency={currency}
                  />
                </Suspense>
                <p className="small muted">
                  Same-day costs come before receipts. Points show events, not equal time intervals.
                </p>
              </section>
              <section className="panel">
                <div className="panel-heading">
                  <h2>Payments & costs</h2>
                </div>
                <details className="periods">
                  <summary>
                    Reserve breach periods ·{" "}
                    {analysis.baseline.reserve_breach_periods.length}
                  </summary>
                  {analysis.baseline.reserve_breach_periods.map((period,i) => (
                    <p className="small" key={i}>
                      {period.from_date} to{" "}
                      {period.to_date||
                        "not recovered by the last modeled event"}{" "}
                      · maximum gap {fmt(period.maximum_gap)}
                    </p>
                  ))}
                  <p className="small muted">
                    Same-date gaps can occur within a day. Projection ends at the last event.
                  </p>
                </details>
                <div
                  className="table-wrap"
                  tabIndex={0}
                  role="region"
                  aria-label="Cash event ledger"
                >
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Cash event</th>
                        <th>Movement</th>
                        <th>Balance after event</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analysis.baseline.timeline.map((row) => (
                        <tr key={row.id}>
                          <td>{row.date}</td>
                          <td>
                            {row.label}
                            <small>{row.kind.replaceAll("_"," ")}</small>
                          </td>
                          <td
                            className={
                              Number(row.change)<0? "negative":"positive"
                            }
                          >
                            {Number(row.change)>0? "+":""}
                            {fmt(row.change)}
                          </td>
                          <td
                            className={
                              Number(row.balance)<Number(deal.reserve)
                                ? "negative"
                                :""
                            }
                          >
                            {fmt(row.balance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
              <div className="actions end">
                <button
                  className="button secondary"
                  onClick={() => setView("stress")}
                >
                  Test a scenario <FlaskConical size={17} />
                </button>
                <button
                  className="button primary"
                  onClick={() => setView("counteroffer")}
                >
                  Find workable terms <ArrowUpRight size={17} />
                </button>
              </div>
            </>
          ):null}

          {view==="stress"&&analysis? (
            <>
              <div className="scenario-grid">
                {analysis.scenarios.map((s,i) => (
                  <article
                    className={`scenario-card ${s.result.reserve_met? "":"breach"}`}
                    key={i}
                  >
                    <div>
                      <span className="scenario-number">0{i+1}</span>
                      <FlaskConical size={20} />
                    </div>
                    <h2>{s.name}</h2>
                    <p>Lowest projected balance</p>
                    <strong>{fmt(s.result.minimum_balance)}</strong>
                    <small>{fmt(s.minimum_delta)} vs baseline</small>
                    <div className="scenario-footer">
                      <span>
                        {s.result.reserve_met
                          ? "Reserve maintained"
                          :"Reserve breached"}
                      </span>
                      <b>
                        {fmt(s.result.additional_funding)}
                        <small>funding gap</small>
                      </b>
                    </div>
                    <details>
                      <summary>Assumptions & gaps</summary>
                      <p className="small">
                        Final/retention delay: {s.assumptions.delay_days} days.
                        Expense increase: {s.assumptions.expense_increase_pct}%.
                        Advance reduction: {s.assumptions.advance_reduction_pct}
                        %. Milestone delay: {
                          s.assumptions.milestone_delay_days
                        }{" "}
                        days. Costs earlier:{" "}
                        {s.assumptions.expense_earlier_days} days.
                      </p>
                      {s.result.breaches.map((b,j) => (
                        <p className="small" key={j}>
                          {b.date} · {b.label}: {fmt(b.reserve_gap)} below
                          reserve.
                        </p>
                      ))}
                    </details>
                  </article>
                ))}
              </div>
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Test a scenario</h2>
                  </div>
                </div>
                <fieldset ref={stressInputs} className="page-fieldset" disabled={!!busy}>
                  <div className="form-grid">
                    <Field label="Final/retention payment delay (days)">
                      <input
                        type="number"
                        min="0"
                        max="365"
                        value={custom.delay_days}
                        onChange={(e) =>
                          setCustom({
                            ...custom,
                            delay_days: Number(e.target.value),
                          })
                        }
                      />
                    </Field>
                    <Field label="Project expense increase (%)">
                      <input
                        type="number"
                        min="0"
                        max="200"
                        value={custom.expense_increase_pct}
                        onChange={(e) =>
                          setCustom({
                            ...custom,
                            expense_increase_pct: Number(e.target.value),
                          })
                        }
                      />
                    </Field>
                  </div>
                  <details className="secondary-details advanced-options">
                    <summary>More scenarios</summary>
                    <div className="form-grid">
                      <Field label="Advance reduction (%)">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={custom.advance_reduction_pct}
                          onChange={(e) =>
                            setCustom({
                              ...custom,
                              advance_reduction_pct: Number(e.target.value),
                            })
                          }
                        />
                      </Field>
                      <Field label="Milestone delay (days)">
                        <input
                          type="number"
                          min="0"
                          max="365"
                          value={custom.milestone_delay_days}
                          onChange={(e) =>
                            setCustom({
                              ...custom,
                              milestone_delay_days: Number(e.target.value),
                            })
                          }
                        />
                      </Field>
                      <Field label="Project expenses earlier (days)">
                        <input
                          type="number"
                          min="0"
                          max="365"
                          value={custom.expense_earlier_days}
                          onChange={(e) =>
                            setCustom({
                              ...custom,
                              expense_earlier_days: Number(e.target.value),
                            })
                          }
                        />
                      </Field>
                    </div>
                  </details>
                  <p className="small muted">
                    Reduced advances move to the final payment. Costs cannot move before your start date.
                  </p>
                  <button className="button primary" onClick={runCustom}>
                    Run custom stress test <ArrowRight size={17} />
                  </button>
                </fieldset>
              </section>
            </>
          ):null}

          {view==="counteroffer"&&analysis? (
            <>
              <div className="lab-layout">
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Payment options</h2>
                    </div>
                    <SlidersHorizontal size={22} />
                  </div>
                  <fieldset ref={solverInputs} className="page-fieldset" disabled={!!busy}>
                    <div className="range-heading">
                      <label htmlFor="max-advance">Maximum advance</label>
                      <strong>{options.max_advance_pct}%</strong>
                    </div>
                    <input
                      id="max-advance"
                      className="slider"
                      type="range"
                      min="0"
                      max="100"
                      value={options.max_advance_pct}
                      onChange={(e) =>
                        changeOptions({
                          max_advance_pct: Number(e.target.value),
                        })
                      }
                    />
                    <div className="form-grid">
                      <Field label="Advance received on">
                        <input
                          type="date"
                          required
                          min={deal.opening_date}
                          value={options.advance_date}
                          onChange={(e) =>
                            changeOptions({ advance_date: e.target.value })
                          }
                        />
                      </Field>
                      <Field label="Final payment date (optional)">
                        <input
                          type="date"
                          min={options.advance_date}
                          value={options.final_date||""}
                          onChange={(e) =>
                            changeOptions({
                              final_date: e.target.value||null,
                            })
                          }
                        />
                      </Field>
                      <Field label="Also protect against">
                        <select
                          value={
                            options.protect_scenario? "stress":"baseline"
                          }
                          onChange={(e) =>
                            changeOptions({
                              protect_scenario:
                                e.target.value==="stress"
                                  ? defaultScenarios[2]
                                  :null,
                            })
                          }
                        >
                          <option value="baseline">
                            Baseline assumptions only
                          </option>
                          <option value="stress">
                            15-day delay + 20% higher costs
                          </option>
                        </select>
                      </Field>
                    </div>
                    <details className="secondary-details advanced-options">
                      <summary>More payment options</summary>
                      <div className="form-grid">
                        <Field label="Search increment (%)">
                          <select
                            value={options.step_pct}
                            onChange={(e) =>
                              changeOptions({ step_pct: Number(e.target.value) })
                            }
                          >
                            <option value={1}>1% · finer search</option>
                            <option value={5}>5% · coarser search</option>
                            <option value={10}>10% · coarser search</option>
                          </select>
                        </Field>
                        <Field label="Added milestone (%)">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={options.milestone_pct}
                            onChange={(e) =>
                              changeOptions({
                                milestone_pct: Number(e.target.value),
                              })
                            }
                          />
                        </Field>
                        <Field label="Added milestone date">
                          <input
                            type="date"
                            required={options.milestone_pct>0}
                            min={options.advance_date}
                            value={options.milestone_date||""}
                            onChange={(e) =>
                              changeOptions({
                                milestone_date: e.target.value||null,
                              })
                            }
                          />
                        </Field>
                      </div>
                    </details>
                    <button className="button primary full" onClick={findTerms}>
                      Find workable terms <ArrowUpRight size={17} />
                    </button>
                    <details className="secondary-details">
                      <summary>How payment options work</summary>
                      <p className="small muted">Existing milestones and retention stay fixed. Final payments combine on your chosen date. Results apply only to your search limits and assumptions.</p>
                    </details>
                  </fieldset>
                </section>
              </div>
              {solution? (
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>
                        {solution.candidates.length
                          ? "Payment options found"
                          :"No option within these limits."}
                      </h2>
                    </div>
                    <span className="pill soft">
                      {solution.tested} schedules tested
                    </span>
                  </div>
                  {!solution.candidates.length? <p>{solution.message}</p>:null}
                  <details className="secondary-details">
                    <summary>Search limits & assumptions</summary>
                    <p className="small muted">{solution.search}</p>
                    <p className="small muted">{solution.objective}</p>
                  </details>
                  <div className="candidate-grid">
                    {solution.candidates.map((c,i) => (
                      <article className="candidate" key={c.advance_pct}>
                        <div>
                          <span>OPTION {String(i+1).padStart(2,"0")}</span>
                          <span className="verified">
                            <CheckCircle2 size={14} />
                            Verified
                          </span>
                        </div>
                        <strong>
                          {c.advance_pct}
                          <small>% advance</small>
                        </strong>
                        <p>
                          {fmt(c.advance_amount)} received on{" "}
                          {options.advance_date}
                        </p>
                        <div className="candidate-min">
                          <span>Minimum balance</span>
                          <b>{fmt(c.result.minimum_balance)}</b>
                        </div>
                        {c.stress_result? (
                          <p className="small">
                            Stress minimum:{" "}
                            {fmt(c.stress_result.minimum_balance)}
                          </p>
                        ):null}
                        <details>
                          <summary>Payment schedule</summary>
                          {c.deal.events
                            .filter((e) => paymentKinds.includes(e.kind))
                            .map((e) => (
                              <p className="small" key={e.id}>
                                {e.date} · {e.label}: {fmt(e.amount)}
                              </p>
                            ))}
                        </details>
                      </article>
                    ))}
                  </div>
                  <button
                    className="button primary"
                    onClick={() => setView("report")}
                  >
                    Prepare decision report <ArrowRight size={17} />
                  </button>
                </section>
              ):null}
            </>
          ):null}

          {view==="report"&&analysis? (
            <>
              <section className="panel report-intro">
                <div>
                  <h2>Your analysis</h2>
                  <p>
                    {solution? "The draft uses the first calculated payment option.":"Based on your confirmed inputs."}
                  </p>
                </div>
                <button
                  className="button primary"
                  disabled={!!busy}
                  onClick={buildReport}
                >
                  {report? "Regenerate report":"Generate report"}
                  <FileText size={17} />
                </button>
              </section>
              {report? (
                <>
                  <section className="panel">
                    <div className="panel-heading">
                      <div>
                        <h2>Negotiation draft</h2>
                      </div>
                      <button
                        className="button secondary compact"
                        onClick={() =>
                          perform("Copying draft",async () => {
                            await navigator.clipboard.writeText(draft);
                            setNotice("Draft copied. Review before sending.");
                          })
                        }
                      >
                        <Copy size={15} />
                        Copy draft
                      </button>
                    </div>
                    <label className="field">
                      <span>
                        Editable message · nothing is sent automatically
                      </span>
                      <textarea
                        rows={7}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                      />
                    </label>
                    <p className="small muted">Calculated template. Review before sending.</p>
                  </section>
                  <section className="panel">
                    <div className="panel-heading">
                      <h2>Full report</h2>
                      <button
                        className="button secondary compact"
                        onClick={() =>
                          download(
                            "TermWise-Decision-Report.md",
                            report.markdown.replace(report.draft,() => draft),
                          )
                        }
                      >
                        <Download size={16} />
                        Download report
                      </button>
                    </div>
                    <details className="secondary-details">
                      <summary>Preview report</summary>
                      <pre
                        className="report-text"
                        tabIndex={0}
                        role="region"
                        aria-label="Decision report content"
                      >
                        {report.markdown.replace(report.draft,() => draft)}
                      </pre>
                    </details>
                  </section>
                </>
              ):null}
            </>
          ):null}

          <footer className="footer">
            <span>TermWise AI</span>
            <p>
              Estimates, not payment guarantees. Not financial or legal advice.
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
}
