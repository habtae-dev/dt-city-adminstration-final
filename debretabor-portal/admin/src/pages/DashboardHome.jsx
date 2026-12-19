import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "../api";

import {
  Newspaper,
  FileText,
  Briefcase,
  AlertCircle,
  Calendar,
  Bell,
  MapPin,
  Landmark,
  Shield,
  Users,
  Image,
  TrendingUp,
  Mail,
  Video,
  RefreshCw,
  BarChart3,
  PieChart as PieIcon,
  Activity,
} from "lucide-react";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

const CARDS = [
  {
    key: "news",
    title: "News & Updates",
    icon: Newspaper,
    color: "var(--dt-link)",
    path: "/admin/news",
  },
  {
    key: "tenders",
    title: "Tenders",
    icon: FileText,
    color: "var(--dt-success)",
    path: "/admin/tenders",
  },
  {
    key: "vacancies",
    title: "Job Vacancies",
    icon: Briefcase,
    color: "var(--dt-purple)",
    path: "/admin/vacancies",
  },
  {
    key: "complaints",
    title: "Complaints",
    icon: AlertCircle,
    color: "var(--dt-danger)",
    path: "/admin/complaints",
  },
  {
    key: "events",
    title: "City Events",
    icon: Calendar,
    color: "var(--dt-warn)",
    path: "/admin/events",
  },
  {
    key: "noticeboard",
    title: "Notices",
    icon: Bell,
    color: "var(--dt-warn)",
    path: "/admin/noticeboard",
  },
  {
    key: "places",
    title: "Tourism Places",
    icon: MapPin,
    color: "var(--dt-teal)",
    path: "/admin/places",
  },
  {
    key: "projects",
    title: "City Projects",
    icon: Landmark,
    color: "var(--dt-link)",
    path: "/admin/projects",
  },
  {
    key: "photos",
    title: "Photo Albums",
    icon: Image,
    color: "var(--dt-purple)",
    path: "/admin/photogallery",
  },
  {
    key: "videos",
    title: "Video Gallery",
    icon: Video,
    color: "var(--dt-pink)",
    path: "/admin/videogallery",
  },
  {
    key: "business",
    title: "Business Guides",
    icon: TrendingUp,
    color: "var(--dt-success)",
    path: "/admin/business",
  },
  {
    key: "council",
    title: "Council Content",
    icon: Landmark,
    color: "var(--dt-purple)",
    path: "/admin/council",
  },
  {
    key: "subCities",
    title: "Sub-Cities",
    icon: Users,
    color: "var(--dt-warn)",
    path: "/admin/subcities",
  },
  {
    key: "executive",
    title: "Executive Content",
    icon: Shield,
    color: "var(--dt-pink)",
    path: "/admin/executive",
  },
  {
    key: "subscribers",
    title: "E-mail Subscribers",
    icon: Mail,
    color: "var(--dt-teal)",
    path: "/admin/subscribers",
  },
];

const COLORS = [
  "#38bdf8",
  "#34d399",
  "#c084fc",
  "#f87171",
  "#fb923c",
  "#facc15",
  "#2dd4bf",
  "#60a5fa",
  "#a78bfa",
  "#4ade80",
  "#fbbf24",
  "#f472b6",
  "#22d3ee",
  "#818cf8",
  "#fb7185",
];

const panelStyle = {
  background: "var(--dt-surface)",
  border: "1px solid var(--dt-border)",
  borderRadius: "14px",
  padding: "20px",
  minWidth: 0,
};

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;

  return (
    <div
      style={{
        background: "var(--dt-field)",
        border: "1px solid var(--dt-border)",
        borderRadius: "8px",
        padding: "12px",
        color: "var(--dt-text)",
      }}
    >
      <p style={{ margin: "0 0 8px", color: "var(--dt-label)" }}>
        {label || payload[0].name}
      </p>

      {payload.map((item) => (
        <p
          key={item.dataKey}
          style={{
            margin: "4px 0",
            color: item.color || "#004280",
          }}
        >
          {item.name}: {Number(item.value).toLocaleString()}
        </p>
      ))}
    </div>
  );
};

export default function DashboardHome() {
  const navigate = useNavigate();

  const [counts, setCounts] = useState({});
  const [status, setStatus] = useState("loading");

  let user = null;

  try {
    user = JSON.parse(localStorage.getItem("adminUser") || "null");
  } catch {
    user = null;
  }

  const fetchStats = useCallback(async () => {
    try {
      setStatus("loading");

      const res = await axios.get("/api/stats");

      if (!res.data?.success) {
        throw new Error("Invalid statistics response");
      }

      setCounts(res.data.data || {});
      setStatus("ready");
    } catch (error) {
      console.error("Dashboard stats error:", error);
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // the API only returns the counters this role may see (counts.modules); show just those
  const visibleCards = counts.modules
    ? CARDS.filter((card) => counts.modules.includes(card.key))
    : CARDS;
  const sees = (key) => !counts.modules || counts.modules.includes(key);
  const showTrend = sees("news") || sees("events") || sees("complaints");

  const totalRecords = visibleCards.reduce(
    (sum, card) => sum + Number(counts[card.key] || 0),
    0,
  );

  const barData = visibleCards.map((card) => ({
    name: card.title,
    total: Number(counts[card.key] || 0),
  }));

  const pieData = (counts.complaintStatuses || []).filter(
    (item) => Number(item.value) > 0,
  );

  const lineData = counts.lineChart || [];

  return (
    <div
      style={{
        width: "100%",
        color: "var(--dt-text)",
        paddingBottom: "35px",
      }}
    >
      {/* HEADER */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "15px",
          marginBottom: "24px",
        }}
      >
        <div>
          <h2
            style={{
              margin: "0 0 7px",
              fontSize: "25px",
              fontWeight: 700,
            }}
          >
            Welcome back{user?.username ? `, ${user.username}` : ""}
          </h2>

          <p
            style={{
              margin: 0,
              color: "var(--dt-muted)",
              fontSize: "14px",
            }}
          >
            Debre Tabor City Administration Dashboard
          </p>
        </div>

        <button
          onClick={fetchStats}
          disabled={status === "loading"}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "10px 16px",
            background: "var(--dt-primary)",
            color: "#fff",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
          }}
        >
          <RefreshCw size={16} />
          {status === "loading" ? "Loading..." : "Refresh Stats"}
        </button>
      </div>

      {status === "loading" && (
        <p style={{ color: "var(--dt-muted)", padding: "30px" }}>
          Loading dashboard statistics...
        </p>
      )}

      {status === "error" && (
        <div
          style={{
            padding: "25px",
            background: "var(--dt-danger-bg)",
            border: "1px solid var(--dt-danger)",
            borderRadius: "10px",
            color: "var(--dt-danger)",
          }}
        >
          <p>Could not load dashboard statistics.</p>
          <button onClick={fetchStats}>Try Again</button>
        </div>
      )}

      {status === "ready" && (
        <>
          {/* 1. TOTAL RECORDS AT THE TOP */}
          <div
            style={{
              background: "linear-gradient(120deg, #1d4ed8, var(--dt-primary))",
              padding: "25px",
              borderRadius: "15px",
              marginBottom: "25px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "15px",
            }}
          >
            <div>
              <p
                style={{
                  margin: "0 0 8px",
                  color: "var(--dt-link)",
                  fontSize: "15px",
                }}
              >
                TOTAL PORTAL RECORDS
              </p>

              <h1
                style={{
                  margin: 0,
                  fontSize: "42px",
                  fontWeight: 800,
                }}
              >
                {totalRecords.toLocaleString()}
              </h1>

              <p
                style={{
                  margin: "8px 0 0",
                  color: "var(--dt-link)",
                  fontSize: "13px",
                }}
              >
                Across {visibleCards.length} portal section
                {visibleCards.length === 1 ? "" : "s"}
              </p>
            </div>

            <BarChart3 size={55} color="#004280" />
          </div>

          {showTrend && (
            <>
              {/* 2. FULL MONTHLY LINE CHART */}
              <section style={{ ...panelStyle, marginBottom: "22px" }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    marginBottom: "20px",
                  }}
                >
                  <Activity color="#004280" size={23} />

                  <div>
                    <h3 style={{ margin: 0, fontSize: "17px" }}>
                      Monthly Portal Activity
                    </h3>
                    <p
                      style={{
                        margin: "5px 0 0",
                        color: "var(--dt-muted)",
                        fontSize: "12px",
                      }}
                    >
                      News, Events and Complaints — last 12 months
                    </p>
                  </div>
                </div>

                {lineData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={360}>
                    <LineChart
                      data={lineData}
                      margin={{ top: 10, right: 15, left: 0, bottom: 5 }}
                    >
                      <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" />

                      <XAxis
                        dataKey="month"
                        stroke="#6b7280"
                        tick={{ fontSize: 11 }}
                      />

                      <YAxis
                        stroke="#6b7280"
                        allowDecimals={false}
                        tick={{ fontSize: 11 }}
                      />

                      <Tooltip content={<ChartTooltip />} />
                      <Legend />

                      {sees("news") && (
                        <Line
                          type="monotone"
                          dataKey="news"
                          name="News"
                          stroke="#38bdf8"
                          strokeWidth={3}
                          dot={{ r: 4 }}
                          activeDot={{ r: 7 }}
                        />
                      )}

                      {sees("events") && (
                        <Line
                          type="monotone"
                          dataKey="events"
                          name="Events"
                          stroke="#fb923c"
                          strokeWidth={3}
                          dot={{ r: 4 }}
                          activeDot={{ r: 7 }}
                        />
                      )}

                      {sees("complaints") && (
                        <Line
                          type="monotone"
                          dataKey="complaints"
                          name="Complaints"
                          stroke="#f87171"
                          strokeWidth={3}
                          dot={{ r: 4 }}
                          activeDot={{ r: 7 }}
                        />
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <p style={{ color: "var(--dt-muted)" }}>
                    No monthly activity data available.
                  </p>
                )}
              </section>
            </>
          )}

          {/* 3. BAR AND PIE CHARTS */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 380px), 1fr))",
              gap: "20px",
              marginBottom: "25px",
            }}
          >
            {/* BAR CHART */}
            <section style={panelStyle}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  marginBottom: "20px",
                }}
              >
                <BarChart3 color="#004280" size={22} />
                <h3 style={{ margin: 0, fontSize: "16px" }}>
                  All Portal Statistics
                </h3>
              </div>

              <ResponsiveContainer width="100%" height={350}>
                <BarChart
                  data={barData}
                  margin={{ top: 10, right: 10, left: -15, bottom: 75 }}
                >
                  <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" />

                  <XAxis
                    dataKey="name"
                    stroke="#6b7280"
                    angle={-40}
                    textAnchor="end"
                    interval={0}
                    tick={{ fontSize: 10 }}
                  />

                  <YAxis stroke="#6b7280" allowDecimals={false} />

                  <Tooltip content={<ChartTooltip />} />

                  <Bar
                    dataKey="total"
                    name="Records"
                    fill="#38bdf8"
                    radius={[5, 5, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </section>

            {sees("complaints") && (
              <>
                {/* COMPLAINT PIE CHART */}
                <section style={panelStyle}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      marginBottom: "20px",
                    }}
                  >
                    <PieIcon color="#7c3aed" size={22} />
                    <h3 style={{ margin: 0, fontSize: "16px" }}>
                      Complaint Status Distribution
                    </h3>
                  </div>

                  {pieData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={350}>
                      <PieChart>
                        <Pie
                          data={pieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="45%"
                          innerRadius={55}
                          outerRadius={105}
                          paddingAngle={3}
                          label={({ name, percent }) =>
                            `${name}: ${(percent * 100).toFixed(0)}%`
                          }
                        >
                          {pieData.map((item, index) => (
                            <Cell
                              key={item.name}
                              fill={COLORS[index % COLORS.length]}
                            />
                          ))}
                        </Pie>

                        <Tooltip content={<ChartTooltip />} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <p
                      style={{
                        color: "var(--dt-muted)",
                        textAlign: "center",
                        padding: "100px 0",
                      }}
                    >
                      No complaint status data available.
                    </p>
                  )}
                </section>
              </>
            )}
          </div>

          {/* 4. ALL STATISTICS CARDS AT THE BOTTOM */}
          <h3
            style={{
              fontSize: "18px",
              margin: "10px 0 15px",
            }}
          >
            All Portal Statistics
          </h3>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))",
              gap: "16px",
            }}
          >
            {visibleCards.map(({ key, title, icon: Icon, color, path }) => {
              const cardContent = (
                <>
                  <span>
                    <span
                      style={{
                        display: "block",
                        fontSize: "13px",
                        color: "var(--dt-muted)",
                      }}
                    >
                      {title}
                    </span>

                    <span
                      style={{
                        display: "block",
                        fontSize: "28px",
                        fontWeight: 700,
                        marginTop: "5px",
                      }}
                    >
                      {Number(counts[key] || 0).toLocaleString()}
                    </span>
                  </span>

                  <span
                    style={{
                      background: `${color}22`,
                      padding: "12px",
                      borderRadius: "10px",
                      color,
                      display: "flex",
                    }}
                  >
                    <Icon size={23} />
                  </span>
                </>
              );

              return (
                <button
                  key={key}
                  onClick={() => path && navigate(path)}
                  disabled={!path}
                  style={{
                    background: "var(--dt-surface)",
                    border: "1px solid var(--dt-border)",
                    borderRadius: "12px",
                    padding: "20px",
                    cursor: path ? "pointer" : "default",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    textAlign: "left",
                    color: "var(--dt-text)",
                    opacity: 1,
                  }}
                >
                  {cardContent}
                </button>
              );
            })}
          </div>
          {/* 5. PENDING COMPLAINTS */}
          {sees('complaints') && (
            <button
              onClick={() => navigate('/admin/complaints')}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '15px',
                width: '100%',
                marginTop: '22px',
                padding: '18px 20px',
                background: 'rgba(248,113,113,0.10)',
                border: '1px solid rgba(248,113,113,0.4)',
                borderRadius: '12px',
                color: 'var(--dt-danger)',
                cursor: 'pointer',
                textAlign: 'left'
              }}
            >
              <span>
                <strong>Pending Complaints</strong>
                <span style={{
                  display: 'block',
                  color: 'var(--dt-danger)',
                  fontSize: '13px',
                  marginTop: '5px'
                }}>
                  Complaints waiting for administrator review
                </span>
              </span>

              <strong style={{ fontSize: '28px' }}>
                {Number(counts.pendingComplaints || 0)}
              </strong>
            </button>
          )}

        </>
      )}
    </div>
  );
}
