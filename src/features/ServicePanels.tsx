import { useState } from "react";
import { Link } from "react-router-dom";
import { Chip, External, Notice } from "../app/ui";
import type { CareerPath } from "../domain/catalog";
import {
  inspectRepository,
  lookupCareers,
  lookupContests,
  lookupJobs,
} from "../services/public-data";

export function CareerResearch({ career }: { career: CareerPath }) {
  const [result, setResult] =
    useState<Awaited<ReturnType<typeof lookupCareers>>>();
  const [loading, setLoading] = useState(false);
  async function lookup() {
    setLoading(true);
    setResult(undefined);
    setResult(await lookupCareers(career.id));
    setLoading(false);
  }
  return (
    <details className="panel">
      <summary>Look up occupational classifications</summary>
      <div className="stack">
        <p>
          ESCO is a European Commission classification. Your career guide above
          is available offline.
        </p>
        <button
          className="button button-secondary"
          onClick={() => void lookup()}
          disabled={loading}
        >
          {loading ? "Looking up occupations…" : "Look up in ESCO"}
        </button>
        {result?.ok && (
          <>
            <Chip tone="sage">{result.source} · European Commission ESCO</Chip>
            {result.data.length ? (
              <ul className="record-list">
                {result.data.map((item) => (
                  <li key={item.code}>
                    <External href={item.url}>{item.title}</External> ·{" "}
                    {item.code}
                  </li>
                ))}
              </ul>
            ) : (
              <Notice>ESCO returned no matches for this career.</Notice>
            )}
          </>
        )}
        {result && !result.ok && (
          <Notice>
            {result.message} You can still use the curated guide above.
          </Notice>
        )}
      </div>
    </details>
  );
}

export function RepositoryLookup({
  onUse,
}: {
  onUse: (result: { url: string; label: string }) => void;
}) {
  const [url, setUrl] = useState("");
  const [result, setResult] =
    useState<Awaited<ReturnType<typeof inspectRepository>>>();
  const [loading, setLoading] = useState(false);
  async function lookup() {
    setLoading(true);
    setResult(undefined);
    setResult(await inspectRepository(url));
    setLoading(false);
  }
  return (
    <details>
      <summary>Inspect a public GitHub repository</summary>
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          void lookup();
        }}
      >
        <p>
          Only the owner and repository name are sent to GitHub. Languages in a
          repository can suggest evidence for you to review.
        </p>
        <label className="field">
          Public GitHub repository URL
          <input
            type="url"
            required
            maxLength={2048}
            value={url}
            onChange={(event) => setUrl(event.target.value)}
          />
        </label>
        <button className="button button-secondary" disabled={loading}>
          {loading ? "Checking GitHub…" : "Inspect repository"}
        </button>
        {result?.ok && (
          <div className="stack stack-sm">
            <Chip tone="sage">{result.source} · GitHub</Chip>
            <strong>{result.data.label}</strong>
            <p>{result.data.description ?? "No public description."}</p>
            <p>
              {result.data.languages.length
                ? "Languages: " + result.data.languages.join(", ")
                : "No language information available."}
            </p>
            <External href={result.data.url}>
              Review repository and documentation
            </External>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => onUse(result.data)}
            >
              Use as evidence link
            </button>
          </div>
        )}
        {result && !result.ok && (
          <Notice>
            {result.message} You can still attach evidence manually.
          </Notice>
        )}
      </form>
    </details>
  );
}

export function LiveContests() {
  const [result, setResult] =
    useState<Awaited<ReturnType<typeof lookupContests>>>();
  const [loading, setLoading] = useState(false);
  async function lookup() {
    setLoading(true);
    setResult(undefined);
    setResult(await lookupContests());
    setLoading(false);
  }
  return (
    <section className="panel panel-sage stack">
      <h2>Upcoming programming contests</h2>
      <p>
        Browse public Codeforces listings. Check the organizer's site for
        participation details.
      </p>
      <button
        className="button button-secondary"
        onClick={() => void lookup()}
        disabled={loading}
      >
        {loading ? "Checking Codeforces…" : "Check live contests"}
      </button>
      {result?.ok && (
        <>
          <Chip tone="sage">{result.source} · Codeforces</Chip>
          {result.data.length ? (
            <ul className="record-list">
              {result.data.map((item) => (
                <li key={item.url}>
                  <External href={item.url}>{item.name}</External>
                  <p>
                    {new Intl.DateTimeFormat(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }).format(item.starts)}{" "}
                    · {item.minutes} minutes
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <Notice>No upcoming public contests were returned.</Notice>
          )}
        </>
      )}
      {result && !result.ok && (
        <Notice>
          {result.message} The fictional opportunities below are still
          available.
        </Notice>
      )}
    </section>
  );
}

type JobPage = Awaited<ReturnType<typeof lookupJobs>>;
export function LiveJobs() {
  const [internships, setInternships] = useState(false);
  const [result, setResult] = useState<JobPage>();
  const [loading, setLoading] = useState(false);
  async function show(cursor = "") {
    setLoading(true);
    setResult(await lookupJobs(internships, cursor));
    setLoading(false);
  }
  return (
    <section className="panel panel-sage stack">
      <h2>Remote roles in Asia-Pacific</h2>
      <p>
        Published listings from Jobicy. Check each employer's location and
        eligibility requirements.
      </p>
      <label className="check">
        <input
          type="checkbox"
          checked={internships}
          disabled={loading}
          onChange={(event) => {
            setInternships(event.target.checked);
            setResult(undefined);
          }}
        />{" "}
        Internships only
      </label>
      <button
        className="button button-secondary"
        disabled={loading}
        onClick={() => void show()}
      >
        {loading ? "Checking Jobicy…" : "Check live roles"}
      </button>
      {result?.ok && (
        <>
          <div className="inline">
            <Chip tone="sage">{result.source}</Chip>
            <External href="https://jobicy.com/">Listings from Jobicy</External>
          </div>
          {result.data.jobs.length ? (
            <ul className="record-list">
              {result.data.jobs.map((item) => (
                <li className="stack stack-sm" key={item.id}>
                  <h3>{item.title}</h3>
                  <p>
                    {item.company} · {item.geo}
                  </p>
                  <div className="inline">
                    <External href={item.url}>View on Jobicy</External>
                    {item.description && (
                      <Link
                        className="text-link"
                        to="/workspace/prepare"
                        state={{
                          jobDescription: item.description,
                          roleTitle: item.title,
                        }}
                      >
                        Analyze this role
                      </Link>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Notice>No matching roles appeared on this page.</Notice>
          )}
          {result.data.next && (
            <button
              className="button button-secondary"
              disabled={loading}
              onClick={() => void show(result.data.next ?? "")}
            >
              Next page of roles
            </button>
          )}
        </>
      )}
      {result && !result.ok && (
        <Notice>
          {result.message} The demo roles and preparation tools are available
          below.
        </Notice>
      )}
    </section>
  );
}
