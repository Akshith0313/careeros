import { useRef, useState, type FormEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Braces,
  Download,
  FileText,
  GripVertical,
  Plus,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useStudent } from "../app/store";
import { Chip, Empty, External, Modal, Notice, PageTitle } from "../app/ui";
import {
  careers,
  opportunities,
  skillIds,
  skills,
  type SkillId,
} from "../domain/catalog";
import { ready, skillStatus } from "../domain/engine";
import {
  educationOptions,
  limit,
  safeUrl,
  type StudentProfile,
  type StudentProject,
} from "../domain/model";
import { RepositoryLookup } from "./ServicePanels";
import "./studio.css";

const evidenceTypes = [
  "Repository",
  "Demo",
  "Documentation",
  "Certificate",
] as const;

export function Build() {
  const [state, dispatch] = useStudent();
  const [params, setParams] = useSearchParams();
  const [createOpen, setCreateOpen] = useState(false);
  const form = createOpen || params.get("create") === "1";
  const [message, setMessage] = useState("");
  const career = careers[state.profile.career ?? "ai"];
  const [selected, setSelected] = useState<SkillId[]>([]);
  const [brief, setBrief] = useState(false);
  const projectSkills = career.skills.slice(0, 2);
  const active = state.projects.find(
    (project) => project.id === params.get("project"),
  );
  function closeForm() {
    setCreateOpen(false);
    if (params.has("create")) {
      const next = new URLSearchParams(params);
      next.delete("create");
      setParams(next, { replace: true });
    }
  }
  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const result = dispatch({
      type: "project",
      input: {
        title: String(values.get("title") ?? ""),
        description: String(values.get("description") ?? ""),
        skills: selected,
      },
    });
    setMessage(result.message);
    if (result.ok) {
      setCreateOpen(false);
      const created = result.state.projects.at(-1);
      if (created)
        setParams(
          { project: created.id },
          { replace: form && params.has("create") },
        );
    }
  }
  return (
    <div className="stack">
      <PageTitle
        label="Build & Showcase"
        title="Make something you can show."
        description="Build a real project, track the work, and collect artifacts that support your skills."
        action={
          <button
            className="button button-primary"
            onClick={() => {
              setBrief(false);
              setSelected([]);
              setMessage("");
              setCreateOpen(true);
            }}
          >
            <Plus size={17} aria-hidden="true" /> New project
          </button>
        }
      />
      {message && !form && <Notice>{message}</Notice>}
      <section className="project-brief stack">
        <div className="inline">
          <Braces size={18} aria-hidden="true" />
          <Chip tone="peach">Suggested project · Beginner</Chip>
        </div>
        <h2>{career.project}</h2>
        <p>
          Choose a problem a student could encounter. Build a small solution,
          test it with realistic examples, and write a short explanation of your
          decisions.
        </p>
        <p>
          <strong>Skills to practice</strong>{" "}
          {projectSkills.map((id) => skills[id].name).join(" · ")}.{" "}
          {projectSkills.filter((id) => ready(state, id)).length} of{" "}
          {projectSkills.length} already supported in your profile.
        </p>
        <details>
          <summary>Read the project brief</summary>
          <p>
            <strong>Goal.</strong> Create a usable prototype that solves one
            specific problem. <strong>Tools.</strong> Start with{" "}
            {projectSkills.map((id) => skills[id].name).join(" and ")} or
            another technology you can explain. <strong>Done when.</strong>{" "}
            Write up what you tested, who it helps and what you would change
            next.
          </p>
        </details>
        <button
          className="button button-secondary"
          onClick={() => {
            setBrief(true);
            setSelected(projectSkills);
            setMessage("");
            setCreateOpen(true);
          }}
        >
          Use this project brief
        </button>
      </section>
      <h2 className="section-title">Your projects</h2>
      {state.projects.length > 0 && (
        <nav className="project-rail" aria-label="Project boards">
          <Link
            to="/workspace/build"
            aria-current={active ? undefined : "page"}
          >
            All projects
          </Link>
          {state.projects.map((project) => (
            <Link
              key={project.id}
              to={"?project=" + project.id}
              aria-current={active?.id === project.id ? "page" : undefined}
            >
              {project.title}
            </Link>
          ))}
        </nav>
      )}
      {state.projects.length ? (
        (active ? [active] : state.projects).map((project) => (
          <Project key={project.id} project={project} />
        ))
      ) : (
        <Empty>
          <p>Your first project will appear here.</p>
        </Empty>
      )}
      <Link className="text-link" to="/workspace/proof">
        Open Proof of Work <ArrowUpRight size={15} aria-hidden="true" />
      </Link>
      {form && (
        <Modal title="Create a project" close={closeForm}>
          <form className="stack" onSubmit={create}>
            <label className="field">
              Project title
              <input
                name="title"
                required
                maxLength={limit.title}
                defaultValue={brief ? career.project : ""}
              />
            </label>
            <label className="field">
              What will you make?
              <textarea
                name="description"
                required
                maxLength={limit.description}
                rows={3}
                defaultValue={
                  brief
                    ? "Build a small prototype, test it with realistic examples and document what you learned."
                    : ""
                }
              />
            </label>
            <fieldset>
              <legend>Skills this project could demonstrate</legend>
              <div className="choice-set">
                {skillIds.map((id) => (
                  <button
                    type="button"
                    key={id}
                    aria-pressed={selected.includes(id)}
                    onClick={() =>
                      setSelected(
                        selected.includes(id)
                          ? selected.filter((item) => item !== id)
                          : [...selected, id],
                      )
                    }
                  >
                    {skills[id].name}
                  </button>
                ))}
              </div>
            </fieldset>
            {message && <Notice>{message}</Notice>}
            <button className="button button-primary">Create project</button>
          </form>
        </Modal>
      )}
    </div>
  );
}

function Project({ project }: { project: StudentProject }) {
  const [state, dispatch] = useStudent();
  const [evidenceForm, setShowEvidence] = useState(false);
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const drag = useRef<number | null>(null);
  const stepList = useRef<HTMLOListElement>(null);
  const [proposal, setProposal] = useState<{
    url: string;
    label: string;
  } | null>(null);
  const done = project.steps.filter((step) => step.done).length;
  const links = state.evidence.filter((item) => item.project === project.id);
  function addStep(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const result = dispatch({
      type: "add-step",
      project: project.id,
      label: String(new FormData(form).get("step") ?? ""),
    });
    setMessage(result.message);
    if (result.ok) form.reset();
  }
  function renameStep(event: FormEvent<HTMLFormElement>, index: number) {
    event.preventDefault();
    const label = String(new FormData(event.currentTarget).get("label") ?? "");
    const result = dispatch({
      type: "rename-step",
      project: project.id,
      index,
      label,
    });
    setMessage(result.message);
    if (result.ok) setEditing(null);
  }
  function moveStep(index: number, destination: number, restoreFocus = false) {
    const result = dispatch({
      type: "move-step",
      project: project.id,
      index,
      destination,
    });
    if (!result.ok) {
      setMessage(result.message);
      return;
    }
    setEditing(null);
    setMessage(
      index === destination
        ? result.message
        : "Milestone moved to position " + (destination + 1) + ".",
    );
    if (restoreFocus) {
      const row = stepList.current?.children[destination];
      row?.querySelector<HTMLElement>("input[type=checkbox]")?.focus();
    }
  }
  function addEvidence(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const url = safeUrl(String(fields.get("url") ?? ""));
    if (!url) {
      setMessage("Enter a public HTTPS link without credentials.");
      return;
    }
    const result = dispatch({
      type: "evidence",
      input: {
        project: project.id,
        url,
        skill: fields.get("skill") as SkillId,
        label: String(fields.get("label")),
        type: fields.get("type") as (typeof evidenceTypes)[number],
      },
    });
    setMessage(result.message);
    if (result.ok) {
      setShowEvidence(false);
      setProposal(null);
    }
  }
  return (
    <article className="panel project-board stack">
      <div className="inline spread">
        <h3>{project.title}</h3>
        <Chip tone={done === project.steps.length ? "sage" : "blue"}>
          {done === project.steps.length
            ? "Complete"
            : done + " of " + project.steps.length + " steps"}
        </Chip>
      </div>
      <p>{project.description}</p>
      <progress
        aria-label={project.title + " progress"}
        value={done}
        max={project.steps.length}
      />
      <div className="inline">
        {project.skills.map((id) => (
          <Chip key={id}>{skills[id].name}</Chip>
        ))}
      </div>
      <div className="stack stack-sm">
        <h4>Project milestones</h4>
        <ol className="project-steps" ref={stepList}>
          {project.steps.map((step, index) => (
            <li
              className="project-step"
              key={index}
              onDragOver={(event) => {
                if (drag.current !== null) event.preventDefault();
              }}
              onDrop={(event) => {
                if (drag.current === null) return;
                event.preventDefault();
                moveStep(drag.current, index);
                drag.current = null;
              }}
            >
              <span
                className="step-grip"
                aria-hidden="true"
                draggable
                onDragStart={(event) => {
                  drag.current = index;
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", step.label);
                }}
                onDragEnd={() => {
                  drag.current = null;
                }}
              >
                <GripVertical size={16} />
              </span>
              <label className="check">
                <input
                  type="checkbox"
                  checked={step.done}
                  onChange={(event) =>
                    setMessage(
                      dispatch({
                        type: "step",
                        project: project.id,
                        index,
                        done: event.target.checked,
                      }).message,
                    )
                  }
                />
                {step.label}
              </label>
              <div className="step-actions">
                <button
                  type="button"
                  className="icon-button"
                  aria-label={"Move " + step.label + " up"}
                  disabled={index === 0}
                  onClick={() => moveStep(index, index - 1, true)}
                >
                  <ArrowUp size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={"Move " + step.label + " down"}
                  disabled={index === project.steps.length - 1}
                  onClick={() => moveStep(index, index + 1, true)}
                >
                  <ArrowDown size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="button button-small button-secondary"
                  aria-label={"Edit " + step.label}
                  aria-expanded={editing === index}
                  onClick={() => setEditing(editing === index ? null : index)}
                >
                  Edit
                </button>
              </div>
              {editing === index && (
                <form
                  className="inline step-edit"
                  onSubmit={(event) => renameStep(event, index)}
                >
                  <label className="field">
                    Milestone name
                    <input
                      name="label"
                      required
                      maxLength={150}
                      defaultValue={step.label}
                    />
                  </label>
                  <button className="button button-small button-primary">
                    Save milestone
                  </button>
                </form>
              )}
            </li>
          ))}
        </ol>
      </div>
      <details>
        <summary>Add a project milestone</summary>
        <form className="inline" onSubmit={addStep}>
          <label className="field">
            Milestone description
            <input name="step" required maxLength={150} />
          </label>
          <button className="button button-secondary button-small">
            Add milestone
          </button>
        </form>
      </details>
      {links.length > 0 && (
        <ul className="record-list">
          {links.map((item) => (
            <li className="summary-row" key={item.id}>
              <div>
                <External href={item.url}>{item.label}</External>
                <p className="small">
                  {item.type} · {new URL(item.url).hostname}
                </p>
              </div>
              <Chip tone="sage">{skills[item.skill].name}</Chip>
            </li>
          ))}
        </ul>
      )}
      <button
        className="button button-secondary"
        onClick={() => {
          setMessage("");
          setShowEvidence(!evidenceForm);
        }}
      >
        {evidenceForm ? "Close evidence form" : "Attach evidence"}
      </button>
      {evidenceForm && (
        <section className="stack">
          <form
            className="stack"
            onSubmit={addEvidence}
            key={proposal?.url ?? "manual"}
          >
            <div className="columns">
              <label className="field">
                Evidence label
                <input
                  required
                  name="label"
                  maxLength={limit.title}
                  defaultValue={proposal?.label}
                />
              </label>
              <label className="field">
                Artifact URL
                <input
                  required
                  type="url"
                  name="url"
                  maxLength={limit.url}
                  placeholder="https://…"
                  defaultValue={proposal?.url}
                />
              </label>
            </div>
            <div className="columns">
              <label className="field">
                Related skill
                <select name="skill">
                  {project.skills.map((id) => (
                    <option key={id} value={id}>
                      {skills[id].name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                Artifact type
                <select
                  name="type"
                  defaultValue={proposal ? "Repository" : "Documentation"}
                >
                  {evidenceTypes.map((type) => (
                    <option key={type}>{type}</option>
                  ))}
                </select>
              </label>
            </div>
            <button className="button button-primary">Save evidence</button>
          </form>
          <RepositoryLookup onUse={(result) => setProposal(result)} />
        </section>
      )}
      <details className="project-preview">
        <summary>Preview this portfolio entry</summary>
        <div className="stack stack-sm">
          <h4>{project.title}</h4>
          <p>{project.description}</p>
          <p>{project.skills.map((id) => skills[id].name).join(" · ")}</p>
          {links.map((item) => (
            <External key={item.id} href={item.url}>
              {item.label}
            </External>
          ))}
          <Link className="text-link" to="/workspace/identity">
            Open portfolio preview
          </Link>
        </div>
      </details>
      {message && <Notice>{message}</Notice>}
    </article>
  );
}

export function Proof() {
  const [state, dispatch] = useStudent();
  const [message, setMessage] = useState("");
  const entries = skillIds.filter(
    (id) => skillStatus(state, id) !== "To develop",
  );
  return (
    <div className="stack">
      <PageTitle
        label="Proof of Work"
        title="See what supports each skill."
        description="Your learning, assessments and project artifacts each tell a different part of your story."
        action={
          <Link className="button button-primary" to="/workspace/build">
            Attach project evidence
          </Link>
        }
      />
      {message && <Notice>{message}</Notice>}
      {!entries.length && (
        <Empty>
          <p>
            Complete a lesson or add a project artifact to begin your evidence
            ledger.
          </p>
        </Empty>
      )}
      {entries.map((id) => (
        <section className="panel stack stack-sm" key={id}>
          <div className="inline spread">
            <h2>{skills[id].name}</h2>
            <Chip tone="sage">{skillStatus(state, id)}</Chip>
          </div>
          {state.profile.skills.includes(id) && (
            <p>You listed this skill in your profile.</p>
          )}
          {state.progress[id] && <p>Learning record · {state.progress[id]}</p>}
          {state.evidence
            .filter((item) => item.skill === id)
            .map((item) => (
              <div className="summary-row" key={item.id}>
                <div>
                  <External href={item.url}>{item.label}</External>
                  <p>{item.type} · Student-provided artifact</p>
                </div>
                <button
                  className="button button-secondary button-small"
                  aria-label={"Remove evidence " + item.label}
                  onClick={() =>
                    setMessage(
                      dispatch({ type: "remove-evidence", id: item.id })
                        .message,
                    )
                  }
                >
                  Remove
                </button>
              </div>
            ))}
        </section>
      ))}
    </div>
  );
}

export function Identity() {
  const [state, dispatch] = useStudent();
  const [bio, setBio] = useState(state.profile.bio);
  const [education, setEducation] = useState(state.profile.education);
  const [showSkills, setShowSkills] = useState(true);
  const [showProjects, setShowProjects] = useState(true);
  const [showAchievements, setShowAchievements] = useState(false);
  const [kind, setKind] = useState("Résumé");
  const [message, setMessage] = useState("");
  const [role, setRole] = useState("ai-intern");
  const skillsToShow = skillIds.filter((id) => ready(state, id));
  const completed = state.projects.filter(
    (item) =>
      item.steps.every((step) => step.done) ||
      state.evidence.some((entry) => entry.project === item.id),
  );
  const highlights =
    opportunities
      .find((item) => item.id === role)
      ?.required.filter((id) => ready(state, id)) ?? [];
  const achievements = state.events
    .filter((event) =>
      [
        "Assessment completed",
        "Project completed",
        "Evidence attached",
      ].includes(event.title),
    )
    .slice(0, 4);
  return (
    <div className="stack">
      <PageTitle
        label="Professional Identity"
        title="Tell the story of your work."
        description="Create a private résumé and portfolio preview using the skills and projects in your workspace."
        action={
          <button
            className="button button-primary"
            onClick={() => window.print()}
          >
            <Download size={17} aria-hidden="true" /> Print or save PDF
          </button>
        }
      />
      <div className="columns identity-editor">
        <div className="stack">
          <form
            className="panel stack"
            onSubmit={(event) => {
              event.preventDefault();
              setMessage(
                dispatch({
                  type: "profile",
                  profile: { ...state.profile, bio, education },
                }).message,
              );
            }}
          >
            <h2>Professional bio</h2>
            <label className="field">
              Introduce yourself
              <textarea
                rows={4}
                maxLength={limit.bio}
                value={bio}
                onChange={(event) => setBio(event.target.value)}
              />
            </label>
            <label className="field">
              Education
              <select
                value={education}
                onChange={(event) =>
                  setEducation(
                    event.target.value as StudentProfile["education"],
                  )
                }
              >
                {educationOptions.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
            <button className="button button-secondary">Save bio</button>
            {message && <Notice>{message}</Notice>}
          </form>
          <section className="panel stack">
            <h2>Choose what to include</h2>
            <label className="check">
              <input
                type="checkbox"
                checked={showSkills}
                onChange={(event) => setShowSkills(event.target.checked)}
              />{" "}
              Skills
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={showProjects}
                onChange={(event) => setShowProjects(event.target.checked)}
              />{" "}
              Projects and evidence
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={showAchievements}
                onChange={(event) => setShowAchievements(event.target.checked)}
              />{" "}
              Recent achievements
            </label>
            <Link className="text-link" to="/workspace/settings">
              Manage profile and self-reported skills{" "}
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </section>
          <section className="panel panel-sage stack">
            <h2>What to emphasize for a role</h2>
            <label className="field">
              Example role
              <select
                value={role}
                onChange={(event) => setRole(event.target.value)}
              >
                {opportunities
                  .filter(
                    (item) => item.kind === "Internship" || item.kind === "Job",
                  )
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                    </option>
                  ))}
              </select>
            </label>
            <p>
              {highlights.length
                ? "Consider pointing to your existing work in " +
                  highlights.map((id) => skills[id].name).join(", ") +
                  "."
                : "Complete a relevant learning milestone or document related project work first."}
            </p>
          </section>
        </div>
        <section className="panel stack">
          <div className="tabs" role="group" aria-label="Preview formats">
            {["Résumé", "Portfolio"].map((name) => (
              <button
                key={name}
                onClick={() => setKind(name)}
                aria-pressed={kind === name}
              >
                {name}
              </button>
            ))}
          </div>
          <article
            className={
              kind === "Résumé"
                ? "resume-paper identity-paper"
                : "identity-paper portfolio-paper stack"
            }
          >
            <FileText size={19} aria-hidden="true" />
            <h3>{state.profile.name}</h3>
            <p>{education}</p>
            <p>{bio.trim() || "Add a short introduction."}</p>
            {showSkills && (
              <>
                <h4>Skills</h4>
                <p>
                  {skillsToShow.map((id) => skills[id].name).join(" · ") ||
                    "No assessed or documented skills yet."}
                </p>
              </>
            )}
            {showProjects && (
              <>
                <h4>Projects</h4>
                {completed.length ? (
                  <ul>
                    {completed.map((item) => (
                      <li key={item.id}>
                        <strong>{item.title}</strong> · {item.description}{" "}
                        {state.evidence
                          .filter((entry) => entry.project === item.id)
                          .map((entry) => (
                            <div key={entry.id}>
                              <External href={entry.url}>
                                {entry.label}
                              </External>
                            </div>
                          ))}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>Completed or supported projects appear here.</p>
                )}
              </>
            )}
            {showAchievements && (
              <>
                <h4>Achievements</h4>
                <ul>
                  {achievements.map((event) => (
                    <li key={event.id}>
                      {event.title} · {event.detail}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </article>
        </section>
      </div>
    </div>
  );
}
