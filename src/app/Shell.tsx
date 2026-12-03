import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Braces,
  BriefcaseBusiness,
  ChevronRight,
  Compass,
  Flag,
  GitBranch,
  House,
  Menu,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Route,
  Search,
  Settings2,
  Sparkles,
  UserRound,
} from "lucide-react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useStudent } from "./store";
import { Brand, Chip, Modal } from "./ui";
import { AgentContent } from "../features/Agent";
import "./workspace.css";

const sections = [
  [
    "My journey",
    [
      ["Overview", "", House],
      ["Discover", "discover", Compass],
      ["Roadmap", "roadmap", Route],
      ["Learn & Upskill", "learn", BookOpen],
      ["Build & Showcase", "build", Braces],
    ],
  ],
  [
    "My future",
    [
      ["Opportunities", "opportunities", Flag],
      ["Professional Identity", "identity", UserRound],
      ["Internships & Jobs", "jobs", BriefcaseBusiness],
    ],
  ],
  [
    "Explore possibilities",
    [
      ["Future Lab", "future", GitBranch],
      ["Career Digital Twin", "twin", Network],
    ],
  ],
] as const;
const menuExtras = [
  ["Career Replay", "replay"],
  ["Proof of Work", "proof"],
  ["Prepare for an opportunity", "prepare"],
  ["AI Career Agent", "agent"],
  ["Settings", "settings"],
] as const;
const searchable = [
  ...sections.flatMap(([, items]) =>
    [...items].map(([label, path]) => ({ label, path })),
  ),
  ...menuExtras.map(([label, path]) => ({ label, path })),
];
const workspacePath = (path: string) => "/workspace" + (path ? "/" + path : "");

export default function Shell() {
  const [state, dispatch] = useStudent();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState(false);
  const [agent, setAgent] = useState(false);
  const [query, setQuery] = useState("");
  const location = useLocation();
  const main = useRef<HTMLElement>(null);
  const label =
    searchable.find((item) => workspacePath(item.path) === location.pathname)
      ?.label ?? "Workspace";
  const name = state.profile.name.split(" ")[0] ?? state.profile.name;
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    main.current?.focus({ preventScroll: true });
  }, [location.pathname]);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setAgent(false);
        setSearch(true);
      }
      if (event.key === "Escape") setMobile(false);
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  const results = searchable.filter((item) =>
    item.label.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <div
      className={"workspace" + (collapsed ? " workspace-collapsed" : "")}
      data-theme={state.theme}
    >
      <a className="skip" href="#workspace-main">
        Skip to content
      </a>
      <aside className={"sidebar" + (mobile ? " sidebar-open" : "")}>
        <div className="sidebar-brand">
          <Brand workspace compact={collapsed} />
          <button
            className="icon-button collapse-button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen size={18} />
            ) : (
              <PanelLeftClose size={18} />
            )}
          </button>
        </div>
        <nav aria-label="Workspace navigation" className="workspace-nav">
          {sections.map(([section, items]) => (
            <div key={section}>
              {!collapsed && <p className="nav-section">{section}</p>}
              {items.map(([name, path, Icon]) => (
                <NavLink
                  end={path === ""}
                  key={name}
                  aria-label={name}
                  title={collapsed ? name : undefined}
                  to={workspacePath(path)}
                  onClick={() => setMobile(false)}
                >
                  <Icon size={19} aria-hidden="true" />
                  {!collapsed && <span>{name}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <Link
            className="settings-link"
            to="/workspace/settings"
            aria-label="Settings"
            onClick={() => setMobile(false)}
          >
            <Settings2 size={18} aria-hidden="true" />
            {!collapsed && "Settings"}
          </Link>
          <button
            className="button button-primary ask-button"
            onClick={() => {
              setMobile(false);
              setAgent(true);
            }}
            aria-label="Ask NEXT"
          >
            <Sparkles size={17} aria-hidden="true" />
            {!collapsed && "Ask NEXT"}
          </button>
        </div>
      </aside>
      <div className="workspace-body">
        <header className="topbar">
          <button
            className="icon-button mobile-toggle"
            aria-expanded={mobile}
            aria-label={
              mobile
                ? "Close workspace navigation"
                : "Open workspace navigation"
            }
            onClick={() => setMobile(!mobile)}
          >
            <Menu size={19} />
          </button>
          <div className="crumb">
            <Link to="/workspace">Workspace</Link>
            <ChevronRight size={16} aria-hidden="true" />
            <span>{label}</span>
          </div>
          <button
            className="button button-secondary button-small search-trigger"
            aria-keyshortcuts="Control+K Meta+K"
            onClick={() => {
              setQuery("");
              setSearch(true);
            }}
          >
            <Search size={17} aria-hidden="true" />
            <span>Search workspace</span>
            <kbd aria-hidden="true">Ctrl K</kbd>
          </button>
          {state.demo && (
            <span className="demo-tag">
              <Chip tone="peach">Fictional demo</Chip>
            </span>
          )}
          <details className="profile-menu">
            <summary aria-label={"Profile menu for " + name}>
              {name.slice(0, 1).toUpperCase()}
            </summary>
            <div>
              <strong>{state.profile.name}</strong>
              <Link to="/workspace/settings">Profile settings</Link>
              <button
                type="button"
                className="button button-secondary button-small"
                onClick={() =>
                  dispatch({
                    type: "theme",
                    theme: state.theme === "light" ? "dark" : "light",
                  })
                }
              >
                Use {state.theme === "light" ? "dark" : "light"} theme
              </button>
            </div>
          </details>
        </header>
        <main
          id="workspace-main"
          className="workspace-main"
          ref={main}
          tabIndex={-1}
        >
          <Outlet />
        </main>
      </div>
      <button
        className="button button-primary mobile-ask"
        aria-label="Ask NEXT"
        onClick={() => setAgent(true)}
      >
        <Sparkles size={17} aria-hidden="true" /> Ask NEXT
      </button>
      {search && (
        <Modal title="Search workspace" close={() => setSearch(false)}>
          <label className="field">
            Search modules
            <input
              autoFocus
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Try roadmap or projects"
            />
          </label>
          <ul className="search-results">
            {results.map((item) => (
              <li key={item.path}>
                <Link
                  to={workspacePath(item.path)}
                  onClick={() => setSearch(false)}
                >
                  {item.label}
                  <ChevronRight size={16} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          {!results.length && <p>No modules match that search.</p>}
        </Modal>
      )}
      {agent && (
        <Modal title="Ask NEXT" close={() => setAgent(false)} wide>
          <AgentContent compact openPage={() => setAgent(false)} />
        </Modal>
      )}
    </div>
  );
}
