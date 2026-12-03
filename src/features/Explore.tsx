import { useRef, useState, type PointerEvent } from "react";
import { ArrowUpRight, Clock, GitBranch, Minus, Plus } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useStudent } from "../app/store";
import { Chip, Empty, Modal, Notice, PageTitle } from "../app/ui";
import {
  careers,
  careerIds,
  skillIds,
  skills,
  type CareerId,
  type SkillId,
} from "../domain/catalog";
import { simulate, type FutureScenario } from "../domain/engine";
import { careerGraph, nodeKinds } from "../domain/graph";
import { skillId } from "../domain/model";
import "./explore.css";

export function Future() {
  const [state, dispatch] = useStudent();
  const [left, setLeft] = useState<CareerId>("ai");
  const [right, setRight] = useState<CareerId>("web");
  const [hours, setHours] = useState(state.profile.hours);
  const [requestedWeek, setWeek] = useState(4);
  const [commitment, setCommitment] = useState(0);
  const [requestedPriority, setPriority] = useState<SkillId | "">(
    state.profile.priority ?? "",
  );
  const [capabilities, setCapabilities] = useState<SkillId[]>([]);
  const [adopt, setAdopt] = useState<CareerId | null>(null);
  const [message, setMessage] = useState("");
  const reserved = Math.min(commitment, hours - 1);
  const studyHours = hours - reserved;
  const priorities = [
    ...new Set([...careers[left].skills, ...careers[right].skills]),
  ];
  const priority =
    requestedPriority && priorities.includes(requestedPriority)
      ? requestedPriority
      : "";
  const first = simulate(
    state,
    left,
    studyHours,
    capabilities,
    requestedWeek,
    priority || undefined,
  );
  const second = simulate(
    state,
    right,
    studyHours,
    capabilities,
    requestedWeek,
    priority || undefined,
  );
  const shared = first.milestones.filter((item) =>
    second.milestones.some((other) => other.id === item.id),
  );
  const horizon = Math.min(52, Math.max(first.weeks, second.weeks, 12));
  const week = Math.min(requestedWeek, horizon);
  const adoptedPriority =
    adopt && priority && careers[adopt].skills.includes(priority)
      ? priority
      : null;
  return (
    <div className="stack">
      <PageTitle
        label="Future Lab"
        title="What could your future look like?"
        description="Compare two directions and see what fits the time you have. Estimates use the remaining study hours and the skills already supported in your workspace."
      />
      <section className="simulation-controls stack">
        <div className="columns">
          <label className="field">
            First career
            <select
              value={left}
              onChange={(event) => {
                const selected = event.target.value as CareerId;
                if (selected === right) setRight(left);
                setLeft(selected);
              }}
            >
              {careerIds.map((id) => (
                <option key={id} value={id}>
                  {careers[id].name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Second career
            <select
              value={right}
              onChange={(event) => {
                const selected = event.target.value as CareerId;
                if (selected === left) setLeft(right);
                setRight(selected);
              }}
            >
              {careerIds.map((id) => (
                <option key={id} value={id}>
                  {careers[id].name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="columns">
          <label className="field">
            Weekly learning hours · {hours} hours
            <input
              aria-label="Weekly learning hours"
              type="range"
              min="1"
              max="40"
              value={hours}
              onChange={(event) => setHours(Number(event.target.value))}
            />
          </label>
          <label className="field">
            Explore the timeline · week {week}
            <input
              aria-label="Explore the timeline"
              type="range"
              min="1"
              max={Math.min(52, horizon)}
              value={Math.min(week, horizon, 52)}
              onChange={(event) => setWeek(Number(event.target.value))}
            />
          </label>
        </div>
        <details>
          <summary>Adjust project time and learning priorities</summary>
          <div className="columns simulation-options">
            <label className="field">
              Weekly project time
              <select
                value={commitment}
                onChange={(event) => setCommitment(Number(event.target.value))}
              >
                <option value={0}>No time reserved</option>
                <option value={2}>Reserve 2 hours</option>
                <option value={4}>Reserve 4 hours</option>
                <option value={6}>Reserve 6 hours</option>
              </select>
            </label>
            <label className="field">
              Learning priority
              <select
                value={priority}
                onChange={(event) =>
                  setPriority(event.target.value as SkillId | "")
                }
              >
                <option value="">Follow the suggested order</option>
                {priorities.map((id) => (
                  <option key={id} value={id}>
                    {skills[id].name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p>
            {studyHours} study hours and {reserved} project hours per week. A
            priority moves ahead once its prerequisites are scheduled.
          </p>
        </details>
        <details>
          <summary>Try adding skills to the simulation</summary>
          <div className="choice-set">
            {skillIds.map((id) => (
              <button
                key={id}
                aria-pressed={capabilities.includes(id)}
                onClick={() =>
                  setCapabilities(
                    capabilities.includes(id)
                      ? capabilities.filter((item) => item !== id)
                      : [...capabilities, id],
                  )
                }
              >
                {skills[id].name}
              </button>
            ))}
          </div>
          <p>These assumptions only affect the comparison.</p>
        </details>
      </section>
      <div className="columns simulation-lanes">
        <Scenario
          scenario={first}
          week={week}
          horizon={horizon}
          priority={priority}
          scrub={setWeek}
          tone="blue"
          choose={setAdopt}
        />
        <Scenario
          scenario={second}
          week={week}
          horizon={horizon}
          priority={priority}
          scrub={setWeek}
          tone="peach"
          choose={setAdopt}
        />
      </div>
      <section className="panel stack stack-sm">
        <h2>What both paths need</h2>
        <p>
          {shared.length
            ? shared.map(({ id }) => skills[id].name).join(", ")
            : "There are no shared milestones left in these scenarios."}
        </p>
        <p>
          {first.workload === second.workload
            ? "Both paths have the same remaining study time under these assumptions."
            : (first.workload > second.workload
                ? first.career.name
                : second.career.name) +
              " has " +
              Math.abs(first.workload - second.workload) +
              " more study hours remaining under these assumptions."}
        </p>
        <Chip>Learning estimates · weeks and hours</Chip>
      </section>
      {message && <Notice>{message}</Notice>}
      {adopt && (
        <Modal title="Adopt this plan?" close={() => setAdopt(null)}>
          <div className="stack">
            <p>
              Set {careers[adopt].name} as your direction with {studyHours}{" "}
              study hours per week. Skills you already developed stay in your
              profile.
            </p>
            {adoptedPriority && (
              <p>Your learning priority is {skills[adoptedPriority].name}.</p>
            )}
            {capabilities.length > 0 && (
              <p>
                The roadmap uses the skills supported in your workspace.
                Simulated skills are excluded.
              </p>
            )}
            <button
              className="button button-primary"
              onClick={() => {
                setMessage(
                  dispatch({
                    type: "career",
                    career: adopt,
                    hours: studyHours,
                    priority: adoptedPriority,
                  }).message,
                );
                setAdopt(null);
              }}
            >
              Confirm roadmap
            </button>
          </div>
        </Modal>
      )}
      <Link className="text-link" to="/workspace/roadmap">
        Open my roadmap <ArrowUpRight size={15} aria-hidden="true" />
      </Link>
    </div>
  );
}

function Scenario({
  scenario,
  week,
  horizon,
  tone,
  priority,
  scrub,
  choose,
}: {
  scenario: FutureScenario;
  week: number;
  horizon: number;
  tone: "blue" | "peach";
  priority: SkillId | "";
  scrub: (week: number) => void;
  choose: (id: CareerId) => void;
}) {
  return (
    <article className={"scenario-lane stack scenario-" + tone}>
      <div className="inline">
        <GitBranch size={19} aria-hidden="true" />
        <Chip tone={tone}>{scenario.career.field}</Chip>
      </div>
      <h2>{scenario.career.name}</h2>
      <div className="inline">
        <Chip>
          <Clock size={14} aria-hidden="true" />
          &nbsp; {scenario.workload} study hours
        </Chip>
        <Chip>{scenario.weeks} estimated weeks</Chip>
      </div>
      <div className="scenario-track" aria-hidden="true">
        <div
          aria-hidden="true"
          style={{
            transform: "scaleX(" + Math.min(scenario.weeks / horizon, 1) + ")",
          }}
        />
        <span
          aria-hidden="true"
          style={{ left: Math.min(week / horizon, 1) * 100 + "%" }}
        />
      </div>
      <div
        className="timeline-jumps"
        role="group"
        aria-label={scenario.career.name + " timeline stops"}
      >
        {[...new Set(scenario.milestones.map(({ week }) => week))]
          .filter((stop) => stop <= horizon)
          .map((stop) => (
            <button
              type="button"
              key={stop}
              aria-pressed={stop === week}
              onClick={() => scrub(stop)}
            >
              Week {stop}
            </button>
          ))}
      </div>
      <p>
        By week {week}, you could reach {scenario.reached} of{" "}
        {scenario.milestones.length} remaining milestones.
      </p>
      <ol className="record-list">
        {scenario.milestones.map((item) => (
          <li
            className={
              "summary-row" + (item.id === priority ? " priority-step" : "")
            }
            key={item.id}
          >
            <span>
              {skills[item.id].name}
              {item.id === priority && (
                <small className="priority-label">Learning priority</small>
              )}
            </span>
            <Chip tone={item.week <= week ? "sage" : "neutral"}>
              Week {item.week}
            </Chip>
          </li>
        ))}
      </ol>
      <p>
        <strong>Project to work toward</strong> {scenario.career.project}
      </p>
      <button
        className="button button-secondary"
        onClick={() => choose(scenario.career.id)}
      >
        Adopt {scenario.career.name}
      </button>
    </article>
  );
}

const nodeWidth = 157;
const nodeHeight = 44;
const colStep = 187;
const rowStep = 60;

export function Twin() {
  const [params] = useSearchParams();
  const parsed = skillId.safeParse(params.get("skill"));
  const routeSkill = parsed.data;
  return <TwinGraph key={routeSkill ?? ""} routeSkill={routeSkill} />;
}

function TwinGraph({ routeSkill }: { routeSkill?: SkillId }) {
  const [state] = useStudent();
  const [selected, setSelected] = useState(
    routeSkill ? "skill-" + routeSkill : "",
  );
  const [focused, setFocused] = useState(false);
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [zoom, setZoom] = useState(0.85);
  const viewport = useRef<HTMLDivElement>(null);
  const pan = useRef<{
    x: number;
    y: number;
    left: number;
    top: number;
  } | null>(null);
  const { nodes, links } = careerGraph(state, routeSkill);
  const filtered = nodes.filter(
    (node) =>
      (!filter || node.kind === filter) &&
      node.title.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const detail =
    filtered.find((node) => node.id === selected) ??
    filtered.find((node) => node.kind === "Skill") ??
    filtered[0];
  const related = links.flatMap(([from, to]) =>
    from === detail?.id ? [to] : to === detail?.id ? [from] : [],
  );
  const visible =
    focused && detail
      ? filtered.filter(
          (node) => node.id === detail.id || related.includes(node.id),
        )
      : filtered;
  const kinds = nodeKinds.filter((kind) =>
    visible.some((node) => node.kind === kind),
  );
  const placed = kinds.flatMap((kind, col) =>
    visible
      .filter((node) => node.kind === kind)
      .map((node, row) => ({
        ...node,
        x: col * colStep + 14,
        y: row * rowStep + 42,
      })),
  );
  const coordinates = new Map(placed.map((node) => [node.id, node]));
  const width = Math.max(330, kinds.length * colStep);
  const height = placed.reduce(
    (max, node) => Math.max(max, node.y + nodeHeight + 16),
    172,
  );
  function begin(event: PointerEvent<HTMLDivElement>) {
    const element = viewport.current;
    if (
      !element ||
      event.pointerType === "touch" ||
      (event.target as HTMLElement).closest("button") ||
      event.button !== 0
    )
      return;
    pan.current = {
      x: event.clientX,
      y: event.clientY,
      left: element.scrollLeft,
      top: element.scrollTop,
    };
    element.setPointerCapture(event.pointerId);
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const element = viewport.current;
    const initial = pan.current;
    if (element && initial) {
      element.scrollLeft = initial.left + initial.x - event.clientX;
      element.scrollTop = initial.top + initial.y - event.clientY;
    }
  }
  return (
    <div className="stack">
      <PageTitle
        label="Career Digital Twin"
        title="See how everything you've learned connects."
        description="Follow the links between your interests, learning, projects, evidence and saved opportunities."
      />
      <section className="panel stack twin-canvas">
        <div className="inline spread">
          <h2>Your skills, connected</h2>
          <div className="inline">
            <button
              className="icon-button"
              aria-label="Zoom out"
              onClick={() => setZoom(Math.max(0.65, zoom - 0.15))}
            >
              <Minus size={18} />
            </button>
            <Chip>{Math.round(zoom * 100)}% zoom</Chip>
            <button
              className="icon-button"
              aria-label="Zoom in"
              onClick={() => setZoom(Math.min(1.75, zoom + 0.15))}
            >
              <Plus size={18} />
            </button>
            <button
              className="button button-secondary button-small"
              onClick={() => {
                setZoom(0.85);
                viewport.current?.scrollTo(0, 0);
              }}
            >
              Reset view
            </button>
          </div>
        </div>
        <div className="columns">
          <label className="field">
            Filter node type
            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              <option value="">All types</option>
              {nodeKinds.map((kind) => (
                <option key={kind}>{kind}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Search map nodes
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>
        {visible.length ? (
          <>
            <p className="small">
              Drag or scroll to move around. Select a node to see its
              connections.
            </p>
            <div
              className="graph-viewport"
              role="region"
              aria-label="Scrollable career map"
              tabIndex={0}
              ref={viewport}
              onPointerDown={begin}
              onPointerMove={move}
              onPointerUp={() => {
                pan.current = null;
              }}
              onPointerCancel={() => {
                pan.current = null;
              }}
            >
              <div
                style={{
                  width: width * zoom,
                  height: height * zoom,
                  position: "relative",
                }}
              >
                <div
                  className="graph-stage"
                  style={{ width, height, transform: "scale(" + zoom + ")" }}
                >
                  <svg
                    viewBox={"0 0 " + width + " " + height}
                    width={width}
                    height={height}
                    className="graph-edges"
                    aria-hidden="true"
                  >
                    {links.map(([from, to]) => {
                      const a = coordinates.get(from);
                      const b = coordinates.get(to);
                      if (!a || !b) return null;
                      const x1 = a.x + nodeWidth;
                      const x2 = b.x;
                      const y1 = a.y + nodeHeight / 2;
                      const y2 = b.y + nodeHeight / 2;
                      const active = detail && [from, to].includes(detail.id);
                      const mid = (x1 + x2) / 2;
                      return (
                        <path
                          key={from + to}
                          d={
                            "M" +
                            x1 +
                            " " +
                            y1 +
                            " C" +
                            mid +
                            " " +
                            y1 +
                            " " +
                            mid +
                            " " +
                            y2 +
                            " " +
                            x2 +
                            " " +
                            y2
                          }
                          className={
                            active
                              ? "graph-edge graph-edge-active"
                              : "graph-edge"
                          }
                        />
                      );
                    })}
                  </svg>
                  {kinds.map((kind, index) => (
                    <span
                      key={kind}
                      className="graph-label"
                      style={{ left: index * colStep + 14 }}
                    >
                      {kind}
                    </span>
                  ))}
                  {placed.map((node) => (
                    <button
                      key={node.id}
                      title={node.kind + " · " + node.title}
                      className={
                        "graph-node node-" +
                        node.kind.toLowerCase() +
                        (related.includes(node.id) ? " graph-node-related" : "")
                      }
                      aria-pressed={detail?.id === node.id}
                      style={{
                        left: node.x,
                        top: node.y,
                        width: nodeWidth,
                        height: nodeHeight,
                      }}
                      onClick={() => setSelected(node.id)}
                    >
                      {node.title}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </>
        ) : (
          <Empty>
            <p>
              {nodes.length
                ? "No map nodes match these filters."
                : "Select a career, practice a skill or build a project to add something to the map."}
            </p>
          </Empty>
        )}
        <p className="small">
          The columns identify node types. Selected connections have a thicker
          line.
        </p>
      </section>
      {detail && (
        <section className="panel panel-blue stack" aria-live="polite">
          <Chip tone="blue">{detail.kind}</Chip>
          <div className="inline spread">
            <h2>{detail.title}</h2>
            <button
              className="button button-secondary"
              aria-pressed={focused}
              onClick={() => setFocused(!focused)}
            >
              Focus connections
            </button>
          </div>
          <p>{detail.description}</p>
          {related.length > 0 && (
            <p>
              <strong>Connected to</strong>{" "}
              {nodes
                .filter((node) => related.includes(node.id))
                .map((node) => node.title)
                .join(", ")}
            </p>
          )}
          {detail.href && (
            <Link className="text-link" to={"/workspace/" + detail.href}>
              Open related workspace{" "}
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          )}
        </section>
      )}
      <details className="panel">
        <summary>List view of map nodes</summary>
        <ul className="record-list">
          {visible.map((node) => (
            <li key={node.id}>
              <button
                className="button button-secondary button-small"
                aria-pressed={detail?.id === node.id}
                onClick={() => setSelected(node.id)}
              >
                {node.kind} · {node.title}
              </button>
              <p>{node.description}</p>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
export function Replay() {
  const [state] = useStudent();
  const [kind, setKind] = useState("");
  const [date, setDate] = useState("");
  const [selection, setSelection] = useState("");
  const kinds = [...new Set(state.events.map((event) => event.title))];
  const events = state.events.filter(
    (event) =>
      (!kind || event.title === kind) &&
      (!date || event.at.slice(0, 10) >= date),
  );
  const detail = events.find((event) => event.id === selection);
  return (
    <div className="stack">
      <PageTitle
        label="Career Replay"
        title="See how far you've come."
        description="Changes you make in this workspace appear here as you go, from the first lesson to the latest application."
      />
      {!state.events.length && (
        <Empty>
          <p>
            Your timeline will begin when you take an action in the workspace.
          </p>
        </Empty>
      )}
      {!!state.events.length && (
        <div className="panel columns">
          <label className="field">
            Event type
            <select
              value={kind}
              onChange={(event) => setKind(event.target.value)}
            >
              <option value="">All events</option>
              {kinds.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label className="field">
            On or after (UTC)
            <input
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </label>
        </div>
      )}
      {state.events.length > 0 && !events.length && (
        <Empty>No events match these filters.</Empty>
      )}
      {detail && (
        <section className="roadmap-inspector" aria-live="polite">
          <div>
            <Chip tone="blue">Selected event</Chip>
            <h3>{detail.title}</h3>
            <p>{detail.detail || "Recorded in your workspace."}</p>
          </div>
          <time dateTime={detail.at}>
            {new Date(detail.at).toLocaleString()}
          </time>
        </section>
      )}
      <ol className="milestone-list replay-timeline">
        {events.map((event) => (
          <li key={event.id}>
            <article className="panel stack stack-sm">
              <time className="eyebrow" dateTime={event.at}>
                {new Intl.DateTimeFormat(undefined, {
                  dateStyle: "medium",
                  timeStyle: "short",
                }).format(new Date(event.at))}
              </time>
              <h2>{event.title}</h2>
              <button
                className="button button-secondary button-small"
                aria-pressed={detail?.id === event.id}
                onClick={() => setSelection(event.id)}
              >
                Inspect event
              </button>
              {event.detail && <p>{event.detail}</p>}
            </article>
          </li>
        ))}
      </ol>
    </div>
  );
}
