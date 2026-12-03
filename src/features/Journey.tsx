import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Clock,
  Compass,
  LockKeyhole,
  Route,
  Sparkles,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useStudent } from "../app/store";
import { Chip, Empty, External, Notice, PageTitle } from "../app/ui";
import {
  careers,
  careerIds,
  lessons,
  interests,
  interestLabels,
  opportunities,
  skills,
  type CareerId,
  type Lesson,
} from "../domain/catalog";
import {
  alignment,
  matchCareers,
  nextMove,
  ready,
  roadmap,
  skillStatus,
  type LearningMilestone,
} from "../domain/engine";
import { careerId } from "../domain/model";
import { CareerResearch } from "./ServicePanels";
import { RoadmapMap } from "./RoadmapMap";
import { useSemantic } from "../services/semantic";

const stepPaths = [
  "/workspace/discover",
  "/workspace/roadmap",
  "/workspace/learn",
  "/workspace/build",
  "/workspace/opportunities",
];
const stepNames = ["Discover", "Plan", "Learn", "Build", "Advance"];

export function Overview() {
  const [state] = useStudent();
  const move = nextMove(state);
  const career = state.profile.career
    ? careers[state.profile.career]
    : undefined;
  const planned = roadmap(state);
  const active = state.projects.find((project) =>
    project.steps.some((step) => !step.done),
  );
  const saved = opportunities.filter((item) => state.saved.includes(item.id));
  const week = planned.filter(
    (step) => step.status !== "Complete" && step.week <= 1,
  );
  return (
    <div className="stack">
      <PageTitle
        label="Your overview"
        title="Your next step is ready."
        description={
          "Welcome back, " +
          (state.profile.name.split(" ")[0] ?? state.profile.name) +
          ". Here's a starting point for today."
        }
      />
      <section className="panel panel-blue stack overview-lead">
        <div className="inline">
          <Sparkles size={19} aria-hidden="true" />
          <span className="eyebrow">RECOMMENDED FOR YOU</span>
        </div>
        <h2>{move.title}</h2>
        <p>{move.reason}</p>
        <div className="inline">
          <Chip>
            <Clock size={14} aria-hidden="true" />
            &nbsp; {move.hours} {move.hours === 1 ? "hour" : "hours"}
          </Chip>
          {career && <Chip tone="blue">{career.name}</Chip>}
        </div>
        <div className="inline">
          <Link
            className="button button-primary"
            to={"/workspace/" + move.href}
          >
            {move.href.startsWith("learn")
              ? "Start learning"
              : "Take the next step"}
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
          <details>
            <summary>Why this step?</summary>
            <p>{move.criteria}</p>
          </details>
        </div>
      </section>
      <nav aria-label="Career journey" className="journey-strip">
        {stepPaths.map((path, index) => (
          <Link key={path} to={path}>
            <span>{stepNames[index]}</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        ))}
      </nav>
      <div className="columns columns-wide">
        <section className="panel stack">
          <h2>Your week ahead</h2>
          <p>
            {state.profile.hours} hours planned each week
            {career ? " for " + career.name : ""}.
          </p>
          {week.length ? (
            <ul className="record-list">
              {week.map((step) => (
                <li key={step.id} className="summary-row">
                  <span>{step.name}</span>
                  <Chip>
                    {step.hours} h · {step.status}
                  </Chip>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              You can adjust your availability or review the full learning plan.
            </p>
          )}
          <Link className="text-link" to="/workspace/roadmap">
            Open roadmap <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </section>
        <section className="panel panel-peach stack">
          <h2>{active ? "Your active project" : "Build something"}</h2>
          <p>
            {active?.title ??
              "Put a skill into practice with a project you can show."}
          </p>
          {active && (
            <p>
              {active.steps.filter((step) => step.done).length} of{" "}
              {active.steps.length} steps finished.
            </p>
          )}
          <Link className="text-link" to="/workspace/build">
            Open project studio <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </section>
      </div>
      <div className="columns">
        <section className="panel stack">
          <h2>Opportunities to explore</h2>
          {saved.length ? (
            saved.slice(0, 3).map((item) => (
              <div className="summary-row" key={item.id}>
                <Link
                  to={
                    item.kind === "Internship" || item.kind === "Job"
                      ? "/workspace/jobs"
                      : "/workspace/opportunities"
                  }
                >
                  {item.title}
                </Link>
                <Chip>Demo</Chip>
              </div>
            ))
          ) : (
            <p>Save an opportunity to see it here.</p>
          )}
        </section>
        <section className="panel stack">
          <h2>Learning and accomplishments</h2>
          <p>
            {planned.filter((step) => step.done).length} of {planned.length}{" "}
            learning milestones complete.
          </p>
          {state.events.slice(0, 2).map((event) => (
            <p key={event.id}>
              {event.title} · {event.detail}
            </p>
          ))}
          <Link className="text-link" to="/workspace/replay">
            Open Career Replay <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </section>
      </div>
    </div>
  );
}

export function Discover() {
  const [state, dispatch] = useStudent();
  const [params, setParams] = useSearchParams();
  const parsed = careerId.safeParse(params.get("career"));
  const selected = parsed.success
    ? parsed.data
    : (state.profile.career ?? "ai");
  const [second, setSecond] = useState<CareerId | "">("");
  const [interest, setInterest] = useState<(typeof interests)[number] | "">("");
  const matchingCareers = careerIds.filter(
    (id) => !interest || careers[id].interests.includes(interest),
  );
  const [message, setMessage] = useState("");
  const semantic = useSemantic();
  const [ranked, setRanked] = useState<CareerId[]>([]);
  const career = careers[selected];
  const candidates = matchCareers({
    ...state.profile,
    skills: [
      ...new Set([
        ...state.profile.skills,
        ...career.skills.filter((id) => ready(state, id)),
      ]),
    ],
  });
  async function rank() {
    const interests = candidates.flatMap((item) => item.interests);
    const ordered = await semantic.rank(
      [state.profile.goal, ...new Set(interests)].filter(Boolean).join(". ") ||
        "Explore an approachable first technical career",
      careerIds.map((id) => ({
        id,
        text:
          careers[id].name +
          ". " +
          careers[id].description +
          " " +
          careers[id].interests.join(", "),
      })),
    );
    setRanked(
      ordered
        ? ordered
            .map((item) => item.id)
            .filter((id): id is CareerId => careerId.safeParse(id).success)
        : [],
    );
  }
  return (
    <div className="stack">
      <PageTitle
        label="Discover"
        title="Find a direction worth exploring."
        description="See what people actually do in each career, then compare the skills and projects you could start with."
      />
      <section className="career-browser">
        <label className="field">
          Filter by interest
          <select
            value={interest}
            onChange={(event) =>
              setInterest(event.target.value as typeof interest)
            }
          >
            <option value="">All interests</option>
            {interests.map((id) => (
              <option key={id} value={id}>
                {interestLabels[id]}
              </option>
            ))}
          </select>
        </label>
        <div
          className="career-rail"
          role="group"
          aria-label="Career directions"
        >
          {matchingCareers.map((id) => (
            <button
              key={id}
              aria-pressed={selected === id}
              onClick={() => setParams({ career: id })}
            >
              {careers[id].name}
            </button>
          ))}
        </div>
      </section>
      <div className="columns columns-wide">
        <div className="panel stack career-inspector">
          <label className="field">
            Career to explore
            <select
              value={selected}
              onChange={(event) => setParams({ career: event.target.value })}
            >
              {careerIds.map((id) => (
                <option key={id} value={id}>
                  {careers[id].name}
                </option>
              ))}
            </select>
          </label>
          <CareerDetails key={selected} career={selected} />
          <div className="inline">
            <button
              className="button button-primary"
              onClick={() =>
                setMessage(
                  dispatch({ type: "career", career: selected }).message,
                )
              }
            >
              Choose this direction
            </button>
            <Link className="text-link" to="/workspace/roadmap">
              Open my roadmap <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </div>
          {message && <Notice>{message}</Notice>}
        </div>
        <aside className="stack">
          <section className="panel panel-sage stack">
            <h2>Suggested directions</h2>
            <p>
              Based on interests you selected and skills you have reported or
              practiced.
            </p>
            {(ranked.length
              ? ranked
                  .map((id) =>
                    candidates.find((item) => item.career.id === id)!,
                  )
                  .filter(Boolean)
              : candidates
            )
              .slice(0, 3)
              .map((item) => (
                <button
                  key={item.career.id}
                  className="button button-secondary"
                  onClick={() => setParams({ career: item.career.id })}
                >
                  <span>
                    {item.career.name}
                    {item.interests.length > 0 && (
                      <small className="career-match">
                        Matches {item.interests.join(", ")}
                      </small>
                    )}
                  </span>
                </button>
              ))}
            <button
              className="button button-secondary"
              onClick={() => void rank()}
              disabled={semantic.loading}
            >
              Try local semantic matching
            </button>
            {semantic.message && <Notice>{semantic.message}</Notice>}
          </section>
          <section className="panel stack">
            <label className="field">
              Compare with another direction
              <select
                value={second}
                onChange={(event) => {
                  const result = careerId.safeParse(event.target.value);
                  setSecond(result.success ? result.data : "");
                }}
              >
                <option value="">Choose a second career</option>
                {careerIds
                  .filter((id) => id !== selected)
                  .map((id) => (
                    <option value={id} key={id}>
                      {careers[id].name}
                    </option>
                  ))}
              </select>
            </label>
            <Link className="text-link" to="/workspace/future">
              Compare timelines in Future Lab{" "}
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </section>
        </aside>
      </div>
      {second && second !== selected && (
        <section className="panel stack">
          <h2>Career comparison</h2>
          <p>
            <strong>Shared skills</strong>{" "}
            {careers[selected].skills
              .filter((id) => careers[second].skills.includes(id))
              .map((id) => skills[id].name)
              .join(", ") || "These paths start with different skills."}
          </p>
          <div className="columns comparison-enter" key={selected + second}>
            <CareerDetails career={selected} />
            <CareerDetails career={second} />
          </div>
        </section>
      )}
      <CareerResearch key={career.id} career={career} />
    </div>
  );
}

function CareerDetails({ career }: { career: CareerId }) {
  const [state] = useStudent();
  const item = careers[career];
  const fit = alignment(state, item.skills);
  const starter = item.skills.find(
    (id) =>
      !ready(state, id) && skills[id].needs.every((need) => ready(state, need)),
  );
  return (
    <div className="stack stack-sm">
      <Chip tone="blue">{item.field}</Chip>
      <h3>{item.name}</h3>
      <p>{item.description}</p>
      <p>
        <strong>Starting roles</strong> {item.roles.join(" · ")}
      </p>
      <p>
        <strong>Example project</strong> {item.project}
      </p>
      <p>
        <strong>Skills you have</strong>{" "}
        {fit.have.map((id) => skills[id].name).join(", ") ||
          "None recorded yet"}
      </p>
      <p>
        <strong>Skills you're developing</strong>{" "}
        {fit.developing.map((id) => skills[id].name).join(", ") || "None yet"}
      </p>
      <p>
        <strong>Skills to learn</strong>{" "}
        {fit.missing.map((id) => skills[id].name).join(", ") ||
          "All core skills are covered"}
      </p>
      {starter && (
        <p>
          <strong>First step</strong> {skills[starter].description}
        </p>
      )}
    </div>
  );
}

export function Roadmap() {
  const [state, dispatch] = useStudent();
  const [view, setView] = useState("Learning journey");
  const [params, setParams] = useSearchParams();
  const [message, setMessage] = useState("");
  const steps = roadmap(state);
  const weeks = [
    ...new Set(steps.filter((step) => !step.done).map((step) => step.week)),
  ];
  function updateTime(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setMessage(
      dispatch({
        type: "profile",
        profile: { ...state.profile, hours: Number(data.get("hours")) },
      }).message,
    );
  }
  return (
    <div className="stack">
      <PageTitle
        label="Roadmap"
        title="A clear plan for what's next."
        description={
          state.profile.career
            ? careers[state.profile.career].name +
              " · " +
              state.profile.hours +
              " hours per week"
            : "Choose a career or add a preparation plan to start."
        }
        action={
          <Link className="button button-secondary" to="/workspace/future">
            <Route size={17} aria-hidden="true" /> Try Future Lab
          </Link>
        }
      />
      <form className="panel inline" onSubmit={updateTime}>
        <label className="field">
          Weekly study hours
          <input
            type="number"
            name="hours"
            min="1"
            max="40"
            required
            key={state.profile.hours}
            defaultValue={state.profile.hours}
          />
        </label>
        <button className="button button-secondary">Update schedule</button>
      </form>
      {message && <Notice>{message}</Notice>}
      <div className="tabs" role="group" aria-label="Roadmap views">
        {["Learning journey", "Weekly plan", "Dependency map"].map((name) => (
          <button
            key={name}
            aria-pressed={view === name}
            onClick={() => setView(name)}
          >
            {name}
          </button>
        ))}
      </div>
      {!steps.length && (
        <Empty>
          <Link className="text-link" to="/workspace/discover">
            Explore careers to start a roadmap
          </Link>
        </Empty>
      )}
      {view === "Learning journey" && (
        <RoadmapMap
          steps={steps}
          selected={params.get("skill")}
          select={(id) => setParams({ skill: id }, { replace: true })}
          projects={state.projects}
          nextSkill={nextMove(state).skill}
        />
      )}
      {view === "Learning journey" && (
        <ol
          id="milestone-list"
          className="milestone-list"
          aria-label="Milestone list"
          tabIndex={-1}
        >
          {steps.map((step) => (
            <li key={step.id}>
              <Milestone step={step} />
            </li>
          ))}
        </ol>
      )}
      {view === "Weekly plan" && (
        <div className="stack">
          {weeks.map((week) => (
            <section className="panel stack" key={week}>
              <h2>By the end of week {week}</h2>
              <ul className="record-list">
                {steps
                  .filter((step) => step.week === week)
                  .map((step) => (
                    <li className="summary-row" key={step.id}>
                      <span>{step.name}</span>
                      <Chip>
                        {step.hours} hours · {step.status}
                      </Chip>
                    </li>
                  ))}
              </ul>
            </section>
          ))}
          {steps.length > 0 && !weeks.length && (
            <Notice>All learning milestones are complete.</Notice>
          )}
        </div>
      )}
      {view === "Dependency map" && (
        <section className="panel">
          <ul className="record-list">
            {steps.map((step) => (
              <li key={step.id}>
                <strong>{step.name}</strong>
                <p>
                  {step.needs.length
                    ? "Requires " +
                      step.needs.map((id) => skills[id].name).join(", ")
                    : "No prerequisites"}{" "}
                  · {step.status}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Milestone({ step }: { step: LearningMilestone }) {
  const [state, dispatch] = useStudent();
  const [message, setMessage] = useState("");
  const project = state.projects.find((item) => item.skills.includes(step.id));
  return (
    <article className="panel stack stack-sm">
      <div className="inline spread">
        <h2>{step.name}</h2>
        <Chip
          tone={
            step.done ? "sage" : step.status === "Locked" ? "peach" : "blue"
          }
        >
          {step.status === "Locked" ? (
            <LockKeyhole size={13} aria-hidden="true" />
          ) : step.done ? (
            <Check size={14} aria-hidden="true" />
          ) : null}
          &nbsp;{step.status}
        </Chip>
      </div>
      <p>
        {step.description} · {step.hours} hours{" "}
        {step.week ? "· by week " + step.week : ""}
      </p>
      {step.missing.length > 0 && (
        <p>
          Unlocks after {step.missing.map((id) => skills[id].name).join(", ")}.
        </p>
      )}
      {step.target && <p>Preparation plan · {step.target}</p>}
      <details>
        <summary>Resources and completion criteria</summary>
        <p>
          {step.lesson
            ? "Complete the lesson and answer its knowledge check correctly."
            : "Complete the practice described above using the linked resource, then record your learning."}
        </p>
        <div className="inline">
          <External href={step.source}>Learning resource</External>
          {project && (
            <Link className="text-link" to="/workspace/build">
              {project.title}
            </Link>
          )}
          {state.progress[step.id] && (
            <button
              className="button button-secondary button-small"
              onClick={() =>
                setMessage(dispatch({ type: "undo", skill: step.id }).message)
              }
            >
              Undo learning progress
            </button>
          )}
        </div>
      </details>
      {step.status !== "Locked" &&
        !step.done &&
        (step.lesson ? (
          <Link
            className="button button-secondary button-small"
            to={"/workspace/learn?skill=" + step.id}
          >
            Open lesson <ArrowRight size={15} aria-hidden="true" />
          </Link>
        ) : (
          <button
            className="button button-secondary button-small"
            onClick={() =>
              setMessage(dispatch({ type: "complete", skill: step.id }).message)
            }
          >
            Record completed practice
          </button>
        ))}
      {message && <Notice>{message}</Notice>}
    </article>
  );
}

export function Learn() {
  const [state] = useStudent();
  const [parameters, setParameters] = useSearchParams();
  const [initialSkill] = useState(() => nextMove(state).skill);
  const lesson =
    lessons.find(
      (item) => item.id === (parameters.get("skill") ?? initialSkill),
    ) ?? lessons[0]!;
  return (
    <div className="stack">
      <PageTitle
        label="Learn & Upskill"
        title="Learn something you can use."
        description="Work through a short lesson, try a practice task and check what you learned."
      />
      <div className="columns columns-wide">
        <LessonPanel key={lesson.id} lesson={lesson} />
        <section className="panel stack">
          <h2>Choose a lesson</h2>
          {lessons.map((item) => (
            <button
              key={item.id}
              className="lesson-option"
              aria-pressed={item.id === lesson.id}
              onClick={() => setParameters({ skill: item.id })}
            >
              <BookOpen size={16} aria-hidden="true" />
              <span>
                {item.title}
                <small>{skillStatus(state, item.id)}</small>
              </span>
            </button>
          ))}
        </section>
      </div>
    </div>
  );
}
function LessonPanel({ lesson }: { lesson: Lesson }) {
  const [state, dispatch] = useStudent();
  const [answer, setAnswer] = useState<number | null>(null);
  const [feedback, setFeedback] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [passed, setPassed] = useState(false);
  const nextLesson = nextMove(state);
  const locked = skills[lesson.id].needs.filter((id) => !ready(state, id));
  function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (answer === null) return;
    const result = dispatch({ type: "complete", skill: lesson.id, answer });
    setPassed(result.ok);
    setFeedback(
      (result.ok ? "Correct. " : "Try again. ") +
        lesson.feedback +
        (result.ok ? " " + result.message : ""),
    );
  }
  return (
    <article className="panel stack">
      <div className="inline spread">
        <h2>{lesson.title}</h2>
        <Chip tone="blue">{skillStatus(state, lesson.id)}</Chip>
      </div>
      <p>{lesson.content}</p>
      <pre
        className="code-example"
        tabIndex={0}
        aria-label="Lesson code example"
      >
        <code>{lesson.example}</code>
      </pre>
      <div>
        <h3>Try it yourself</h3>
        <p>{lesson.practice}</p>
      </div>
      <div className="lesson-flashcard">
        <div>
          <span className="eyebrow">Flashcard</span>
          <h3>{lesson.flash[0]}</h3>
        </div>
        <button
          type="button"
          className="button button-secondary"
          onClick={() => setRevealed(!revealed)}
          aria-expanded={revealed}
        >
          {revealed ? "Hide flashcard answer" : "Reveal flashcard answer"}
        </button>
        {revealed && <p className="flashcard-answer">{lesson.flash[1]}</p>}
      </div>
      {locked.length ? (
        <Notice>
          Complete {locked.map((id) => skills[id].name).join(", ")} before
          taking this assessment.
        </Notice>
      ) : (
        <form className="stack stack-sm" onSubmit={check}>
          {!state.progress[lesson.id] && !ready(state, lesson.id) && (
            <button
              type="button"
              className="button button-secondary button-small"
              onClick={() =>
                setFeedback(
                  dispatch({ type: "start", skill: lesson.id }).message,
                )
              }
            >
              Mark lesson started
            </button>
          )}
          <fieldset>
            <legend>{lesson.question}</legend>
            {lesson.options.map((option, index) => (
              <label key={option} className="check">
                <input
                  type="radio"
                  name="lesson-answer"
                  value={index}
                  checked={answer === index}
                  onChange={() => setAnswer(index)}
                  required
                />
                {option}
              </label>
            ))}
          </fieldset>
          <button className="button button-primary" disabled={answer === null}>
            Check answer
          </button>
        </form>
      )}
      {feedback && (
        <div className={passed ? "lesson-confirmation" : undefined}>
          <Notice>{feedback}</Notice>
        </div>
      )}
      {passed && nextLesson.skill !== lesson.id && (
        <Link className="text-link" to={"/workspace/" + nextLesson.href}>
          Next recommended step · {nextLesson.title}
        </Link>
      )}
      <div className="inline">
        <External href={skills[lesson.id].source}>
          Continue with the official tutorial
        </External>
        <Link className="text-link" to="/workspace/roadmap">
          <Compass size={15} aria-hidden="true" /> View roadmap
        </Link>
      </div>
    </article>
  );
}

import "../app/journey.css";
