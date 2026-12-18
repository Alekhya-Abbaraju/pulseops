import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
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
  services: {
    service: string;
    requests: number;
    errors: number;
    errorRate: number;
    p95Ms: number;
  }[];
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
const API = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", {
    notation: n > 999999 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(n);
const pct = (n: number) => `${n.toFixed(2)}%`;
const dateLabel = (d: string) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
function App() {
  const [data, setData] = useState<ApiData | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [service, setService] = useState("all"),
    [from, setFrom] = useState("2026-10-01"),
    [to, setTo] = useState("2026-10-30"),
    [query, setQuery] = useState(""),
    [tab, setTab] = useState("Overview");
  const [selected, setSelected] = useState("search");
  useEffect(() => {
    let live = true;
    setLoading(true);
    const p = new URLSearchParams();
    if (service !== "all") p.set("serviceName", service);
    if (from) p.set("from", from);
    if (to) p.set("to", to);
    if (query) p.set("search", query);
    fetch(`${API}/dashboard?${p}`)
      .then((r) => {
        if (!r.ok) throw new Error("API returned " + r.status);
        return r.json();
      })
      .then((d) => {
        if (live) {
          setData(d);
          setError("");
        }
      })
      .catch((e) => {
        if (live)
          setError(e.message + " — start the Spring Boot API on port 8080.");
      })
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [service, from, to, query]);
  const services = useMemo(() => data?.services ?? [], [data]);
  const chosen = services.find((s) => s.service === selected) || services[0];
  const health = services.length
    ? services.filter((s) => s.errorRate < 0.5 && s.p95Ms < 500).length
    : 0;
  const download = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data.records, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "pulseops-filtered-records.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <Activity size={19} />
          </div>
          <div>
            <b>pulseops</b>
            <span>OPERATIONS INTELLIGENCE</span>
          </div>
        </div>
        <div className="workspace">
          <div className="workspace-avatar">N</div>
          <div>
            <b>Northstar Systems</b>
            <small>Production workspace</small>
          </div>
          <ChevronDown size={15} />
        </div>
        <div className="nav-label">WORKSPACE</div>
        {["Overview", "Service health", "Incident radar", "Data quality"].map(
          (n, i) => (
            <button
              className={`nav-item ${tab === n ? "active" : ""}`}
              onClick={() => {
                setTab(n);
                if (n === "Service health") setSelected("search");
              }}
              key={n}
            >
              {[<Layers3 />, <Gauge />, <AlertTriangle />, <Database />][i]}
              <span>{n}</span>
              {n === "Incident radar" && <i>1</i>}
            </button>
          ),
        )}
        <div className="nav-label nav-gap">OBSERVABILITY</div>
        <button className="nav-item" onClick={() => setTab("Trends")}>
          <TrendingUp />
          <span>Trend explorer</span>
        </button>
        <button className="nav-item" onClick={() => setTab("Services")}>
          <Command />
          <span>Service catalogue</span>
        </button>
        <div className="sidebar-bottom">
          <div className="uptime-card">
            <div className="uptime-head">
              <span className="live-dot" /> SYSTEM STATUS
            </div>
            <b>All systems operational</b>
            <small>API connected · dataset loaded</small>
          </div>
          <div className="user-row">
            <div className="user-avatar">OP</div>
            <div>
              <b>Operations lead</b>
              <small>Morning review</small>
            </div>
            <ChevronDown size={14} />
          </div>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div className="crumb">
            Workspace <span>/</span> {tab}
          </div>
          <div className="top-actions">
            <div className="connection">
              <span className="live-dot" /> LIVE DATA
            </div>
            <button className="icon-button">
              <Bell size={17} />
              <em />
            </button>
            <div className="top-avatar">OP</div>
          </div>
        </header>
        <div className="content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" /> DAILY OPERATIONS BRIEF{" "}
                <span className="date-chip">
                  <Clock3 size={12} /> OCT 2026
                </span>
              </div>
              <h1>
                Good morning, team<span className="wave">.</span>
              </h1>
              <p>
                Here’s what needs your attention across the service landscape.
              </p>
            </div>
            <button className="export-btn" onClick={download}>
              <Download size={15} /> Export data
            </button>
          </div>
          <section className="filters">
            <div className="filter-title">
              <Filter size={15} /> <b>Refine view</b>
            </div>
            <label className="filter-control">
              <span>SERVICE</span>
              <select
                value={service}
                onChange={(e) => setService(e.target.value)}
              >
                <option value="all">All services</option>
                {(data?.serviceOptions || []).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="filter-control">
              <span>FROM</span>
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </label>
            <label className="filter-control">
              <span>TO</span>
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </label>
            <div className="search-control">
              <Search size={15} />
              <input
                placeholder="Search service or region..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </section>
          {error && (
            <div className="error-banner">
              <AlertTriangle size={18} />
              <div>
                <b>Couldn’t reach PulseOps API</b>
                <p>{error}</p>
              </div>
            </div>
          )}
          {loading && !data && (
            <div className="loading">Loading your operations brief…</div>
          )}
{data && (
  <>
    <div
      style={{
        background: "red",
        color: "white",
        padding: 10,
        marginBottom: 10,
      }}
    >
      DEBUG TAB: {tab}
    </div>              {tab !== "Overview" ? (
                <section
                  className="panel"
                  style={{ marginBottom: 20, padding: 24 }}
                >
                  <div className="panel-label">
                    <Activity size={15} /> PULSEOPS WORKSPACE
                  </div>
                  <h2 style={{ marginTop: 12 }}>{tab}</h2>
                  <p style={{ color: "#94a3b8", marginTop: 8 }}>
                    {tab === "Service health" &&
                      "Monitor service performance, latency and error rates."}
                    {tab === "Incident radar" &&
                      "Review incidents and prioritize service investigations."}
                    {tab === "Data quality" &&
                      "Review dataset anomalies and data integrity issues."}
                    {tab === "Trends" &&
                      "Explore historical service performance and traffic trends."}
                    {tab === "Services" &&
                      "Explore all available services and their health metrics."}
                  </p>

                  {tab === "Service health" &&
                    services.map((s) => (
                      <button
                        className="service-row"
                        key={s.service}
                        onClick={() => setSelected(s.service)}
                        style={{ width: "100%" }}
                      >
                        <span className="service-name">
                          <b>{s.service}</b>
                          <small>{pct(s.errorRate)} errors</small>
                        </span>
                        <span className="service-latency">
                          <b>{Math.round(s.p95Ms)} ms</b>
                          <small>Mean p95</small>
                        </span>
                      </button>
                    ))}

                  {tab === "Incident radar" &&
                    data.insights.map((item) => (
                      <div className="quality-item" key={item.id}>
                        <AlertTriangle size={16} />
                        <div>
                          <b>{item.title}</b>
                          <small>{item.detail}</small>
                        </div>
                      </div>
                    ))}

                  {tab === "Data quality" &&
                    data.quality.issues.map((item) => (
                      <div className="quality-item" key={item.title}>
                        <Database size={16} />
                        <div>
                          <b>{item.title}</b>
                          <small>{item.detail}</small>
                        </div>
                        <span className="status">{item.status}</span>
                      </div>
                    ))}

                  {tab === "Trends" && (
                    <div className="chart-wrap">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={data.daily}>
                          <CartesianGrid stroke="#253247" />
                          <XAxis dataKey="date" tickFormatter={dateLabel} />
                          <YAxis />
                          <Tooltip />
                          <Area
                            dataKey="p95Ms"
                            stroke="#63b8ff"
                            fill="#63b8ff"
                            fillOpacity={0.15}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {tab === "Services" &&
                    services.map((s) => (
                      <button
                        className="service-row"
                        key={s.service}
                        style={{ width: "100%" }}
                        onClick={() => {
                          setSelected(s.service);
                          setService(s.service);
                          setTab("Service health");
                        }}
                      >
                        <span className="service-name">
                          <b>{s.service}</b>
                          <small>{fmt(s.requests)} requests</small>
                        </span>
                        <span className="service-latency">
                          <b>{pct(s.errorRate)}</b>
                          <small>Error rate</small>
                        </span>
                      </button>
                    ))}

                  <button
                    className="export-btn"
                    style={{ marginTop: 20 }}
                    onClick={() => setTab("Overview")}
                  >
                    Back to Overview
                  </button>
                </section>
              ) : (
                <>
                  <div className="section-kicker">
                    <span>AT A GLANCE</span>
                    <small>
                      {data.summary.records} records in selected view
                    </small>
                  </div>
                  <section className="metric-grid">
                    <Metric
                      icon={<Zap />}
                      label="Total requests"
                      value={fmt(data.summary.requests)}
                      note="Across selected services"
                      tone="blue"
                    />
                    <Metric
                      icon={<AlertTriangle />}
                      label="Weighted error rate"
                      value={pct(data.summary.errorRate)}
                      note={`${fmt(data.summary.errors)} failed requests`}
                      tone="red"
                    />
                    <Metric
                      icon={<Gauge />}
                      label="Mean daily p95"
                      value={`${Math.round(data.summary.meanDailyP95Ms)} ms`}
                      note="Average of daily p95 values"
                      tone="amber"
                    />
                    <Metric
                      icon={<ShieldCheck />}
                      label="Healthy services"
                      value={`${health} / ${services.length}`}
                      note="Below 0.5% errors & 500 ms"
                      tone="green"
                    />
                  </section>
                  <section className="brief-grid">
                    <div className="panel priority-panel">
                      <div className="panel-top">
                        <div className="panel-label">
                          <Sparkles size={15} /> PULSE INSIGHT
                        </div>
                        <span className="severity">
                          <span /> CRITICAL
                        </span>
                      </div>
                      <h2>
                        {data.insights[0]?.title ||
                          "No critical trend detected"}
                      </h2>
                      <p className="insight-copy">
                        {data.insights[0]?.detail ||
                          "No major service regression found for this reporting window."}
                      </p>
                      <div className="insight-stats">
                        <div>
                          <small>REGION</small>
                          <b>{data.insights[0]?.region || "—"}</b>
                        </div>
                        <div>
                          <small>LATENCY MULTIPLIER</small>
                          <b>
                            {data.insights[0]?.latencyMultiplier?.toFixed(2) ||
                              "—"}
                            ×
                          </b>
                        </div>
                        <div>
                          <small>INVESTIGATION</small>
                          <b>Recommended</b>
                        </div>
                      </div>
                      <div className="action-line">
                        <div className="action-icon">
                          <Zap size={15} />
                        </div>
                        <div>
                          <small>RECOMMENDED NEXT STEP</small>
                          <b>
                            {data.insights[0]?.action ||
                              "Continue monitoring service trends."}
                          </b>
                        </div>
                        <button
                          onClick={() => {
                            setSelected("search");
                            setTab("Service health");
                          }}
                        >
                          Investigate <ArrowUpRight size={14} />
                        </button>
                      </div>
                    </div>
                    <div className="panel quality-panel">
                      <div className="panel-heading">
                        <div>
                          <div className="panel-label">
                            <Database size={15} /> DATA TRUST
                          </div>
                          <h3>Data quality pulse</h3>
                        </div>
                        <span className="quality-count">
                          {data.quality.issues.length} flags
                        </span>
                      </div>
                      <div className="quality-score">
                        <div className="score-ring">
                          <b>
                            {Math.round(
                              100 -
                                ((data.quality.duplicateRowsRemoved +
                                  data.quality.missingLatencyRows +
                                  data.quality.negativeCostRows) /
                                  data.quality.sourceRows) *
                                  100,
                            )}
                            <small>%</small>
                          </b>
                        </div>
                        <div>
                          <b>Usable dataset</b>
                          <small>
                            {data.quality.analyticalRows} unique records ·{" "}
                            {data.quality.sourceRows} source rows
                          </small>
                        </div>
                      </div>
                      {data.quality.issues.slice(0, 3).map((q, i) => (
                        <div className="quality-item" key={q.title}>
                          <span className={`quality-dot ${q.severity}`} />
                          <div>
                            <b>{q.title}</b>
                            <small>{q.detail}</small>
                          </div>
                          <span className="status">{q.status}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                  <section className="analytics-grid">
                    <div className="panel chart-panel">
                      <div className="panel-heading">
                        <div>
                          <div className="panel-label">
                            <Activity size={15} /> PERFORMANCE TIMELINE
                          </div>
                          <h3>Requests & error volume</h3>
                          <p>Daily traffic across selected services</p>
                        </div>
                        <span className="chart-legend">
                          <i /> Requests <i className="legend-red" /> Errors
                        </span>
                      </div>
                      <div className="chart-wrap">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart
                            data={data.daily}
                            margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                          >
                            <defs>
                              <linearGradient
                                id="reqFill"
                                x1="0"
                                y1="0"
                                x2="0"
                                y2="1"
                              >
                                <stop
                                  offset="0%"
                                  stopColor="#58b7ff"
                                  stopOpacity={0.22}
                                />
                                <stop
                                  offset="100%"
                                  stopColor="#58b7ff"
                                  stopOpacity={0}
                                />
                              </linearGradient>
                            </defs>
                            <CartesianGrid stroke="#253247" vertical={false} />
                            <XAxis
                              dataKey="date"
                              tickFormatter={dateLabel}
                              stroke="#64748b"
                              tickLine={false}
                              axisLine={false}
                              tick={{ fontSize: 11 }}
                            />
                            <YAxis
                              stroke="#64748b"
                              tickLine={false}
                              axisLine={false}
                              tickFormatter={fmt}
                              tick={{ fontSize: 11 }}
                            />
                            <Tooltip
                              contentStyle={{
                                background: "#101c2d",
                                border: "1px solid #2a3a50",
                                borderRadius: 10,
                                color: "#e8f0fa",
                              }}
                              labelFormatter={dateLabel}
                              formatter={(v: any, n: any) => [
                                fmt(Number(v)),
                                n,
                              ]}
                            />
                            <Area
                              type="monotone"
                              dataKey="requests"
                              name="Requests"
                              stroke="#63b8ff"
                              strokeWidth={2.5}
                              fill="url(#reqFill)"
                            />
                            <Area
                              type="monotone"
                              dataKey="errors"
                              name="Errors"
                              stroke="#fb7185"
                              strokeWidth={1.7}
                              fill="transparent"
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                    <div className="panel service-panel">
                      <div className="panel-heading">
                        <div>
                          <div className="panel-label">
                            <Layers3 size={15} /> SERVICE LANDSCAPE
                          </div>
                          <h3>Services to watch</h3>
                          <p>Ranked by mean daily p95 latency</p>
                        </div>
                      </div>
                      <div className="service-list">
                        {services.slice(0, 6).map((s, i) => (
                          <button
                            className={`service-row ${selected === s.service ? "selected" : ""}`}
                            key={s.service}
                            onClick={() => {
                              setSelected(s.service);
                              setService(s.service);
                            }}
                          >
                            <span className={`service-rank rank-${i + 1}`}>
                              {String(i + 1).padStart(2, "0")}
                            </span>
                            <span className="service-name">
                              <b>{s.service}</b>
                              <small>{pct(s.errorRate)} errors</small>
                            </span>
                            <span className="service-latency">
                              <b>
                                {Math.round(s.p95Ms)} <small>ms</small>
                              </b>
                              <small>mean p95</small>
                            </span>
                            <span
                              className={`mini-state ${s.errorRate > 1 ? "bad" : s.p95Ms > 500 ? "warn" : "good"}`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>
                  <section className="bottom-grid">
                    <div className="panel investigation-panel">
                      <div className="panel-heading">
                        <div>
                          <div className="panel-label">
                            <AlertTriangle size={15} /> INVESTIGATION QUEUE
                          </div>
                          <h3>What needs a closer look</h3>
                        </div>
                        <span className="queue-number">03</span>
                      </div>
                      <QueueItem
                        n="01"
                        color="red"
                        title="Search service regression"
                        detail="Latency and error rate rising in ap-southeast-1"
                        tag="CRITICAL"
                        onClick={() => {
                          setSelected("search");
                          setService("search");
                          setTab("Service health");
                        }}
                      />
                      <QueueItem
                        n="02"
                        color="amber"
                        title="Payments volume anomaly"
                        detail="Unusually high request count with casing variation on Oct 19"
                        tag="REVIEW"
                        onClick={() => {
                          setSelected("payments-api");
                          setService("all");
                        }}
                      />
                      <QueueItem
                        n="03"
                        color="blue"
                        title="Incomplete latency telemetry"
                        detail={`${data.quality.missingLatencyRows} records missing p95 measurements`}
                        tag="DATA QUALITY"
                        onClick={() => setTab("Data quality")}
                      />
                    </div>
                    <div className="panel selected-panel">
                      <div className="panel-heading">
                        <div>
                          <div className="panel-label">
                            <Gauge size={15} /> SERVICE SNAPSHOT
                          </div>
                          <h3>{chosen?.service || "Select a service"}</h3>
                          <p>
                            {chosen
                              ? `${chosen.requests.toLocaleString()} requests · ${pct(chosen.errorRate)} error rate`
                              : ""}
                          </p>
                        </div>
                        <span className="snapshot-mark">
                          <Activity size={18} />
                        </span>
                      </div>
                      {chosen && (
                        <>
                          <div className="snapshot-stats">
                            <div>
                              <small>MEAN P95</small>
                              <b>{Math.round(chosen.p95Ms)} ms</b>
                            </div>
                            <div>
                              <small>ERRORS</small>
                              <b>{fmt(chosen.errors)}</b>
                            </div>
                          </div>
                          <div className="snapshot-bar">
                            <div
                              style={{
                                width: `${Math.min(100, chosen.errorRate * 20)}%`,
                              }}
                            />
                          </div>
                          <small className="snapshot-foot">
                            Error-rate signal · selected reporting window
                          </small>
                        </>
                      )}
                    </div>
                  </section>
                  <footer className="footer">
                    <span>
                      <span className="live-dot" /> DATASET LOADED · OCT 01—30,
                      2026
                    </span>
                    <span>
                      PulseOps v1.0 <i /> Built for decisive mornings
                    </span>
                  </footer>
                </>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
function Metric({
  icon,
  label,
  value,
  note,
  tone,
}: {
  icon: any;
  label: string;
  value: string;
  note: string;
  tone: string;
}) {
  return (
    <div className="metric-card">
      <div className="metric-top">
        <span>{label}</span>
        <i className={`metric-icon ${tone}`}>{icon}</i>
      </div>
      <strong>{value}</strong>
      <small>{note}</small>
      <div className={`metric-accent ${tone}`} />
    </div>
  );
}
function QueueItem({
  n,
  color,
  title,
  detail,
  tag,
  onClick,
}: {
  n: string;
  color: string;
  title: string;
  detail: string;
  tag: string;
  onClick: () => void;
}) {
  return (
    <button className="queue-row" onClick={onClick}>
      <span className={`queue-index ${color}`}>{n}</span>
      <span className="queue-copy">
        <b>{title}</b>
        <small>{detail}</small>
      </span>
      <span className={`queue-tag ${color}`}>{tag}</span>
      <ArrowUpRight size={15} />
    </button>
  );
}
export default App;
