import React, { useState, useEffect, useCallback } from "react";
import api from "../api";
import { Send, Trash2, Search, Mail } from "lucide-react";

const input = {
  width: "100%",
  padding: "10px",
  backgroundColor: "var(--dt-field)",
  border: "1px solid var(--dt-border)",
  borderRadius: "6px",
  color: "var(--dt-text)",
  boxSizing: "border-box",
};
const label = {
  display: "block",
  marginBottom: "6px",
  fontSize: "13px",
  fontWeight: 600,
  color: "var(--dt-label)",
};
const card = {
  background: "var(--dt-surface)",
  border: "1px solid var(--dt-border)",
  borderRadius: "12px",
  padding: "20px",
  marginBottom: "24px",
};

// Where each announcement type lives on the public site and which fields give its title.
const SOURCES = {
  news: {
    label: "News",
    api: "/api/news",
    path: "/announcements/news",
    title: "title",
  },
  vacancies: {
    label: "Job vacancy",
    api: "/api/vacancies",
    path: "/announcements/vacancy",
    title: "title",
  },
  tenders: {
    label: "Tender",
    api: "/api/tenders",
    path: "/announcements/tender",
    title: "title",
  },
  events: {
    label: "Event",
    api: "/api/events",
    path: "/announcements/events",
    title: "title",
  },
  noticeboard: {
    label: "Notice",
    api: "/api/noticeboard",
    path: "/announcements/notices",
    title: "title",
  },
};
const SITE_URL = (
  import.meta.env.VITE_PUBLIC_SITE_URL || "http://localhost:5173"
).replace(/\/+$/, "");
const EMPTY = {
  subject_en: "",
  message_en: "",
  subject_am: "",
  message_am: "",
  link: "",
};

export default function Subscribers() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState(EMPTY);
  const [kind, setKind] = useState("");
  const [items, setItems] = useState([]);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/subscribers");
      setRows(res.data.data || []);
    } catch (e) {
      setResult({
        ok: false,
        text: e.response?.data?.message || "Could not load subscribers.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // choose "Vacancy" etc. -> list the latest published items to prefill the message
  useEffect(() => {
    if (!kind) {
      setItems([]);
      return;
    }
    api
      .get(SOURCES[kind].api, { params: { limit: 20 } })
      .then((r) => setItems(r.data.data || []))
      .catch(() => setItems([]));
  }, [kind]);

  const prefill = (id) => {
    const it = items.find((x) => String(x.id) === id);
    if (!it) return;
    const s = SOURCES[kind];
    setMsg({
      subject_en: `${s.label}: ${it[`${s.title}_en`] || ""}`.slice(0, 200),
      subject_am: it[`${s.title}_am`] || "",
      message_en: `A new ${s.label.toLowerCase()} has been published on the Debre Tabor City Administration website:\n\n${it[`${s.title}_en`] || ""}`,
      message_am: it[`${s.title}_am`]
        ? `በደብረ ታቦር ከተማ አስተዳደር ድረ-ገጽ አዲስ መረጃ ታትሟል፦\n\n${it[`${s.title}_am`]}`
        : "",
      link: `${SITE_URL}${s.path}/${it.id}`,
    });
  };

  const send = async (e) => {
    e.preventDefault();
    const active = rows.filter((r) => r.is_active).length;
    if (!window.confirm(`Send this e-mail to ${active} active subscriber(s)?`))
      return;
    setSending(true);
    setResult(null);
    try {
      const res = await api.post("/api/subscribers/broadcast", msg);
      setResult({
        ok: !res.data.failed,
        text: `Sent to ${res.data.sent} of ${res.data.total} subscribers${res.data.failed ? ` (${res.data.failed} failed: ${res.data.error || "unknown error"})` : ""}.`,
      });
      setMsg(EMPTY);
      setKind("");
    } catch (err) {
      setResult({
        ok: false,
        text: err.response?.data?.message || "Sending failed.",
      });
    } finally {
      setSending(false);
    }
  };

  const remove = async (r) => {
    if (!window.confirm(`Delete ${r.email}?`)) return;
    try {
      await api.delete(`/api/subscribers/${r.id}`);
      load();
    } catch {
      alert("Failed to delete.");
    }
  };

  const shown = rows.filter((r) =>
    r.email.toLowerCase().includes(q.trim().toLowerCase()),
  );
  const active = rows.filter((r) => r.is_active).length;
  const set = (k) => (e) => setMsg({ ...msg, [k]: e.target.value });

  return (
    <div style={{ color: "var(--dt-text)" }}>
      <h3
        style={{
          margin: "0 0 5px 0",
          fontSize: "22px",
          color: "var(--dt-text)",
          fontWeight: 700,
        }}
      >
        E-mail Subscribers (ተመዝጋቢዎች)
      </h3>
      <p style={{ margin: "0 0 22px", fontSize: "14px", color: "var(--dt-muted)" }}>
        Citizens who subscribed on the website: {rows.length} total, {active}{" "}
        active. Complaint replies are e-mailed automatically when you change a
        complaint’s status (if the citizen gave an address).
      </p>

      <form onSubmit={send} style={card}>
        <h4
          style={{
            margin: "0 0 14px",
            color: "var(--dt-text)",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <Send size={17} /> Send an update to all active subscribers
        </h4>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "14px",
            marginBottom: "14px",
          }}
        >
          <div>
            <label style={label}>Start from a published item (optional)</label>
            <select
              style={input}
              value={kind}
              onChange={(e) => {
                setKind(e.target.value);
              }}
            >
              <option value="">Write my own message</option>
              {Object.entries(SOURCES).map(([k, s]) => (
                <option key={k} value={k}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          {kind && (
            <div>
              <label style={label}>Item</label>
              <select
                style={input}
                defaultValue=""
                onChange={(e) => prefill(e.target.value)}
              >
                <option value="" disabled>
                  Choose…
                </option>
                {items.map((it) => (
                  <option key={it.id} value={it.id}>
                    {it[`${SOURCES[kind].title}_en`]}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(100%, 420px), 1fr))",
            gap: "14px",
          }}
        >
          <div>
            <label style={label}>Subject (English) *</label>
            <input
              style={input}
              required
              maxLength={200}
              value={msg.subject_en}
              onChange={set("subject_en")}
            />
          </div>
          <div>
            <label style={label}>Subject (Amharic)</label>
            <input
              style={input}
              maxLength={200}
              value={msg.subject_am}
              onChange={set("subject_am")}
            />
          </div>
          <div>
            <label style={label}>Message (English) *</label>
            <textarea
              style={{ ...input, height: "110px" }}
              required
              maxLength={10000}
              value={msg.message_en}
              onChange={set("message_en")}
            />
          </div>
          <div>
            <label style={label}>
              Message (Amharic) — sent to Amharic subscribers
            </label>
            <textarea
              style={{ ...input, height: "110px" }}
              maxLength={10000}
              value={msg.message_am}
              onChange={set("message_am")}
            />
          </div>
        </div>
        <div style={{ marginTop: "14px" }}>
          <label style={label}>Link (optional, https://…)</label>
          <input
            style={input}
            type="url"
            maxLength={500}
            value={msg.link}
            onChange={set("link")}
          />
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
            marginTop: "16px",
            flexWrap: "wrap",
          }}
        >
          <button
            type="submit"
            disabled={sending || active === 0}
            style={{
              padding: "10px 20px",
              backgroundColor: "var(--dt-primary)",
              color: "#ffffff",
              border: "none",
              borderRadius: "6px",
              fontWeight: "bold",
              cursor: "pointer",
              opacity: sending || active === 0 ? 0.5 : 1,
            }}
          >
            {sending ? "Sending…" : `Send to ${active} subscriber(s)`}
          </button>
          {result && (
            <span
              role="status"
              style={{
                fontSize: "13px",
                color: result.ok ? "var(--dt-success)" : "var(--dt-danger)",
              }}
            >
              {result.text}
            </span>
          )}
        </div>
      </form>

      <div style={{ marginBottom: "14px", position: "relative" }}>
        <Search
          size={18}
          color="#6b7280"
          style={{
            position: "absolute",
            left: "12px",
            top: "50%",
            transform: "translateY(-50%)",
          }}
        />
        <input
          style={{ ...input, padding: "10px 12px 10px 40px" }}
          placeholder="Search e-mail…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      {loading ? (
        <p style={{ color: "var(--dt-muted)" }}>Loading…</p>
      ) : (
        <div
          style={{
            background: "var(--dt-surface)",
            border: "1px solid var(--dt-border)",
            borderRadius: "12px",
            overflowX: "auto",
          }}
        >
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              textAlign: "left",
              minWidth: "480px",
            }}
          >
            <thead>
              <tr
                style={{
                  backgroundColor: "var(--dt-field)",
                  color: "var(--dt-muted)",
                  fontSize: "13px",
                }}
              >
                {["E-mail", "Language", "Status", "Subscribed", ""].map(
                  (h, i) => (
                    <th key={i} style={{ padding: "14px 18px" }}>
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 ? (
                <tr>
                  <td
                    colSpan="5"
                    style={{
                      padding: "30px",
                      textAlign: "center",
                      color: "var(--dt-faint)",
                    }}
                  >
                    <Mail size={16} style={{ verticalAlign: "middle" }} /> No
                    subscribers found.
                  </td>
                </tr>
              ) : (
                shown.map((r) => (
                  <tr
                    key={r.id}
                    style={{
                      borderTop: "1px solid var(--dt-border)",
                      fontSize: "14px",
                      color: "var(--dt-label)",
                    }}
                  >
                    <td style={{ padding: "12px 18px", color: "var(--dt-text)" }}>
                      {r.email}
                    </td>
                    <td style={{ padding: "12px 18px" }}>
                      {r.language === "am" ? "አማርኛ" : "English"}
                    </td>
                    <td
                      style={{
                        padding: "12px 18px",
                        color: r.is_active ? "var(--dt-success)" : "var(--dt-danger)",
                      }}
                    >
                      {r.is_active ? "Active" : "Unsubscribed"}
                    </td>
                    <td style={{ padding: "12px 18px", color: "var(--dt-muted)" }}>
                      {new Date(r.created_at).toLocaleDateString()}
                    </td>
                    <td style={{ padding: "12px 18px", textAlign: "right" }}>
                      <button
                        aria-label={`Delete ${r.email}`}
                        onClick={() => remove(r)}
                        style={{
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          color: "var(--dt-danger)",
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
