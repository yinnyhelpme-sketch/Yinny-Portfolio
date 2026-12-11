"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { discordExperiences, type ExperienceRole } from "@/lib/catalog";
import {
  Activity,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bot,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  ExternalLink,
  Gamepad2,
  Globe2,
  Heart,
  Layers3,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  X
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

type Tab = "home" | "games" | "statistics" | "experience" | "about";
type StudioGroup = {
  id: string;
  name: string;
  url: string;
  discordUrl: string | null;
  note: string;
};
type Snapshot = {
  id?: string;
  recordedAt: string;
  visits: number | null;
  playing: number | null;
  favorites: number | null;
  upVotes: number | null;
  downVotes: number | null;
};
type Game = {
  id: string;
  universeId: string;
  placeId: string;
  name: string;
  description: string;
  creatorName: string | null;
  creatorType: string | null;
  sourceGroupId: string | null;
  sourceGroupName: string | null;
  robloxUrl: string;
  iconUrl: string | null;
  thumbnailUrl: string | null;
  createdOnRoblox: string | null;
  updatedOnRoblox: string | null;
  visits: number | null;
  playing: number | null;
  favorites: number | null;
  upVotes: number | null;
  downVotes: number | null;
  lastFetchedAt?: string | null;
  snapshots?: Snapshot[];
  previewOnly?: boolean;
};
type HistoryResponse = {
  configured: boolean;
  points: Snapshot[];
  analytics: Array<{ metric: string; time: string; value: number; breakdown?: string }>;
};

const groupArt: Record<string, string> = {
  "993975684": "/assets/portfolio-artwork-04.png",
  "212251875": "/assets/portfolio-artwork-02.png",
  "348801278": "/assets/portfolio-artwork-01.png",
  "187288153": "/assets/portfolio-artwork-05.png"
};

const tabs: Array<{ key: Tab; label: string }> = [
  { key: "home", label: "Home" },
  { key: "games", label: "Games" },
  { key: "statistics", label: "Statistics" },
  { key: "experience", label: "Experience" },
  { key: "about", label: "About" }
];

function numberLabel(value: number | null | undefined) {
  if (value == null || !Number.isFinite(value)) return "Unavailable";
  return new Intl.NumberFormat("en-US", { notation: value >= 10_000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(value);
}
function breakdownText(raw?: string) {
  if (!raw || raw === "[]") return "";
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((item) => {
        if (item && typeof item === "object") {
          const record = item as Record<string, unknown>;
          const dimension = String(record.dimension ?? "");
          const value = record.value ?? Object.values(record)[0];
          if (dimension === "IsNewUser") return String(value).toLowerCase() === "true" ? "New users" : "Returning users";
          return value == null ? "" : String(value);
        }
        return String(item);
      }).filter(Boolean).join(" · ");
    }
    return String(parsed);
  } catch {
    return raw;
  }
}
function dateLabel(value: string | null | undefined) {
  if (!value) return "Unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unavailable";
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(date);
}
function timeLabel(value: string | null | undefined) {
  if (!value) return "Not synced yet";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not synced yet";
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
}
function sumAvailable(values: Array<number | null | undefined>) {
  const available = values.filter((value): value is number => value != null && Number.isFinite(value));
  return available.length ? available.reduce((sum, value) => sum + value, 0) : null;
}
function likeRatio(game: Game) {
  if (game.upVotes == null || game.downVotes == null || game.upVotes + game.downVotes === 0) return null;
  return Math.round((game.upVotes / (game.upVotes + game.downVotes)) * 100);
}
function metricValue(game: Game | null, key: "visits" | "playing" | "favorites" | "upVotes" | "downVotes") {
  if (!game) return "Select a game";
  return numberLabel(game[key]);
}

function RobloxMark({ size = 17 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M5.3 2.6 22 6.7l-4.1 14.7L1.2 17.3 5.3 2.6Zm1.9 4.2-2.1 7.8 9.8 2.7 2.1-7.8-9.8-2.7Zm3.1 3.5 3.8 1.1-1 3.7-3.8-1.1 1-3.7Z" />
    </svg>
  );
}
function DiscordMark({ size = 17 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19.7 5.1A18.4 18.4 0 0 0 15.2 3.7l-.6 1.2a16.7 16.7 0 0 0-5.2 0l-.6-1.2a18.3 18.3 0 0 0-4.5 1.4C1.5 9.3.7 13.4 1.1 17.4a18.4 18.4 0 0 0 5.5 2.8l1.2-1.9-1.8-.9.4-.3c3.5 1.6 7.4 1.6 10.9 0l.4.3-1.8.9 1.2 1.9a18.3 18.3 0 0 0 5.5-2.8c.5-4.7-.8-8.7-2.9-12.3ZM8.9 14.6c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Zm6.2 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Z" />
    </svg>
  );
}

function StatPill({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="stat-pill">
      <span className="stat-pill-icon">{icon}</span>
      <span className="stat-pill-copy"><small>{label}</small><strong>{value}</strong></span>
    </div>
  );
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="chart-empty">
      <div className="chart-empty-icon"><Activity size={20} /></div>
      <strong>Historical data will appear here</strong>
      <p>{message}</p>
    </div>
  );
}

function MetricCard({ label, value, detail, icon }: { label: string; value: string; detail: string; icon: ReactNode }) {
  return (
    <div className="metric-card">
      <div className="metric-card-top"><span>{label}</span><span className="metric-icon">{icon}</span></div>
      <strong>{value}</strong>
      <small>{detail}</small>
    </div>
  );
}

export default function Portfolio() {
  const [tab, setTab] = useState<Tab>("home");
  const [experienceRole, setExperienceRole] = useState<ExperienceRole | "All">("All");
  const [groups, setGroups] = useState<StudioGroup[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [selected, setSelected] = useState<Game | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("visits");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const [persistenceEnabled, setPersistenceEnabled] = useState(false);
  const [groupErrors, setGroupErrors] = useState<Array<{ groupId: string; error: string }>>([]);
  const [pageError, setPageError] = useState("");
  const [showManager, setShowManager] = useState(false);
  const [addUrl, setAddUrl] = useState("");
  const [adminToken, setAdminToken] = useState("");
  const [adding, setAdding] = useState(false);
  const [managerMessage, setManagerMessage] = useState("");
  const [history, setHistory] = useState<HistoryResponse | null>(null);
  const [historyRange, setHistoryRange] = useState("30d");
  const [historyLoading, setHistoryLoading] = useState(false);
  const [compareA, setCompareA] = useState("");
  const [compareB, setCompareB] = useState("");

  const loadPortfolio = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    else setRefreshing(true);
    setPageError("");
    try {
      const response = await fetch("/api/portfolio", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Portfolio data could not be loaded.");
      setGroups(payload.groups ?? []);
      setGames(payload.games ?? []);
      setPersistenceEnabled(Boolean(payload.persistenceEnabled));
      setGroupErrors(payload.groupErrors ?? []);
      setLastCheckedAt(payload.lastCheckedAt ?? new Date().toISOString());
    } catch (error) {
      setPageError(error instanceof Error ? error.message : "Something went wrong while loading the portfolio.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadPortfolio();
  }, [loadPortfolio]);

  useEffect(() => {
    if (!selected) {
      setHistory(null);
      return;
    }
    let cancelled = false;
    setHistoryLoading(true);
    fetch(`/api/games/${encodeURIComponent(selected.id)}/history?range=${historyRange}`, { cache: "no-store" })
      .then((response) => response.json())
      .then((payload) => { if (!cancelled) setHistory(payload); })
      .catch(() => { if (!cancelled) setHistory({ configured: false, points: [], analytics: [] }); })
      .finally(() => { if (!cancelled) setHistoryLoading(false); });
    return () => { cancelled = true; };
  }, [selected, historyRange]);

  const filteredGames = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = games.filter((game) =>
      !needle || game.name.toLowerCase().includes(needle) || (game.sourceGroupName ?? "").toLowerCase().includes(needle)
    );
    return [...filtered].sort((a, b) => {
      const left = a[sort as "visits" | "playing" | "favorites"];
      const right = b[sort as "visits" | "playing" | "favorites"];
      return (right ?? -1) - (left ?? -1);
    });
  }, [games, query, sort]);

  const selectedGroup = selected?.sourceGroupId ? groups.find((group) => group.id === selected.sourceGroupId) : null;
  const chartPoints = useMemo(() => {
    const values = history?.points ?? selected?.snapshots ?? [];
    return [...values].sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime()).map((point) => ({
      date: new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(point.recordedAt)),
      visits: point.visits,
      players: point.playing
    }));
  }, [history, selected]);
  const analyticsPoints = useMemo(() => {
    const format = (metric: string) => (history?.analytics ?? []).filter((point) => point.metric === metric && (!point.breakdown || point.breakdown === "[]")).map((point) => ({
      date: new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(point.time)),
      dau: point.value
    }));
    return {
      daily: format("DailyActiveUsers"),
      weekly: format("DailyActiveUsersWeekly"),
      monthly: format("DailyActiveUsersMonthly")
    };
  }, [history]);

  const handleAddGame = async () => {
    if (!addUrl.trim()) {
      setManagerMessage("Paste a Roblox game or community URL first.");
      return;
    }
    setAdding(true);
    setManagerMessage("Checking the Roblox URL…");
    try {
      const previewResponse = await fetch("/api/roblox/discover", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: addUrl.trim() })
      });
      const preview = await previewResponse.json();
      if (!previewResponse.ok) throw new Error(preview.error || "Roblox could not identify this URL.");
      if (adminToken.trim() && persistenceEnabled) {
        const saveResponse = await fetch("/api/games", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-admin-token": adminToken.trim() },
          body: JSON.stringify({ url: addUrl.trim() })
        });
        const saved = await saveResponse.json();
        if (!saveResponse.ok) throw new Error(saved.error || "The experiences were found, but could not be saved.");
        setManagerMessage(`Added ${saved.added} experience${saved.added === 1 ? "" : "s"} to the saved portfolio.`);
        await loadPortfolio(true);
      } else {
        setGames((current) => {
          const existing = new Set(current.map((game) => game.universeId));
          const additions = (preview.games as Game[]).filter((game) => !existing.has(game.universeId)).map((game) => ({ ...game, id: game.universeId, previewOnly: true }));
          return [...current, ...additions];
        });
        setManagerMessage(`${preview.count} experience${preview.count === 1 ? "" : "s"} found. Added to this session only. Configure the database and admin token to save permanently.`);
      }
      setAddUrl("");
    } catch (error) {
      setManagerMessage(error instanceof Error ? error.message : "Could not add this Roblox URL.");
    } finally {
      setAdding(false);
    }
  };

  const selectedA = games.find((game) => game.universeId === compareA) ?? null;
  const selectedB = games.find((game) => game.universeId === compareB) ?? null;

  return (
    <main className="site-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="topbar">
        <a className="brand" href="#top" onClick={(event) => { event.preventDefault(); setTab("home"); setSelected(null); }}>
          <span className="brand-mark">Y<span>.</span></span>
          <span className="brand-copy"><strong>YINNYDINNY</strong><small>ROBLOX PORTFOLIO</small></span>
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          {tabs.map((item) => (
            <button key={item.key} className={tab === item.key ? "nav-link active" : "nav-link"} onClick={() => { setSelected(null); setTab(item.key); }}>
              {item.label}
            </button>
          ))}
        </nav>
        <div className="topbar-actions">
          <span className="availability"><i /> Open to opportunities</span>
          <button className="icon-button" aria-label="Manage portfolio" onClick={() => { setManagerMessage(""); setShowManager(true); }}><Plus size={17} /></button>
        </div>
      </header>

      {tab === "home" && (
        <>
          <section className="hero-section" id="top">
            <div className="hero-copy">
              <div className="eyebrow"><span className="eyebrow-line" /> COMMUNITY OPERATIONS · ROBLOX EXPERIENCES</div>
              <h1>Building stronger<br /><span>game communities.</span></h1>
              <p className="hero-lede">A portfolio of Roblox experiences and Discord communities. Explore the games, review public performance, and see the community leadership behind each project.</p>
              <div className="hero-actions">
                <button className="primary-button" onClick={() => setTab("games")}>Explore experiences <ArrowUpRight size={16} /></button>
                <button className="text-button" onClick={() => setTab("about")}>About my work <ArrowRight size={16} /></button>
              </div>
              <div className="hero-trust-row">
                <span><Users size={15} /> 90K+ largest community</span>
                <span><Bot size={15} /> 15+ bots managed</span>
                <span><ShieldCheck size={15} /> Community operations</span>
              </div>
            </div>
            <div className="hero-visual">
              <div className="hero-orbit orbit-a" />
              <div className="hero-orbit orbit-b" />
              <div className="hero-glow" />
              <div className="hero-console">
                <div className="console-topline"><span>PORTFOLIO OVERVIEW</span><span className="live-dot">SYNCED</span></div>
                <div className="console-avatar"><span>Y</span><i /></div>
                <div className="console-name">YinnyDinny</div>
                <div className="console-subtitle">Community Management · Roblox</div>
                <div className="console-divider" />
                <div className="console-stats">
                  <div><strong>90K<span>+</span></strong><small>Largest server</small></div>
                  <div><strong>15<span>+</span></strong><small>Bot systems</small></div>
                  <div><strong>{games.length || "—"}</strong><small>Experiences</small></div>
                </div>
                <div className="console-footer"><span><Activity size={13} /> PUBLIC DATA CONNECTED</span><span>{lastCheckedAt ? "Updated" : "Awaiting sync"}</span></div>
              </div>
              <div className="float-card float-card-top"><span className="float-icon"><Gamepad2 size={15} /></span><div><strong>Game portfolio</strong><small>Connected experiences</small></div><ArrowUpRight size={15} /></div>
              <div className="float-card float-card-bottom"><span className="float-icon green"><Activity size={15} /></span><div><strong>Statistics</strong><small>Live public metrics</small></div><span className="float-pulse" /></div>
            </div>
          </section>

          <section className="summary-strip">
            <div className="summary-intro"><span className="section-kicker">AT A GLANCE</span><strong>Communities, games<br />and operations.</strong></div>
            <StatPill icon={<Users size={17} />} label="Largest server" value="90K+" />
            <StatPill icon={<Bot size={17} />} label="Bots managed" value="15+" />
            <StatPill icon={<Gamepad2 size={17} />} label="Public experiences" value={loading ? "Loading" : String(games.length)} />
            <StatPill icon={<Layers3 size={17} />} label="Discord communities" value={String(discordExperiences.length)} />
          </section>

          <section className="section-block community-experience-preview">
            <div className="section-heading">
              <div><span className="section-kicker">COMMUNITY LEADERSHIP</span><h2>Discord experience</h2><p>Leadership, administration, community management and moderation across Discord communities and Roblox projects.</p></div>
              <button className="outline-button" onClick={() => setTab("experience")}>View all experience <ArrowUpRight size={15} /></button>
            </div>
            <ExperienceGrid items={discordExperiences.slice(0, 3)} />
          </section>

          <section className="section-block" id="games-preview">
            <div className="section-heading">
              <div><span className="section-kicker">THE PORTFOLIO</span><h2>Selected experiences</h2><p>Explore the Roblox games connected to the studio communities in this portfolio.</p></div>
              <button className="outline-button" onClick={() => setTab("games")}>View all games <ArrowUpRight size={15} /></button>
            </div>
            <GameGrid games={games.slice(0, 3)} loading={loading} onSelect={setSelected} />
          </section>

          <section className="section-block studios-section">
            <div className="section-heading">
              <div><span className="section-kicker">STUDIO NETWORK</span><h2>Communities & studios</h2><p>Roblox community links supplied in the portfolio brief.</p></div>
            </div>
            <GroupGrid groups={groups} />
            {groupErrors.length > 0 && <p className="inline-note"><CircleHelp size={14} /> {groupErrors.length} group feed{groupErrors.length === 1 ? "" : "s"} could not be read on this sync. You can retry from the refresh control.</p>}
          </section>
        </>
      )}

      {tab === "games" && (
        <section className="page-section">
          <div className="page-heading-row">
            <div><span className="section-kicker">ROBLOX PORTFOLIO</span><h1>Games & experiences</h1><p>Experience details and public Roblox statistics are retrieved automatically.</p></div>
            <button className="primary-button compact" onClick={() => { setManagerMessage(""); setShowManager(true); }}><Plus size={16} /> Add experience</button>
          </div>
          <div className="toolbar">
            <div className="search-field"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search experiences or studios" /></div>
            <label className="sort-select"><span>Sort by</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="visits">Total visits</option><option value="playing">Active players</option><option value="favorites">Favorites</option></select><ChevronDown size={14} /></label>
            <button className="icon-button refresh-button" aria-label="Refresh games" onClick={() => void loadPortfolio(true)} disabled={refreshing}><RefreshCw size={16} className={refreshing ? "spin" : ""} /></button>
          </div>
          {pageError && <div className="notice warning"><CircleHelp size={16} /> {pageError}</div>}
          <GameGrid games={filteredGames} loading={loading} onSelect={setSelected} />
          <p className="data-footnote"><span className="live-dot" /> Public Roblox values are refreshed when the portfolio sync runs. Historical charts require a configured database.</p>
        </section>
      )}

      {tab === "statistics" && (
        <section className="page-section">
          <div className="page-heading-row">
            <div><span className="section-kicker">PERFORMANCE</span><h1>Statistics dashboard</h1><p>Current public metrics and saved historical snapshots. Missing values are shown as unavailable.</p></div>
            <div className="last-sync"><Clock3 size={15} /><span>Last portfolio sync</span><strong>{timeLabel(lastCheckedAt)}</strong></div>
          </div>
          <div className="dashboard-grid">
            <MetricCard label="Experiences found" value={String(games.length)} detail="Across the listed studio communities" icon={<Gamepad2 size={17} />} />
            <MetricCard label="Total visits" value={numberLabel(sumAvailable(games.map((game) => game.visits)))} detail="Sum of available public visit totals" icon={<Globe2 size={17} />} />
            <MetricCard label="Current players" value={numberLabel(sumAvailable(games.map((game) => game.playing)))} detail="Sum of currently reported players" icon={<Users size={17} />} />
            <MetricCard label="Favorites" value={numberLabel(sumAvailable(games.map((game) => game.favorites)))} detail="Only where Roblox returns a value" icon={<Heart size={17} />} />
          </div>
          <div className="panel chart-panel">
            <div className="panel-heading"><div><span className="section-kicker">COMPARE PERFORMANCE</span><h3>Experience comparison</h3><p>Compare only metrics returned by Roblox for each selected experience.</p></div><span className="panel-tag">LIVE PUBLIC DATA</span></div>
            <div className="compare-selects">
              <label><span>Experience A</span><select value={compareA} onChange={(event) => setCompareA(event.target.value)}><option value="">Select experience</option>{games.map((game) => <option key={game.universeId} value={game.universeId}>{game.name}</option>)}</select></label>
              <span className="vs-pill">VS</span>
              <label><span>Experience B</span><select value={compareB} onChange={(event) => setCompareB(event.target.value)}><option value="">Select experience</option>{games.map((game) => <option key={game.universeId} value={game.universeId}>{game.name}</option>)}</select></label>
            </div>
            <div className="comparison-table">
              <div className="comparison-row comparison-header"><span>Metric</span><strong>{selectedA?.name ?? "Experience A"}</strong><strong>{selectedB?.name ?? "Experience B"}</strong></div>
              {([
                ["Total visits", "visits"], ["Current players", "playing"], ["Favorites", "favorites"], ["Like ratio", "ratio"]
              ] as const).map(([label, key]) => (
                <div className="comparison-row" key={key}><span>{label}</span><strong>{key === "ratio" ? (selectedA && likeRatio(selectedA) != null ? `${likeRatio(selectedA)}%` : "Unavailable") : metricValue(selectedA, key)}</strong><strong>{key === "ratio" ? (selectedB && likeRatio(selectedB) != null ? `${likeRatio(selectedB)}%` : "Unavailable") : metricValue(selectedB, key)}</strong></div>
              ))}
            </div>
          </div>
          <div className="panel dashboard-note-panel">
            <div className="notice-icon"><ShieldCheck size={19} /></div>
            <div><strong>Private analytics require experience access.</strong><p>Daily active users, retention, country breakdowns and platform breakdowns are retrieved through Roblox Open Cloud Analytics. A key must have analytics read permission for each experience. The dashboard does not estimate or fabricate these values.</p></div>
          </div>
        </section>
      )}

      {tab === "experience" && (
        <section className="page-section experience-page">
          <div className="page-heading-row">
            <div><span className="section-kicker">COMMUNITY EXPERIENCE</span><h1>Discord communities</h1><p>Roles, server sizes and associated Roblox experiences across the communities listed in this portfolio. Open each Discord invite or the separately listed Roblox destination.</p></div>
            <div className="experience-total"><strong>{discordExperiences.length}</strong><span>listed communities</span></div>
          </div>
          <div className="experience-filter" aria-label="Filter by role">
            {(["All", "Owner", "Administrator", "Community Manager", "Moderator", "Trial Moderator", "Former"] as const).map((role) => (
              <button key={role} className={experienceRole === role ? "active" : ""} onClick={() => setExperienceRole(role)}>{role}</button>
            ))}
          </div>
          <ExperienceGrid items={discordExperiences.filter((experience) => experienceRole === "All" || experience.role === experienceRole)} />
          <p className="experience-disclaimer">Member counts and CCU ranges are the figures supplied for this portfolio. They are not live Discord or Roblox analytics. Prehistoric Farm and Gardening Odyssey share the same Roblox group destination.</p>
        </section>
      )}

      {tab === "about" && (
        <section className="page-section about-page">
          <div className="about-hero">
            <div className="about-avatar">Y<span>.</span></div>
            <div><span className="section-kicker">ABOUT THE PORTFOLIO</span><h1>YinnyDinny</h1><p>Community Manager · Staff Operations · Roblox Experience Portfolio</p></div>
          </div>
          <div className="about-columns">
            <div className="panel about-panel"><span className="section-kicker">OVERVIEW</span><h2>Communities built with structure.</h2><p>I focus on community management, staff organization, moderation systems, and the operational details that help online communities grow and stay organized.</p><p>This portfolio brings the Roblox experiences and studio communities together in one place, with public game information and real analytics where access is available.</p><div className="about-stats"><div><strong>90K+</strong><small>Largest listed community</small></div><div><strong>15+</strong><small>Customizable bots</small></div><div><strong>{discordExperiences.length}</strong><small>Discord communities</small></div></div></div>
            <div className="panel skills-panel"><span className="section-kicker">CORE SKILLS</span><div className="skill-row"><span className="skill-icon"><Users size={17} /></span><div><strong>Staff management</strong><small>Recruiting, guiding, training, protocols and task coordination.</small></div></div><div className="skill-row"><span className="skill-icon"><ShieldCheck size={17} /></span><div><strong>Community management</strong><small>Moderation standards, community safety and events.</small></div></div><div className="skill-row"><span className="skill-icon"><Bot size={17} /></span><div><strong>Bot management</strong><small>Configuration and maintenance across 15+ customizable bots.</small></div></div><div className="skill-row"><span className="skill-icon"><Layers3 size={17} /></span><div><strong>Department management</strong><small>Coordination across testing, content creators and game teams.</small></div></div></div>
          </div>
          <div className="panel artwork-panel"><div className="panel-heading"><div><span className="section-kicker">ORIGINAL PORTFOLIO ASSETS</span><h3>Artwork from the supplied brief</h3><p>These image assets were carried over from page 10 of the source PDF.</p></div></div><div className="artwork-grid">{[1,2,4,5,6].map((num) => <div className="artwork-tile" key={num}><Image src={`/assets/portfolio-artwork-0${num}.png`} alt={`Original portfolio artwork ${num}`} width={140} height={140} unoptimized /></div>)}</div></div>
          <div className="previous-links"><span>Previous portfolio references</span><a href="https://yinnydinnyport.vercel.app/" target="_blank" rel="noreferrer">Portfolio reference 01 <ExternalLink size={13} /></a><a href="https://yinnydinny-portfolio-61061ef0de.vercel.app/" target="_blank" rel="noreferrer">Portfolio reference 02 <ExternalLink size={13} /></a></div>
        </section>
      )}

      <footer className="site-footer"><a className="brand footer-brand" href="#top" onClick={(event) => { event.preventDefault(); setTab("home"); }}><span className="brand-mark">Y<span>.</span></span><span className="brand-copy"><strong>YINNYDINNY</strong><small>ROBLOX PORTFOLIO</small></span></a><span>Roblox portfolio · Community leadership experience</span><button className="footer-manage" onClick={() => { setManagerMessage(""); setShowManager(true); }}>Manage portfolio <ArrowUpRight size={13} /></button></footer>

      <AnimatePresence>
        {selected && <GameDetail game={selected} group={selectedGroup} history={history} chartPoints={chartPoints} analyticsPoints={analyticsPoints} historyLoading={historyLoading} historyRange={historyRange} setHistoryRange={setHistoryRange} onClose={() => setSelected(null)} />}
      </AnimatePresence>

      <AnimatePresence>
        {showManager && (
          <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) setShowManager(false); }}>
            <motion.div className="manager-modal" initial={{ opacity: 0, y: 18, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: .98 }} transition={{ duration: .2 }}>
              <div className="modal-heading"><div><span className="section-kicker">PORTFOLIO CONTROLS</span><h2>Add a Roblox URL</h2><p>Paste a public experience or community link. Community links import the public games they contain.</p></div><button className="icon-button" onClick={() => setShowManager(false)} aria-label="Close"><X size={17} /></button></div>
              <label className="form-label">Roblox game or community URL<input value={addUrl} onChange={(event) => setAddUrl(event.target.value)} placeholder="https://www.roblox.com/games/..." /></label>
              <label className="form-label">Portfolio admin token <small>Optional for temporary preview. Required to save permanently.</small><input type="password" value={adminToken} onChange={(event) => setAdminToken(event.target.value)} placeholder="Enter your PORTFOLIO_ADMIN_TOKEN" autoComplete="off" /></label>
              <div className="manager-status"><span className={persistenceEnabled ? "status-bullet good" : "status-bullet"} />{persistenceEnabled ? "Database storage is configured." : "Database storage is not configured. Imports can be previewed for this session."}</div>
              {managerMessage && <div className="manager-message">{managerMessage}</div>}
              <div className="modal-actions"><button className="outline-button" onClick={() => setShowManager(false)}>Close</button><button className="primary-button" onClick={() => void handleAddGame()} disabled={adding}>{adding ? <><RefreshCw className="spin" size={15} /> Checking…</> : <>Discover & add <ArrowUpRight size={15} /></>}</button></div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

function GameGrid({ games, loading, onSelect }: { games: Game[]; loading: boolean; onSelect: (game: Game) => void }) {
  if (loading) return <div className="loading-grid">{[1,2,3].map((item) => <div className="skeleton-card" key={item}><div /><span /><i /></div>)}</div>;
  if (!games.length) return <div className="empty-state"><Gamepad2 size={24} /><strong>No experiences found yet</strong><p>Check the studio game feeds or add a public Roblox game or community URL.</p></div>;
  return (
    <div className="games-grid">
      {games.map((game, index) => (
        <motion.button layoutId={`game-card-${game.universeId}`} className="game-card" key={game.universeId} onClick={() => onSelect(game)} whileHover={{ y: -5 }} whileTap={{ scale: .99 }} transition={{ type: "spring", stiffness: 280, damping: 24 }}>
          <div className="game-cover">
            {game.thumbnailUrl || game.iconUrl ? <Image src={(game.thumbnailUrl || game.iconUrl)!} alt={`${game.name} thumbnail`} fill sizes="(max-width: 760px) 90vw, 33vw" unoptimized /> : <div className="cover-fallback"><Gamepad2 size={30} /></div>}
            <span className="cover-index">{String(index + 1).padStart(2, "0")}</span>
            <span className="cover-open"><ArrowUpRight size={17} /></span>
            {game.previewOnly && <span className="preview-tag">PREVIEW ONLY</span>}
          </div>
          <div className="game-card-body">
            <div className="game-card-meta"><span>{game.sourceGroupName ?? "Independent experience"}</span><span className="roblox-mini"><RobloxMark size={12} /> ROBLOX</span></div>
            <h3>{game.name}</h3>
            <p>{game.description?.trim() ? game.description.trim().slice(0, 118) + (game.description.length > 118 ? "…" : "") : "No public description is available for this experience."}</p>
            <div className="game-card-stats"><span><Globe2 size={13} /> {numberLabel(game.visits)} visits</span><span><Users size={13} /> {numberLabel(game.playing)} playing</span></div>
          </div>
        </motion.button>
      ))}
    </div>
  );
}

function ExperienceGrid({ items }: { items: typeof discordExperiences }) {
  if (!items.length) return <div className="empty-state compact-empty">No communities match this role filter.</div>;
  return (
    <div className="experience-grid">
      {items.map((experience, index) => {
        const initials = experience.name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
        const roleClass = experience.role.toLowerCase().replace(/\s+/g, "-");
        return (
          <motion.article className="experience-card" key={experience.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .24, delay: Math.min(index * .035, .2) }}>
            <div className="experience-card-top">
              {experience.iconUrl ? <Image className="experience-custom-icon" src={experience.iconUrl} alt={`${experience.name} icon`} width={43} height={43} unoptimized /> : <div className="experience-monogram" aria-hidden="true">{initials}</div>}
              <span className={`role-badge role-${roleClass}`}>{experience.role === "Former" ? "Former · resigned" : experience.role}</span>
            </div>
            <h3>{experience.name}</h3>
            <div className="experience-member-count"><Users size={14} /><strong>{experience.members}</strong></div>
            {(experience.gameName || experience.averageCcu || experience.detail) && (
              <div className="experience-extra">
                {experience.gameName && <div><span>{experience.gameNote === "Upcoming game" ? "Upcoming experience" : "Game"}</span><strong>{experience.gameName}</strong></div>}
                {experience.averageCcu && <div><span>Average concurrent players</span><strong>{experience.averageCcu}</strong></div>}
                {experience.detail && <p>{experience.detail}</p>}
              </div>
            )}
            <div className="experience-links">
              <a href={experience.discordUrl} target="_blank" rel="noreferrer"><DiscordMark size={14} /> Discord server <ArrowUpRight size={12} /></a>
              {experience.robloxUrl && <a href={experience.robloxUrl} target="_blank" rel="noreferrer"><RobloxMark size={13} /> {experience.robloxUrlLabel ?? "Roblox"} <ArrowUpRight size={12} /></a>}
            </div>
          </motion.article>
        );
      })}
    </div>
  );
}

function GroupGrid({ groups }: { groups: StudioGroup[] }) {
  const ordered = groups.length ? groups : [];
  if (!ordered.length) return <div className="empty-state compact-empty">Studio links are being loaded.</div>;
  return (
    <div className="groups-grid">
      {ordered.map((group, index) => (
        <div className="group-card" key={group.id}>
          <div className="group-art"><Image src={groupArt[group.id] || "/assets/portfolio-artwork-06.png"} alt={`${group.name} portfolio mark`} width={58} height={58} unoptimized /></div>
          <div className="group-info"><strong>{group.name}</strong><small>{group.note}</small><div className="group-links"><a href={group.url} target="_blank" rel="noreferrer"><RobloxMark size={13} /> Roblox group <ArrowUpRight size={12} /></a>{group.discordUrl ? <a href={group.discordUrl} target="_blank" rel="noreferrer"><DiscordMark size={13} /> Discord <ArrowUpRight size={12} /></a> : <span className="muted-link" title="The old portfolio page could not be loaded to recover its invite."><DiscordMark size={13} /> Invite not recovered</span>}</div></div>
          <span className="group-number">0{index + 1}</span>
        </div>
      ))}
    </div>
  );
}

function GameDetail({
  game, group, history, chartPoints, analyticsPoints, historyLoading, historyRange, setHistoryRange, onClose
}: {
  game: Game;
  group: StudioGroup | null;
  history: HistoryResponse | null;
  chartPoints: Array<{ date: string; visits: number | null; players: number | null }>;
  analyticsPoints: {
    daily: Array<{ date: string; dau: number }>;
    weekly: Array<{ date: string; dau: number }>;
    monthly: Array<{ date: string; dau: number }>;
  };
  historyLoading: boolean;
  historyRange: string;
  setHistoryRange: (value: string) => void;
  onClose: () => void;
}) {
  const [activityPeriod, setActivityPeriod] = useState<"daily" | "weekly" | "monthly">("daily");
  const ratio = likeRatio(game);
  const currentAnalytics = analyticsPoints[activityPeriod];
  const visitsHistoryReady = chartPoints.filter((point) => point.visits != null).length > 1;
  return (
    <motion.div className="detail-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .22 }}>
      <motion.div layoutId={`game-card-${game.universeId}`} className="detail-shell" transition={{ type: "spring", stiffness: 250, damping: 28 }}>
        <div className="detail-topbar"><button className="back-button" onClick={onClose}><ArrowLeft size={16} /> Back to experiences</button><span className="detail-top-label"><span className="live-dot" /> EXPERIENCE PROFILE</span><button className="icon-button" onClick={onClose} aria-label="Close experience"><X size={17} /></button></div>
        <div className="detail-hero">
          <div className="detail-art">
            {game.thumbnailUrl || game.iconUrl ? <Image src={(game.thumbnailUrl || game.iconUrl)!} alt={`${game.name} cover`} fill sizes="90vw" unoptimized /> : <div className="cover-fallback"><Gamepad2 size={42} /></div>}
            <div className="detail-art-scrim" />
            <span className="detail-art-label"><RobloxMark size={13} /> ROBLOX EXPERIENCE</span>
          </div>
          <div className="detail-hero-copy">
            <span className="section-kicker">{game.sourceGroupName ?? "FEATURED EXPERIENCE"}</span>
            <h1>{game.name}</h1>
            <p>{game.description || "Roblox has not provided a public description for this experience."}</p>
            <div className="detail-hero-meta"><span><Users size={14} /> {game.creatorName ?? "Creator unavailable"}</span><span><Clock3 size={14} /> Updated {dateLabel(game.updatedOnRoblox)}</span></div>
            <div className="detail-actions"><a className="primary-button" href={game.robloxUrl} target="_blank" rel="noreferrer">Open on Roblox <ArrowUpRight size={15} /></a>{group && <a className="outline-button" href={group.url} target="_blank" rel="noreferrer">Studio group <ExternalLink size={14} /></a>}</div>
          </div>
        </div>
        <div className="detail-metrics">
          <MetricCard label="Total visits" value={numberLabel(game.visits)} detail="Public Roblox counter" icon={<Globe2 size={16} />} />
          <MetricCard label="Playing now" value={numberLabel(game.playing)} detail="Concurrent players" icon={<Users size={16} />} />
          <MetricCard label="Favorites" value={numberLabel(game.favorites)} detail="Public favorite count" icon={<Heart size={16} />} />
          <MetricCard label="Like ratio" value={ratio == null ? "Unavailable" : `${ratio}%`} detail={ratio == null ? "Vote data not returned" : `${numberLabel(game.upVotes)} upvotes`} icon={<Sparkles size={16} />} />
        </div>
        <div className="detail-lower-grid">
          <section className="panel history-panel">
            <div className="panel-heading"><div><span className="section-kicker">HISTORICAL PERFORMANCE</span><h3>Experience activity</h3><p>Saved snapshots are shown after database tracking is enabled.</p></div><select className="range-select" value={historyRange} onChange={(event) => setHistoryRange(event.target.value)}><option value="7d">7 days</option><option value="30d">30 days</option><option value="90d">90 days</option><option value="1y">1 year</option></select></div>
            {historyLoading ? <div className="chart-wait"><RefreshCw className="spin" size={18} /> Loading historical data…</div> : visitsHistoryReady ? <div className="chart-wrap"><ResponsiveContainer width="100%" height={245}><AreaChart data={chartPoints}><defs><linearGradient id="visitFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#5c9cff" stopOpacity={.24} /><stop offset="100%" stopColor="#5c9cff" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="#202a38" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="date" tick={{ fill: "#718096", fontSize: 11 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: "#718096", fontSize: 11 }} axisLine={false} tickLine={false} width={48} /><Tooltip contentStyle={{ background: "#101722", border: "1px solid #28364a", borderRadius: 10, color: "#e9f1fc" }} /><Area type="monotone" dataKey="visits" stroke="#6aa6ff" strokeWidth={2.5} fill="url(#visitFill)" connectNulls={false} /></AreaChart></ResponsiveContainer></div> : <EmptyChart message={game.previewOnly ? "This game was added as a session preview. Add a database to save snapshots over time." : "Configure a Postgres database and scheduled refresh to build a real history. No sample values are inserted."} />}
          </section>
          <section className="panel profile-info-panel"><div className="panel-heading"><div><span className="section-kicker">EXPERIENCE DETAILS</span><h3>Public information</h3></div></div><InfoLine label="Experience ID" value={game.universeId} /><InfoLine label="Start place ID" value={game.placeId} /><InfoLine label="Creator" value={game.creatorName ?? "Unavailable"} /><InfoLine label="Created" value={dateLabel(game.createdOnRoblox)} /><InfoLine label="Last updated" value={dateLabel(game.updatedOnRoblox)} /><InfoLine label="Last portfolio sync" value={timeLabel(game.lastFetchedAt)} /><InfoLine label="Source group" value={game.sourceGroupName ?? "Not linked"} /></section>
        </div>
        <div className="detail-lower-grid detail-lower-grid-secondary">
          <section className="panel history-panel"><div className="panel-heading"><div><span className="section-kicker">PLAYER ANALYTICS</span><h3>{activityPeriod[0].toUpperCase() + activityPeriod.slice(1)} active users</h3><p>Roblox Open Cloud Analytics data, when authorized.</p></div><div className="analytics-heading-actions"><div className="period-tabs">{(["daily", "weekly", "monthly"] as const).map((period) => <button key={period} className={activityPeriod === period ? "selected" : ""} onClick={() => setActivityPeriod(period)}>{period}</button>)}</div><span className="panel-tag">PERMISSIONED</span></div></div>{currentAnalytics.length > 0 ? <div className="chart-wrap"><ResponsiveContainer width="100%" height={205}><AreaChart data={currentAnalytics}><defs><linearGradient id="dauFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#63d8be" stopOpacity={.2} /><stop offset="100%" stopColor="#63d8be" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="#202a38" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="date" tick={{ fill: "#718096", fontSize: 11 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: "#718096", fontSize: 11 }} axisLine={false} tickLine={false} width={44} /><Tooltip contentStyle={{ background: "#101722", border: "1px solid #28364a", borderRadius: 10, color: "#e9f1fc" }} /><Area type="monotone" dataKey="dau" stroke="#63d8be" fill="url(#dauFill)" strokeWidth={2.5} /></AreaChart></ResponsiveContainer></div> : <EmptyChart message={`${activityPeriod[0].toUpperCase() + activityPeriod.slice(1)} active users are private analytics. Add a Roblox Open Cloud key with universe.analytics:read access for this experience.`} />}</section>
          <section className="panel source-panel"><span className="section-kicker">AUDIENCE INSIGHTS</span><h3>Player analytics</h3><p>Creator analytics appear only when Roblox authorizes the connected Open Cloud key for this experience.</p>
            <div className="retention-highlight"><span>Day 1 retention</span><strong>{(() => { const points = (history?.analytics ?? []).filter((point) => point.metric === "ForwardD1Retention"); const latest = points.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())[0]; return latest ? `${latest.value <= 1 ? (latest.value * 100).toFixed(1) : latest.value.toFixed(1)}%` : "Unavailable"; })()}</strong></div>
            <div className="audience-breakdown-grid">
              <BreakdownList title="New / returning" points={(history?.analytics ?? []).filter((point) => point.metric === "DailyActiveUsers" && (point.breakdown ?? "").includes("IsNewUser"))} />
              <BreakdownList title="Top countries" points={(history?.analytics ?? []).filter((point) => point.metric === "DailyActiveUsers" && (point.breakdown ?? "").includes("Country"))} />
              <BreakdownList title="Platforms" points={(history?.analytics ?? []).filter((point) => point.metric === "DailyActiveUsers" && (point.breakdown ?? "").includes("Platform"))} />
            </div>
            <div className="source-status"><span className={history?.configured ? "status-bullet good" : "status-bullet"} />{history?.configured ? "Historical database connected" : "Historical database not connected"}</div><a className="source-link" href="https://create.roblox.com/docs/cloud/guides/analytics" target="_blank" rel="noreferrer">Roblox Analytics documentation <ArrowUpRight size={13} /></a></section>
        </div>
      </motion.div>
    </motion.div>
  );
}

function BreakdownList({ title, points }: { title: string; points: Array<{ time: string; value: number; breakdown?: string }> }) {
  const latestTime = points.reduce((latest, point) => Math.max(latest, new Date(point.time).getTime()), 0);
  const latest = points.filter((point) => new Date(point.time).getTime() === latestTime);
  return <div className="breakdown-list"><strong>{title}</strong>{latest.length ? latest.slice(0, 4).map((point, index) => <div key={`${point.time}-${index}`}><span>{breakdownText(point.breakdown) || "Other"}</span><b>{numberLabel(point.value)}</b></div>) : <small>Unavailable</small>}</div>;
}

function InfoLine({ label, value }: { label: string; value: string }) {
  return <div className="info-line"><span>{label}</span><strong>{value}</strong></div>;
}
