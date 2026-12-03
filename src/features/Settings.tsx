import { useState, useSyncExternalStore, type FormEvent } from "react";
import { useStudent } from "../app/store";
import { Chip, Modal, Notice, PageTitle } from "../app/ui";
import { interestLabels, interests, skillIds, skills } from "../domain/catalog";
import {
  directionOptions,
  educationOptions,
  learningOptions,
  type StudentProfile,
} from "../domain/model";
import {
  inspectRepository,
  integrations,
  lookupCareers,
  lookupContests,
  lookupJobs,
  services,
  type ServiceId,
} from "../services/public-data";
import { useSemantic } from "../services/semantic";

export default function Settings() {
  const [state, dispatch] = useStudent();
  const [form, setForm] = useState(state.profile);
  const [operation, setOperation] = useState<"demo" | "clear" | null>(null);
  const [message, setMessage] = useState("");
  function field<K extends keyof StudentProfile>(
    key: K,
    value: StudentProfile[K],
  ) {
    setForm((before) => ({ ...before, [key]: value }));
  }
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(dispatch({ type: "profile", profile: form }).message);
  }
  function reset() {
    const result = dispatch({ type: "reset", demo: operation === "demo" });
    setForm(result.state.profile);
    setMessage(result.message);
    setOperation(null);
  }
  return (
    <div className="stack">
      <PageTitle
        label="Settings"
        title="Make NEXTWARD yours."
        description="Edit your local student profile, appearance and optional integrations."
      />
      {message && <Notice>{message}</Notice>}
      <div className="columns columns-wide">
        <form className="panel stack" onSubmit={save}>
          <h2>Student profile</h2>
          <label className="field">
            Display name
            <input
              required
              maxLength={70}
              value={form.name}
              onChange={(event) => field("name", event.target.value)}
            />
          </label>
          <label className="field">
            Education
            <select
              value={form.education}
              onChange={(event) =>
                field(
                  "education",
                  event.target.value as StudentProfile["education"],
                )
              }
            >
              {educationOptions.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="field">
            How certain are you about a direction?
            <select
              value={form.direction}
              onChange={(event) =>
                field(
                  "direction",
                  event.target.value as StudentProfile["direction"],
                )
              }
            >
              {directionOptions.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Learning preference
            <select
              value={form.learning}
              onChange={(event) =>
                field(
                  "learning",
                  event.target.value as StudentProfile["learning"],
                )
              }
            >
              {learningOptions.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Personal goal
            <input
              maxLength={220}
              value={form.goal}
              onChange={(event) => field("goal", event.target.value)}
            />
          </label>
          <label className="field">
            Hours per week
            <input
              type="number"
              min={1}
              max={40}
              required
              value={form.hours}
              onChange={(event) => field("hours", Number(event.target.value))}
            />
          </label>
          <details>
            <summary>Interests and skills</summary>
            <fieldset>
              <legend>Interests</legend>
              <div className="choice-set">
                {interests.map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={form.interests.includes(item)}
                    onClick={() =>
                      field(
                        "interests",
                        form.interests.includes(item)
                          ? form.interests.filter((id) => id !== item)
                          : [...form.interests, item],
                      )
                    }
                  >
                    {interestLabels[item]}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Self-reported skills</legend>
              <div className="choice-set">
                {skillIds.map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={form.skills.includes(item)}
                    onClick={() =>
                      field(
                        "skills",
                        form.skills.includes(item)
                          ? form.skills.filter((id) => id !== item)
                          : [...form.skills, item],
                      )
                    }
                  >
                    {skills[item].name}
                  </button>
                ))}
              </div>
            </fieldset>
          </details>
          <button className="button button-primary">Save profile</button>
        </form>
        <div className="stack">
          <section className="panel stack">
            <h2>Appearance</h2>
            <label className="field">
              Theme
              <select
                value={state.theme}
                onChange={(event) =>
                  dispatch({
                    type: "theme",
                    theme: event.target.value === "dark" ? "dark" : "light",
                  })
                }
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </label>
          </section>
          <section className="panel stack">
            <h2>Local workspace data</h2>
            <p>
              Your profile and progress are stored in this browser. Integrations
              fetch only public data or model files when requested.
            </p>
            <button
              className="button button-secondary"
              onClick={() => setOperation("demo")}
            >
              Reset demo
            </button>
            <button
              className="button button-secondary"
              onClick={() => setOperation("clear")}
            >
              Clear student data
            </button>
          </section>
        </div>
      </div>
      <IntegrationStatus />
      {operation && (
        <Modal
          title={
            operation === "demo" ? "Reset the demo?" : "Clear student data?"
          }
          close={() => setOperation(null)}
        >
          <div className="stack">
            <p>
              {operation === "demo"
                ? "Replace this workspace with the original fictional student, learning progress and project."
                : "Remove your profile details, projects, evidence, and activity from this browser."}
            </p>
            <button className="button button-primary" onClick={reset}>
              {operation === "demo"
                ? "Confirm demo reset"
                : "Confirm clear data"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function IntegrationStatus() {
  const status = useSyncExternalStore(
    integrations.subscribe,
    integrations.snapshot,
  );
  const [checking, setChecking] = useState<ServiceId>();
  const semantic = useSemantic();
  async function check(id: ServiceId) {
    setChecking(id);
    if (id === "github")
      await inspectRepository("https://github.com/octocat/Hello-World");
    if (id === "esco") await lookupCareers("web");
    if (id === "codeforces") await lookupContests();
    if (id === "jobicy") await lookupJobs();
    if (id === "semantic")
      await semantic.rank("build an accessible website", [
        { id: "web", text: "develop a web interface" },
        { id: "data", text: "visualize a scientific dataset" },
      ]);
    setChecking(undefined);
  }
  return (
    <section className="panel stack">
      <h2>Integration status</h2>
      <p>
        Optional services require no account or credentials. Checks run on
        request.
      </p>
      {(Object.keys(services) as ServiceId[]).map((id) => (
        <article key={id} className="panel stack stack-sm">
          <div className="inline spread">
            <h3>{services[id].name}</h3>
            <Chip
              tone={status[id].connection === "Available" ? "sage" : "neutral"}
            >
              {status[id].connection}
            </Chip>
          </div>
          <p>
            {services[id].purpose} · {services[id].mode} · No configuration
            needed
          </p>
          <p>Fallback: {services[id].fallback}</p>
          {status[id].lastSuccess && (
            <p>
              Last successful check:{" "}
              {new Date(status[id].lastSuccess).toLocaleString()}
            </p>
          )}
          {status[id].detail && <p>{status[id].detail}</p>}
          <button
            className="button button-secondary button-small"
            disabled={Boolean(checking)}
            onClick={() => void check(id)}
          >
            {id === checking ? "Checking…" : "Check " + services[id].name}
          </button>
        </article>
      ))}
      {semantic.message && <Notice>{semantic.message}</Notice>}
    </section>
  );
}
