import { useState, type FormEvent } from "react";
import { ArrowUpRight, Bookmark, Check, Search } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useStudent } from "../app/store";
import { Chip, Empty, External, Notice, PageTitle } from "../app/ui";
import {
  careers,
  opportunities,
  opportunityKinds,
  sampleDescription,
  skillIds,
  skills,
  type Opportunity,
  type SkillId,
} from "../domain/catalog";
import {
  alignment,
  analyzeDescription,
  getOpportunity,
} from "../domain/engine";
import { limit, stages, type Stage } from "../domain/model";
import { useSemantic } from "../services/semantic";
import { LiveContests, LiveJobs } from "./ServicePanels";
import "./opportunities.css";

const isRole = (item: Opportunity) =>
  item.kind === "Internship" || item.kind === "Job";

export function Opportunities() {
  const [state] = useStudent();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [savedOnly, setSavedOnly] = useState(false);
  const available = opportunities.filter(
    (item) =>
      !isRole(item) &&
      (!category || category === item.kind) &&
      (!savedOnly || state.saved.includes(item.id)) &&
      [item.title, item.description, item.kind]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <div className="stack">
      <PageTitle
        label="Opportunities"
        title="Find a place to put your skills to work."
        description="Explore student activities, save what interests you, and see how to prepare."
        action={
          <Link className="button button-primary" to="/workspace/prepare">
            Analyze an opportunity
          </Link>
        }
      />
      <LiveContests />
      <section className="panel stack">
        <div className="inline spread">
          <h2>Opportunity Radar</h2>
          <Chip tone="peach">Fictional demo listings</Chip>
        </div>
        <div className="columns">
          <label className="field">
            <span className="inline">
              <Search size={15} aria-hidden="true" /> Search opportunities
            </span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Try research or campus"
            />
          </label>
          <label className="field">
            Opportunity type
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option value="">All types</option>
              {opportunityKinds
                .filter((item) => item !== "Internship" && item !== "Job")
                .map((item) => (
                  <option key={item}>{item}</option>
                ))}
            </select>
          </label>
        </div>
        <label className="check">
          <input
            type="checkbox"
            checked={savedOnly}
            onChange={(event) => setSavedOnly(event.target.checked)}
          />{" "}
          Saved opportunities only
        </label>
        <div role="status">
          {available.length}{" "}
          {available.length === 1 ? "opportunity" : "opportunities"} found
        </div>
      </section>
      {available.length ? (
        available.map((item) => <OpportunityItem key={item.id} item={item} />)
      ) : (
        <Empty>
          <p>Try another search or clear your filters.</p>
        </Empty>
      )}
    </div>
  );
}

function SkillList({ ids }: { ids: SkillId[] }) {
  return (
    <>{ids.length ? ids.map((id) => skills[id].name).join(", ") : "None"}</>
  );
}
function OpportunityItem({ item }: { item: Opportunity }) {
  const [state, dispatch] = useStudent();
  const [message, setMessage] = useState("");
  const fit = alignment(state, item.required);
  const saved = state.saved.includes(item.id);
  return (
    <article className="panel stack">
      <div className="inline spread">
        <div className="inline">
          <Chip tone="blue">{item.kind}</Chip>
          <span className="muted small">{item.host} · Fictional</span>
        </div>
        <button
          className="button button-secondary button-small"
          aria-pressed={saved}
          onClick={() =>
            setMessage(
              dispatch({ type: "save", opportunity: item.id, saved: !saved })
                .message,
            )
          }
        >
          <Bookmark size={16} aria-hidden="true" />
          {saved ? "Saved" : "Save opportunity"}
        </button>
      </div>
      <h3>{item.title}</h3>
      <p>{item.description}</p>
      <p>
        {fit.have.length
          ? "Your current work supports " +
            fit.have.map((id) => skills[id].name).join(", ") +
            "."
          : "You can use this example to pick a skill to practice."}
      </p>
      <details>
        <summary>Requirements and preparation</summary>
        <p>{item.eligibility}</p>
        <p>
          <strong>Skills you have</strong> <SkillList ids={fit.have} />
        </p>
        <p>
          <strong>Skills in development</strong>{" "}
          <SkillList ids={fit.developing} />
        </p>
        <p>
          <strong>Skills to build</strong> <SkillList ids={fit.missing} />
        </p>
        <p>
          Pick one requirement, complete a relevant milestone, and collect
          something you can show or explain.
        </p>
        <Link className="text-link" to={"/workspace/prepare?role=" + item.id}>
          Open preparation checklist{" "}
          <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
      </details>
      {isRole(item) && (
        <div className="columns">
          <label className="field">
            Application stage for {item.title}
            <select
              value={state.stages[item.id] ?? ""}
              onChange={(event) =>
                setMessage(
                  dispatch({
                    type: "stage",
                    opportunity: item.id,
                    stage: event.target.value as Stage,
                  }).message,
                )
              }
            >
              <option value="" disabled>
                Choose a stage
              </option>
              {stages.map((stage) => (
                <option key={stage}>{stage}</option>
              ))}
            </select>
          </label>
          <details>
            <summary>Practice for an interview</summary>
            <ul>
              {(
                item.questions ?? [
                  "Walk through a project and one technical decision you made.",
                ]
              ).map((question) => (
                <li key={question}>{question}</li>
              ))}
            </ul>
            <p>
              Give a specific example and describe the result or what you
              learned.
            </p>
          </details>
        </div>
      )}
      {message && <Notice>{message}</Notice>}
    </article>
  );
}

export function Jobs() {
  const [state] = useStudent();
  const [tracked, setTracked] = useState(false);
  const roles = opportunities.filter(
    (item) =>
      isRole(item) &&
      (!tracked || state.stages[item.id] || state.saved.includes(item.id)),
  );
  return (
    <div className="stack">
      <PageTitle
        label="Internships & Jobs"
        title="Get ready for your first role."
        description="Compare role requirements, practice for interviews and keep track of your applications. Changing a stage only updates this workspace."
        action={
          <Link className="button button-primary" to="/workspace/prepare">
            Analyze a role description
          </Link>
        }
      />
      <LiveJobs />
      <div className="panel panel-blue stack">
        <div className="inline spread">
          <h2>Application tracker</h2>
          <Chip tone="peach">Fictional demo listings</Chip>
        </div>
        <div className="inline">
          {stages.map((stage) => (
            <Chip key={stage}>
              {stage} ·{" "}
              {
                Object.values(state.stages).filter((value) => value === stage)
                  .length
              }
            </Chip>
          ))}
        </div>
        <label className="check">
          <input
            type="checkbox"
            checked={tracked}
            onChange={(event) => setTracked(event.target.checked)}
          />{" "}
          Show saved and tracked roles only
        </label>
      </div>
      {roles.length ? (
        roles.map((item) => <OpportunityItem key={item.id} item={item} />)
      ) : (
        <Empty>
          <p>Save a role or assign an application stage to track it here.</p>
        </Empty>
      )}
      <div className="inline">
        <Link className="text-link" to="/workspace/identity">
          Tailor your professional profile{" "}
          <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
        <External href="https://ncs.gov.in/">
          Browse India's National Career Service
        </External>
        <External href="https://internship.aicte-india.org/">
          Browse the AICTE National Internship Portal
        </External>
      </div>
    </div>
  );
}

export function Prepare() {
  const [params] = useSearchParams();
  const opportunity = getOpportunity(params.get("role") ?? "");
  const example = opportunity
    ? opportunity.title +
      ". Required: " +
      opportunity.required.map((id) => skills[id].aliases[0]).join(", ") +
      ". Eligibility: " +
      opportunity.eligibility
    : sampleDescription;
  const location = useLocation();
  const incoming = location.state as {
    jobDescription?: unknown;
    roleTitle?: unknown;
  } | null;
  const imported =
    typeof incoming?.jobDescription === "string"
      ? incoming.jobDescription.slice(0, limit.opportunity)
      : "";
  const target =
    (opportunity?.title ??
      (typeof incoming?.roleTitle === "string"
        ? incoming.roleTitle.trim().slice(0, limit.title)
        : "")) ||
    "Opportunity preparation";
  return (
    <Preparation
      key={location.key}
      example={example}
      initial={imported || (opportunity ? example : "")}
      imported={Boolean(imported)}
      target={target}
    />
  );
}

function Preparation({
  example,
  initial,
  imported,
  target,
}: {
  example: string;
  initial: string;
  imported: boolean;
  target: string;
}) {
  const [state, dispatch] = useStudent();
  const [text, setText] = useState(initial);
  const [result, setResult] = useState<ReturnType<
    typeof analyzeDescription
  > | null>(null);
  const [suggested, setSuggested] = useState<SkillId[]>([]);
  const [gap, setGap] = useState<SkillId | null>(null);
  const [showSemantic, setShowSemantic] = useState(false);
  const [message, setMessage] = useState("");
  const semantic = useSemantic();
  const fit = result ? alignment(state, result.required) : null;
  const pending = fit ? [...fit.developing, ...fit.missing] : [];
  const gapDetails = gap ? skills[gap] : null;
  function updateDescription(value: string) {
    if (text === value) return;
    if (semantic.loading) semantic.cancel();
    setText(value);
    setResult(null);
    setSuggested([]);
    setGap(null);
    setShowSemantic(false);
    setMessage("");
  }
  function analyze(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!text.trim()) {
      setMessage("Paste a description or use the sample listing.");
      return;
    }
    if (semantic.loading) semantic.cancel();
    const analysis = analyzeDescription(text);
    setResult(analysis);
    setSuggested([]);
    setGap(null);
    setShowSemantic(false);
    const count = analysis.required.length;
    setMessage(
      count
        ? `Analysis complete. ${count} required ${count === 1 ? "skill" : "skills"} identified.`
        : "Analysis complete. Review the description for any requirements outside the skill catalog.",
    );
  }
  async function findSimilar() {
    setShowSemantic(true);
    const matches = await semantic.rank(
      text.slice(0, 1400),
      skillIds.map((id) => ({
        id,
        text: skills[id].name + ". " + skills[id].description,
      })),
    );
    if (matches) {
      const known = new Set([
        ...(result?.required ?? []),
        ...(result?.preferred ?? []),
      ]);
      setSuggested(
        matches
          .filter(
            (item) =>
              item.score >= 0.3 &&
              skillIds.includes(item.id as SkillId) &&
              !known.has(item.id as SkillId),
          )
          .slice(0, 4)
          .map((item) => item.id as SkillId),
      );
    }
  }
  return (
    <div className="stack">
      <PageTitle
        label="Opportunity preparation"
        title="Found an opportunity? Let's get you ready."
        description="Paste a description to see which skills you can already show and what to work on next."
      />
      {imported && (
        <p className="small">
          Description imported from Jobicy. Review the terms and location on the
          original listing.
        </p>
      )}
      <form className="panel stack" onSubmit={analyze}>
        <label className="field">
          Opportunity description
          <textarea
            required
            rows={6}
            maxLength={limit.opportunity}
            value={text}
            onChange={(event) => updateDescription(event.target.value)}
            placeholder="Paste a job, internship, hackathon, or research description."
          />
        </label>
        <div className="inline">
          <button type="submit" className="button button-primary">
            Analyze description
          </button>
          <button
            type="button"
            className="button button-secondary"
            onClick={() => updateDescription(example)}
          >
            Use sample description
          </button>
        </div>
      </form>
      {result && fit && (
        <section
          className="preparation-results stack"
          aria-label="Analysis results"
        >
          <div className="inline spread">
            <h2>What the description asks for</h2>
            <Chip>Requirement extraction</Chip>
          </div>
          <div className="logo-grid requirement-columns">
            <div className="skill-group">
              <h3>Skills you have</h3>
              <p>
                <SkillList ids={fit.have} />
              </p>
            </div>
            <div className="skill-group">
              <h3>Skills you're developing</h3>
              {fit.developing.length === 0 && (
                <p>
                  <SkillList ids={fit.developing} />
                </p>
              )}
              <GapChoices ids={fit.developing} selected={gap} select={setGap} />
            </div>
            <div className="skill-group">
              <h3>Skills you need</h3>
              {fit.missing.length === 0 && (
                <p>
                  <SkillList ids={fit.missing} />
                </p>
              )}
              <GapChoices ids={fit.missing} selected={gap} select={setGap} />
            </div>
          </div>
          {gap && gapDetails && (
            <div className="gap-inspector stack stack-sm" key={gap}>
              <h3>{gapDetails.name}</h3>
              <p>{gapDetails.description}</p>
              <p>
                {gapDetails.hours} study hours
                {gapDetails.needs.length > 0 &&
                  " · Prerequisites: " +
                    gapDetails.needs.map((id) => skills[id].name).join(", ")}
              </p>
              <div className="inline">
                <External href={gapDetails.source}>
                  Open learning resource
                </External>
                <Link className="text-link" to={"/workspace/twin?skill=" + gap}>
                  See how this skill connects
                </Link>
              </div>
            </div>
          )}
          {!result.required.length && (
            <Notice>
              No required skills from the NEXTWARD catalog were recognized.
              Check the listing before deciding what to learn.
            </Notice>
          )}
          <div>
            <h3>Preferred skills</h3>
            <p>
              <SkillList ids={result.preferred} />
            </p>
          </div>
          <div>
            <h3>Requirements to clarify</h3>
            {result.clarification.length ? (
              <ul className="record-list">
                {result.clarification.map((line, index) => (
                  <li key={index}>{line}</li>
                ))}
              </ul>
            ) : (
              <p>
                Confirm eligibility, location and deadlines with the provider.
              </p>
            )}
          </div>
          <div>
            <h3>Relevant artifacts</h3>
            <ul className="record-list">
              {state.evidence
                .filter((item) => result.required.includes(item.skill))
                .map((item) => (
                  <li key={item.id}>
                    <External href={item.url}>{item.label}</External>
                  </li>
                ))}
            </ul>
            {!state.evidence.some((item) =>
              result.required.includes(item.skill),
            ) && (
              <p>
                No linked project evidence for the extracted requirements yet.
              </p>
            )}
          </div>
          {pending.length > 0 && (
            <div className="stack stack-sm">
              <h3>Preparation plan</h3>
              <ul className="record-list">
                {pending.map((id) => (
                  <li key={id} className="summary-row">
                    <span>
                      <Check size={15} aria-hidden="true" /> {skills[id].name}
                    </span>
                    <span>{skills[id].hours} hours</span>
                  </li>
                ))}
              </ul>
              <p>
                Put the skills into practice with a small project, such as{" "}
                {careers[state.profile.career ?? "ai"].project}.
              </p>
              <button
                className="button button-primary"
                onClick={() =>
                  setMessage(
                    dispatch({
                      type: "target",
                      source: target,
                      skills: pending,
                    }).message,
                  )
                }
              >
                Add plan to my roadmap
              </button>
              <Link className="text-link" to="/workspace/roadmap">
                See my roadmap
              </Link>
            </div>
          )}
          <div className="inline">
            <button
              className="button button-secondary"
              disabled={semantic.loading}
              onClick={() => void findSimilar()}
            >
              Look for related skills with local AI
            </button>
            {semantic.loading && (
              <button
                className="button button-secondary"
                onClick={semantic.cancel}
              >
                Cancel matching
              </button>
            )}
          </div>
          {showSemantic && semantic.message && (
            <Notice>{semantic.message}</Notice>
          )}
          {suggested.length > 0 && (
            <p>
              Possible related skills to review · <SkillList ids={suggested} />.
              These are tentative associations.
            </p>
          )}
        </section>
      )}
      {message && <Notice>{message}</Notice>}
    </div>
  );
}

function GapChoices({
  ids,
  selected,
  select,
}: {
  ids: SkillId[];
  selected: SkillId | null;
  select: (id: SkillId) => void;
}) {
  if (!ids.length) return null;
  return (
    <ul className="gap-choices">
      {ids.map((id) => (
        <li key={id}>
          <button
            type="button"
            aria-pressed={id === selected}
            onClick={() => select(id)}
          >
            {skills[id].name}
          </button>
        </li>
      ))}
    </ul>
  );
}
