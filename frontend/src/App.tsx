import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Command,
  Database,
  Download,
  Filter,
  Gauge,
  Layers3,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wifi,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Bar,
  BarChart,
  Cell,
  Line,
  LineChart,
} from "recharts";

type RecordRow = {
  date: string;
  service: string;
  region: string;
  requests: number;
  errors: number;
  p95Ms: number | null;
  costUsd: number;
};
type ServiceRow = {
  service: string;
  requests: number;
  errors: number;
  errorRate: number;
  p95Ms: number;
};
type ApiData = {
  summary: {
    requests: number;
    errors: number;
    errorRate: number;
    meanDailyP95Ms: number;
    costUsd: number;
    records: number;
  };
  daily: {
    date: string;
    requests: number;
    errors: number;
    errorRate: number;
    p95Ms: number;
  }[];
  services: ServiceRow[];
  serviceOptions: string[];
  records: RecordRow[];
  quality: {
    sourceRows: number;
    analyticalRows: number;
    duplicateRowsRemoved: number;
    missingLatencyRows: number;
    negativeCostRows: number;
    issues: {
      title: string;
      detail: string;
      status: string;
      severity: string;
    }[];
  };
  insights: {
    id: string;
    service: string;
    severity: string;
    title: string;
    detail: string;
    region: string;
    action: string;
    latencyMultiplier: number;
  }[];
};

type TabName =
  | "Overview"
  | "Service health"
  | "Incident radar"
  | "Data quality"
  | "Trends"
  | "Services";
type TrendMetric = "requests" | "errors" | "errorRate" | "p95Ms";

const API = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", {
    notation: n > 999999 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(n);
const pct = (n: number) => n.toFixed(2) + "%";
const dateLabel = (d: string) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
const healthState = (s: ServiceRow) => {
  if (s.errorRate >= 1 || s.p95Ms >= 800) return "Critical";
  if (s.errorRate >= 0.5 || s.p95Ms >= 500) return "Degraded";
  return "Healthy";
};
const metricLabels: Record<TrendMetric, string> = {
  requests: "Request volume",
  errors: "Failed requests",
  errorRate: "Weighted error rate",
  p95Ms: "Mean daily p95 latency",
};
const metricValue = (value: number, metric: TrendMetric) => {
  if (metric === "errorRate") return pct(value);
  if (metric === "p95Ms") return Math.round(value) + " ms";
  return fmt(value);
};

function App() {
  const [data, setData] = useState<ApiData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [service, setService] = useState("all");
  const [from, setFrom] = useState("2026-10-01");
  const [to, setTo] = useState("2026-10-30");
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<TabName>("Overview");
  const [selected, setSelected] = useState("search");
  const [trendMetric, setTrendMetric] = useState<TrendMetric>("p95Ms");

  useEffect(() => {
    let live = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (service !== "all") params.set("serviceName", service);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (query) params.set("search", query);

    fetch(API + "/dashboard?" + params.toString())
      .then((response) => {
        if (!response.ok) throw new Error("API returned " + response.status);
        return response.json();
      })
      .then((result: ApiData) => {
        if (live) {
          setData(result);
          setError("");
        }
      })
      .catch((reason: Error) => {
        if (live) setError(reason.message + " — start the Spring Boot API on port 8080.");
      })
      .finally(() => {
        if (live) setLoading(false);
      });

    return () => {
      live = false;
    };
  }, [service, from, to, query]);

  const services = useMemo(() => data?.services ?? [], [data]);
  const selectedService = services.find((item) => item.service === selected) || services[0];
  const healthyCount = services.filter((item) => healthState(item) === "Healthy").length;
  const degradedCount = services.filter((item) => healthState(item) === "Degraded").length;
  const criticalCount = services.filter((item) => healthState(item) === "Critical").length;
  const qualityIssueCount = data?.quality.issues.length ?? 0;
  const activeInsight = data?.insights[0];

  const download = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data.records, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "pulseops-filtered-records.json";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const openService = (name: string) => {
    setSelected(name);
    setService(name);
    setTab("Service health");
  };

  const pageCopy: Record<TabName, { eyebrow: string; title: string; description: string }> = {
    Overview: {
      eyebrow: "DAILY OPERATIONS BRIEF",
      title: "Good morning, team.",
      description: "A decision-first view of what needs attention across your service landscape.",
    },
    "Service health": {
      eyebrow: "LIVE SERVICE POSTURE",
      title: "Service health",
      description: "Compare reliability and latency, then drill into the service that needs attention.",
    },
    "Incident radar": {
      eyebrow: "INVESTIGATION PRIORITIES",
      title: "Incident radar",
      description: "Evidence-backed signals ranked to help the team decide what to investigate first.",
    },
    "Data quality": {
      eyebrow: "DATA CONFIDENCE",
      title: "Data quality",
      description: "Understand what was corrected, what was preserved, and where the source needs review.",
    },
    Trends: {
      eyebrow: "PERFORMANCE ANALYTICS",
      title: "Trend explorer",
      description: "Switch between operational measures to see how the reporting window evolved.",
    },
    Services: {
      eyebrow: "SERVICE DIRECTORY",
      title: "Service catalogue",
      description: "A complete inventory of the services represented in this reporting window.",
    },
  };

  const copy = pageCopy[tab];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Activity size={19} /></div>
          <div><b>pulseops</b><span>OPERATIONS INTELLIGENCE</span></div>
        </div>
        <div className="workspace">
          <div className="workspace-avatar">N</div>
          <div><b>Northstar Systems</b><small>Production workspace</small></div>
          <ChevronDown size={15} />
        </div>
        <div className="nav-label">WORKSPACE</div>
        {(["Overview", "Service health", "Incident radar", "Data quality"] as TabName[]).map((name, index) => (
          <button
            className={"nav-item " + (tab === name ? "active" : "")}
            onClick={() => setTab(name)}
            key={name}
          >
            {[<Layers3 key="overview" />, <Gauge key="health" />, <AlertTriangle key="incidents" />, <Database key="quality" />][index]}
            <span>{name}</span>
            {name === "Incident radar" && activeInsight && <i>{data?.insights.length}</i>}
          </button>
        ))}
        <div className="nav-label nav-gap">OBSERVABILITY</div>
        <button className={"nav-item " + (tab === "Trends" ? "active" : "")} onClick={() => setTab("Trends")}>
          <TrendingUp /><span>Trend explorer</span>
        </button>
        <button className={"nav-item " + (tab === "Services" ? "active" : "")} onClick={() => setTab("Services")}>
          <Command /><span>Service catalogue</span>
        </button>
        <div className="sidebar-bottom">
          <div className="uptime-card">
            <div className="uptime-head"><span className="live-dot" /> DATA CONNECTION</div>
            <b>{error ? "API connection issue" : loading ? "Refreshing data…" : "Dataset connected"}</b>
            <small>{error ? "Check the Spring Boot API" : "Source: October 2026 service data"}</small>
          </div>
          <div className="user-row">
            <div className="user-avatar">OP</div>
            <div><b>Operations lead</b><small>Morning review</small></div>
            <ChevronDown size={14} />
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="crumb">Workspace <span>/</span> {tab}</div>
          <div className="top-actions">
            <div className="connection"><span className="live-dot" /> DATA LOADED</div>
            <button className="icon-button" aria-label="Notifications"><Bell size={17} /></button>
            <div className="top-avatar">OP</div>
          </div>
        </header>

        <div className="content">
          <div className="page-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> {copy.eyebrow}
                <span className="date-chip"><Clock3 size={12} /> OCT 2026</span>
              </div>
              <h1>{copy.title}</h1>
              <p>{copy.description}</p>
            </div>
            <button className="export-btn" onClick={download} disabled={!data}>
              <Download size={15} /> Export filtered records
            </button>
          </div>

          <section className="filters">
            <div className="filter-title"><Filter size={15} /><b>Refine view</b></div>
            <label className="filter-control">
              <span>SERVICE</span>
              <select value={service} onChange={(event) => setService(event.target.value)}>
                <option value="all">All services</option>
                {(data?.serviceOptions || []).map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </label>
            <label className="filter-control">
              <span>FROM</span>
              <input type="date" value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} />
            </label>
            <label className="filter-control">
              <span>TO</span>
              <input type="date" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} />
            </label>
            <div className="search-control">
              <Search size={15} />
              <input placeholder="Search service or region…" value={query} onChange={(event) => setQuery(event.target.value)} />
            </div>
            {(service !== "all" || query || from !== "2026-10-01" || to !== "2026-10-30") && (
              <button className="clear-filters" onClick={() => { setService("all"); setQuery(""); setFrom("2026-10-01"); setTo("2026-10-30"); }}>
                Reset
              </button>
            )}
          </section>

          {error && <div className="error-banner"><AlertTriangle size={18} /><div><b>Couldn’t reach PulseOps API</b><p>{error}</p></div></div>}
          {loading && !data && <div className="loading">Loading your operations brief…</div>}

          {data && (
            <>
              {tab === "Overview" && (
                <>
                  <div className="section-kicker"><span>AT A GLANCE</span><small>{data.summary.records} analytical records in selected view</small></div>
                  <section className="metric-grid">
                    <Metric icon={<Zap />} label="Total requests" value={fmt(data.summary.requests)} note="Across selected services" tone="blue" />
                    <Metric icon={<AlertTriangle />} label="Weighted error rate" value={pct(data.summary.errorRate)} note={fmt(data.summary.errors) + " failed requests"} tone="red" />
                    <Metric icon={<Gauge />} label="Mean daily p95" value={Math.round(data.summary.meanDailyP95Ms) + " ms"} note="Average of daily p95 measurements" tone="amber" />
                    <Metric icon={<ShieldCheck />} label="Healthy services" value={healthyCount + " / " + services.length} note="Using the displayed health thresholds" tone="green" />
                  </section>

                  <section className="brief-grid">
                    <div className="panel priority-panel">
                      <div className="panel-top">
                        <div className="panel-label"><Sparkles size={15} /> PULSE INSIGHT</div>
                        {activeInsight && <span className="severity"><span /> {activeInsight.severity.toUpperCase()}</span>}
                      </div>
                      <h2>{activeInsight?.title || "No critical trend detected"}</h2>
                      <p className="insight-copy">{activeInsight?.detail || "No major service regression was identified for this reporting window."}</p>
                      <div className="insight-stats">
                        <div><small>AFFECTED SERVICE</small><b>{activeInsight?.service || "—"}</b></div>
                        <div><small>REGION</small><b>{activeInsight?.region || "—"}</b></div>
                        <div><small>LATENCY MULTIPLIER</small><b>{activeInsight ? activeInsight.latencyMultiplier.toFixed(2) + "×" : "—"}</b></div>
                      </div>
                      <div className="action-line">
                        <div className="action-icon"><Zap size={15} /></div>
                        <div><small>RECOMMENDED NEXT STEP</small><b>{activeInsight?.action || "Continue monitoring service trends."}</b></div>
                        {activeInsight && <button onClick={() => openService(activeInsight.service)}>Investigate <ArrowUpRight size={14} /></button>}
                      </div>
                    </div>
                    <div className="panel quality-panel">
                      <div className="panel-heading">
                        <div><div className="panel-label"><Database size={15} /> DATA TRUST</div><h3>Data quality pulse</h3></div>
                        <span className="quality-count">{qualityIssueCount} issue types</span>
                      </div>
                      <div className="quality-score">
                        <div className="score-ring"><b>{Math.round((data.quality.analyticalRows / Math.max(1, data.quality.sourceRows)) * 100)}<small>%</small></b></div>
                        <div><b>Analytical row retention</b><small>{data.quality.analyticalRows} analytical rows · {data.quality.sourceRows} source rows</small></div>
                      </div>
                      {data.quality.issues.slice(0, 3).map((issue) => (
                        <div className="quality-item" key={issue.title}>
                          <span className={"quality-dot " + issue.severity} />
                          <div><b>{issue.title}</b><small>{issue.detail}</small></div>
                          <span className="status">{issue.status}</span>
                        </div>
                      ))}
                      <button className="text-action" onClick={() => setTab("Data quality")}>Review all {qualityIssueCount} issue types <ArrowUpRight size={13} /></button>
                    </div>
                  </section>

                  <section className="analytics-grid">
                    <div className="panel chart-panel">
                      <div className="panel-heading">
                        <div><div className="panel-label"><Activity size={15} /> PERFORMANCE TIMELINE</div><h3>Daily traffic and failures</h3><p>Requests and errors across the selected reporting window</p></div>
                        <span className="chart-legend"><i /> Requests <i className="legend-red" /> Errors</span>
                      </div>
                      <div className="chart-wrap">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={data.daily} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                            <defs><linearGradient id="reqFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#58b7ff" stopOpacity={0.22} /><stop offset="100%" stopColor="#58b7ff" stopOpacity={0} /></linearGradient></defs>
                            <CartesianGrid stroke="#253247" vertical={false} />
                            <XAxis dataKey="date" tickFormatter={dateLabel} stroke="#64748b" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                            <YAxis yAxisId="requests" stroke="#64748b" tickLine={false} axisLine={false} tickFormatter={fmt} tick={{ fontSize: 11 }} />
                            <YAxis yAxisId="errors" orientation="right" hide />
                            <Tooltip contentStyle={{ background: "#101c2d", border: "1px solid #2a3a50", borderRadius: 10, color: "#e8f0fa" }} labelFormatter={dateLabel} formatter={(value: number, name: string) => [fmt(Number(value)), name]} />
                            <Area yAxisId="requests" type="monotone" dataKey="requests" name="Requests" stroke="#63b8ff" strokeWidth={2.5} fill="url(#reqFill)" />
                            <Area yAxisId="errors" type="monotone" dataKey="errors" name="Errors" stroke="#fb7185" strokeWidth={1.7} fill="transparent" />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                    <div className="panel service-panel">
                      <div className="panel-heading"><div><div className="panel-label"><Layers3 size={15} /> SERVICE LANDSCAPE</div><h3>Services to watch</h3><p>Ranked by mean daily p95 latency</p></div></div>
                      <div className="service-list">
                        {services.slice(0, 8).map((item, index) => (
                          <button className={"service-row " + (selected === item.service ? "selected" : "")} key={item.service} onClick={() => openService(item.service)}>
                            <span className={"service-rank rank-" + (index + 1)}>{String(index + 1).padStart(2, "0")}</span>
                            <span className="service-name"><b>{item.service}</b><small>{pct(item.errorRate)} errors</small></span>
                            <span className="service-latency"><b>{Math.round(item.p95Ms)} <small>ms</small></b><small>mean p95</small></span>
                            <span className={"mini-state " + healthState(item).toLowerCase()} />
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>

                  <section className="bottom-grid">
                    <div className="panel investigation-panel">
                      <div className="panel-heading"><div><div className="panel-label"><AlertTriangle size={15} /> INVESTIGATION QUEUE</div><h3>What needs a closer look</h3></div><span className="queue-number">{String(Math.max(qualityIssueCount > 0 ? 1 : 0, data.insights.length + 2)).padStart(2, "0")}</span></div>
                      {activeInsight && <QueueItem n="01" color="red" title={activeInsight.title} detail={activeInsight.region + " · " + activeInsight.service} tag={activeInsight.severity.toUpperCase()} onClick={() => openService(activeInsight.service)} />}
                      <QueueItem n={activeInsight ? "02" : "01"} color="amber" title="Payments volume anomaly" detail="A casing-variant source row is preserved for review" tag="REVIEW" onClick={() => setTab("Data quality")} />
                      <QueueItem n={activeInsight ? "03" : "02"} color="blue" title="Incomplete latency telemetry" detail={data.quality.missingLatencyRows + " records missing p95 measurements"} tag="DATA QUALITY" onClick={() => setTab("Data quality")} />
                    </div>
                    <ServiceSnapshot service={selectedService} />
                  </section>
                  <footer className="footer"><span><span className="live-dot" /> DATASET LOADED · OCT 01—30, 2026</span><span>PulseOps v1.1 <i /> Built for decisive mornings</span></footer>
                </>
              )}

              {tab === "Service health" && (
                <section className="workspace-page">
                  <div className="health-summary">
                    <SummaryTile label="Healthy" value={healthyCount} tone="green" />
                    <SummaryTile label="Degraded" value={degradedCount} tone="amber" />
                    <SummaryTile label="Critical" value={criticalCount} tone="red" />
                    <SummaryTile label="Services in view" value={services.length} tone="blue" />
                  </div>
                  <div className="panel page-panel">
                    <div className="panel-heading"><div><div className="panel-label"><Gauge size={15} /> RELIABILITY SCORECARD</div><h3>Service performance comparison</h3><p>Health state is derived from weighted error rate and mean daily p95 thresholds.</p></div><span className="quality-count">Sorted by latency</span></div>
                    <div className="table-scroll"><table className="data-table"><thead><tr><th>Service</th><th>Health</th><th>Requests</th><th>Errors</th><th>Error rate</th><th>Mean p95</th><th></th></tr></thead><tbody>
                      {[...services].sort((a, b) => b.p95Ms - a.p95Ms).map((item) => (
                        <tr key={item.service} className={selected === item.service ? "row-selected" : ""}>
                          <td className="table-service">{item.service}</td>
                          <td><HealthPill state={healthState(item)} /></td>
                          <td>{fmt(item.requests)}</td><td>{fmt(item.errors)}</td><td>{pct(item.errorRate)}</td><td>{Math.round(item.p95Ms)} ms</td>
                          <td><button className="table-action" onClick={() => setSelected(item.service)}>Inspect <ArrowUpRight size={13} /></button></td>
                        </tr>
                      ))}
                    </tbody></table></div>
                  </div>
                  <ServiceSnapshot service={selectedService} />
                </section>
              )}

              {tab === "Incident radar" && (
                <section className="workspace-page">
                  <div className="health-summary">
                    <SummaryTile label="Detected signals" value={data.insights.length} tone="red" />
                    <SummaryTile label="Critical services" value={criticalCount} tone="amber" />
                    <SummaryTile label="Regions represented" value={new Set(data.records.map((row) => row.region)).size} tone="blue" />
                    <SummaryTile label="Reporting records" value={data.summary.records} tone="green" />
                  </div>
                  {data.insights.length ? data.insights.map((item) => (
                    <article className="panel incident-card" key={item.id}>
                      <div className="incident-card-top"><span className="severity"><span /> {item.severity.toUpperCase()}</span><span className="incident-region"><Wifi size={13} /> {item.region}</span></div>
                      <h2>{item.title}</h2><p>{item.detail}</p>
                      <div className="incident-evidence">
                        <div><small>SERVICE</small><b>{item.service}</b></div>
                        <div><small>LATENCY CHANGE</small><b>{item.latencyMultiplier.toFixed(2)}×</b></div>
                        <div><small>STATUS</small><b>Investigation recommended</b></div>
                      </div>
                      <div className="incident-next"><div><small>RECOMMENDED INVESTIGATION</small><b>{item.action}</b></div><button className="export-btn" onClick={() => openService(item.service)}>Open service view <ArrowUpRight size={14} /></button></div>
                    </article>
                  )) : <EmptyState title="No incident signals in this view" detail="Try widening the date range or removing the service and search filters." />}
                  <div className="panel methodology"><div className="panel-label"><ShieldCheck size={15} /> HOW TO READ THIS RADAR</div><p>Signals are generated from observed changes in the supplied dataset. They are investigation prompts, not proof of root cause or confirmed production incidents.</p></div>
                </section>
              )}

              {tab === "Data quality" && (
                <section className="workspace-page">
                  <div className="health-summary">
                    <SummaryTile label="Source rows" value={data.quality.sourceRows} tone="blue" />
                    <SummaryTile label="Analytical rows" value={data.quality.analyticalRows} tone="green" />
                    <SummaryTile label="Exact duplicates removed" value={data.quality.duplicateRowsRemoved} tone="amber" />
                    <SummaryTile label="Issue types" value={qualityIssueCount} tone="red" />
                  </div>
                  <div className="panel page-panel">
                    <div className="panel-heading"><div><div className="panel-label"><Database size={15} /> DATASET INTEGRITY REGISTER</div><h3>Quality findings and treatment</h3><p>Each finding explains how the source record was handled in the analytical view.</p></div><span className="quality-count">{Math.round((data.quality.analyticalRows / Math.max(1, data.quality.sourceRows)) * 100)}% retained</span></div>
                    <div className="quality-register">
                      {data.quality.issues.map((item, index) => (
                        <div className="quality-register-row" key={item.title}>
                          <span className="quality-register-index">{String(index + 1).padStart(2, "0")}</span>
                          <span className={"quality-dot " + item.severity} />
                          <div><b>{item.title}</b><p>{item.detail}</p></div>
                          <span className="status">{item.status}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="panel methodology"><div className="panel-label"><ShieldCheck size={15} /> ANALYTICAL TRANSPARENCY</div><p>Exact duplicates are removed from analytical calculations. Missing p95 values are excluded only from latency averages. Negative cost values are excluded from cost totals. Service labels are normalized for filtering, while distinct casing-variant records are preserved for review.</p></div>
                </section>
              )}

              {tab === "Trends" && (
                <section className="workspace-page">
                  <div className="trend-toolbar">
                    <div><div className="panel-label"><TrendingUp size={15} /> METRIC EXPLORER</div><h3>{metricLabels[trendMetric]}</h3><p>Daily measurements for the selected service and reporting window.</p></div>
                    <div className="metric-switcher">
                      {(["requests", "errors", "errorRate", "p95Ms"] as TrendMetric[]).map((metric) => (
                        <button key={metric} className={trendMetric === metric ? "selected" : ""} onClick={() => setTrendMetric(metric)}>{metricLabels[metric]}</button>
                      ))}
                    </div>
                  </div>
                  <div className="panel trend-panel">
                    <div className="trend-chart-heading"><div><span className="panel-label">DAILY SERIES</span><h3>{metricLabels[trendMetric]}</h3></div><span className="quality-count">{data.daily.length} daily points</span></div>
                    <div className="trend-chart">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={data.daily} margin={{ top: 18, right: 18, left: 8, bottom: 4 }}>
                          <CartesianGrid stroke="#253247" vertical={false} />
                          <XAxis dataKey="date" tickFormatter={dateLabel} stroke="#64748b" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                          <YAxis stroke="#64748b" tickLine={false} axisLine={false} tickFormatter={(value) => trendMetric === "errorRate" ? value + "%" : fmt(Number(value))} tick={{ fontSize: 11 }} />
                          <Tooltip contentStyle={{ background: "#101c2d", border: "1px solid #2a3a50", borderRadius: 10, color: "#e8f0fa" }} labelFormatter={dateLabel} formatter={(value: number) => [metricValue(Number(value), trendMetric), metricLabels[trendMetric]]} />
                          <Line type="monotone" dataKey={trendMetric} stroke="#68d5c2" strokeWidth={2.7} dot={{ r: 2.5, fill: "#68d5c2" }} activeDot={{ r: 5 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="trend-footnote">Latency is shown as the mean of daily p95 measurements; it is not a single aggregate p95 across all requests.</div>
                  </div>
                  <div className="health-summary trend-highlights">
                    <SummaryTile label="First day" value={data.daily[0] ? metricValue(data.daily[0][trendMetric], trendMetric) : "—"} tone="blue" />
                    <SummaryTile label="Latest day" value={data.daily.length ? metricValue(data.daily[data.daily.length - 1][trendMetric], trendMetric) : "—"} tone="green" />
                    <SummaryTile label="Peak day" value={data.daily.length ? metricValue(Math.max(...data.daily.map((point) => point[trendMetric])), trendMetric) : "—"} tone="amber" />
                  </div>
                </section>
              )}

              {tab === "Services" && (
                <section className="workspace-page">
                  <div className="health-summary">
                    <SummaryTile label="Services in catalogue" value={services.length} tone="blue" />
                    <SummaryTile label="Healthy" value={healthyCount} tone="green" />
                    <SummaryTile label="Needs attention" value={degradedCount + criticalCount} tone="red" />
                    <SummaryTile label="Total requests" value={fmt(data.summary.requests)} tone="amber" />
                  </div>
                  <div className="service-catalogue">
                    {services.map((item) => (
                      <button className="panel catalogue-card" key={item.service} onClick={() => openService(item.service)}>
                        <div className="catalogue-card-top"><span className="catalogue-icon"><Command size={17} /></span><HealthPill state={healthState(item)} /></div>
                        <h3>{item.service}</h3><p>Service performance in the selected reporting window.</p>
                        <div className="catalogue-metrics"><div><small>REQUESTS</small><b>{fmt(item.requests)}</b></div><div><small>ERROR RATE</small><b>{pct(item.errorRate)}</b></div><div><small>MEAN P95</small><b>{Math.round(item.p95Ms)} ms</b></div></div>
                        <span className="catalogue-link">Open service health <ArrowUpRight size={13} /></span>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

function Metric({ icon, label, value, note, tone }: { icon: React.ReactNode; label: string; value: string; note: string; tone: string }) {
  return <div className="metric-card"><div className="metric-top"><span>{label}</span><i className={"metric-icon " + tone}>{icon}</i></div><strong>{value}</strong><small>{note}</small><div className={"metric-accent " + tone} /></div>;
}

function SummaryTile({ label, value, tone }: { label: string; value: string | number; tone: string }) {
  return <div className="summary-tile"><span>{label}</span><b className={tone}>{value}</b></div>;
}

function HealthPill({ state }: { state: string }) {
  return <span className={"health-pill " + state.toLowerCase()}><i />{state}</span>;
}

function ServiceSnapshot({ service }: { service?: ServiceRow }) {
  if (!service) return <EmptyState title="No service selected" detail="Choose a service to inspect its current reporting-window metrics." />;
  return (
    <div className="panel selected-panel service-detail-panel">
      <div className="panel-heading"><div><div className="panel-label"><Gauge size={15} /> SERVICE SNAPSHOT</div><h3>{service.service}</h3><p>Selected reporting-window performance</p></div><HealthPill state={healthState(service)} /></div>
      <div className="snapshot-stats"><div><small>REQUESTS</small><b>{fmt(service.requests)}</b></div><div><small>ERRORS</small><b>{fmt(service.errors)}</b></div><div><small>MEAN P95</small><b>{Math.round(service.p95Ms)} ms</b></div></div>
      <div className="snapshot-bar"><div style={{ width: Math.min(100, service.errorRate * 20) + "%" }} /></div>
      <small className="snapshot-foot">Error-rate signal · {pct(service.errorRate)} weighted errors for this service</small>
    </div>
  );
}

function QueueItem({ n, color, title, detail, tag, onClick }: { n: string; color: string; title: string; detail: string; tag: string; onClick: () => void }) {
  return <button className="queue-row" onClick={onClick}><span className={"queue-index " + color}>{n}</span><span className="queue-copy"><b>{title}</b><small>{detail}</small></span><span className={"queue-tag " + color}>{tag}</span><ArrowUpRight size={15} /></button>;
}

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <div className="panel empty-state"><CheckCircle2 size={22} /><h3>{title}</h3><p>{detail}</p></div>;
}

export default App;
