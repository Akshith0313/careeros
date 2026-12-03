import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Braces,
  Compass,
  Flag,
  GitBranch,
  Menu,
  Network,
  Play,
  Route,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Brand } from "../app/ui";
import { careers, skills } from "../domain/catalog";
import "./landing.css";

const routes = [
  {
    id: "ai",
    icon: Sparkles,
    copy: "Use data to build systems that can recognize patterns.",
    line: "M28 108H123Q145 108 145 85V43Q145 24 164 24H360",
    points: [
      [204, 24],
      [278, 24],
    ],
  },
  {
    id: "web",
    icon: Braces,
    copy: "Build useful things people can find and use on the web.",
    line: "M28 108H360",
    points: [
      [204, 108],
      [278, 108],
    ],
  },
  {
    id: "design",
    icon: Compass,
    copy: "Make digital tools easier to understand and use.",
    line: "M28 108H123Q145 108 145 132V171Q145 192 164 192H360",
    points: [
      [204, 192],
      [278, 192],
    ],
  },
] as const;

const steps = [
  {
    title: "Discover",
    heading: "Find a direction you’re curious about.",
    copy: "Compare the work, skills and entry roles behind each career. Try a direction before putting it on your roadmap.",
    from: "An interest in data",
    to: "Explore AI Engineering",
    icon: Compass,
    route: "discover",
  },
  {
    title: "Plan",
    heading: "Turn curiosity into a route.",
    copy: "See which skills unlock the next milestone. Adjust your study hours as your week changes.",
    from: "AI Engineering",
    to: "Start with SQL",
    icon: Route,
    route: "roadmap",
  },
  {
    title: "Learn",
    heading: "Practice one useful skill.",
    copy: "Try a challenge, flip a flashcard and use a knowledge check to mark your progress.",
    from: "SQL fundamentals",
    to: "Unlock machine learning",
    icon: BookOpen,
    route: "learn",
  },
  {
    title: "Build",
    heading: "Make something you can show.",
    copy: "Break an idea into small steps and connect your project artifacts to the skills they demonstrate.",
    from: "A campus problem",
    to: "A project in your portfolio",
    icon: Braces,
    route: "build",
  },
  {
    title: "Advance",
    heading: "Prepare for a real next step.",
    copy: "Compare a role with the evidence you have. Add the gaps you want to address to your roadmap.",
    from: "An internship description",
    to: "A preparation plan",
    icon: Flag,
    route: "prepare",
  },
];

function JourneyMap() {
  const [selected, setSelected] = useState(0);
  const route = routes[selected] ?? routes[0];
  const career = careers[route.id];
  return (
    <figure className="journey-map">
      <figcaption>
        <GitBranch size={17} aria-hidden="true" /> Journey Map{" "}
        <span>Choose a destination</span>
      </figcaption>
      <div className="map-board">
        <div className="map-rail">
          <svg
            viewBox="0 0 360 216"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {routes.map(({ id, line }) => (
              <path key={id} d={line} className="map-branch" />
            ))}
            <path
              key={route.id}
              d={route.line}
              pathLength="1"
              className="map-branch-active"
            />
            <circle cx="28" cy="108" r="8" className="map-start" />
            <circle cx="145" cy="108" r="6" className="map-junction" />
            {route.points.map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="5" className="map-station" />
            ))}
          </svg>
          <span>You are here</span>
        </div>
        <div
          className="map-destinations"
          role="group"
          aria-label="Career destinations"
        >
          {routes.map(({ id, icon: Icon }, index) => (
            <button
              type="button"
              key={id}
              onClick={() => setSelected(index)}
              aria-pressed={selected === index}
            >
              <Icon size={17} aria-hidden="true" />
              <span>{careers[id].name}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="map-stages" aria-label="Journey stages">
        Explore <span /> Learn <span /> Build <span /> Prove <span /> Apply
      </div>
      <div className="map-ticket" key={career.id}>
        <div aria-live="polite">
          <h2>{career.name}</h2>
          <p>{route.copy}</p>
          <div className="map-skills">
            {career.skills.slice(0, 3).map((id) => (
              <span key={id}>{skills[id].name}</span>
            ))}
          </div>
          <p className="map-project">
            <b>Project</b> {career.project}
          </p>
        </div>
        <Link
          to={"/workspace/discover?career=" + career.id}
          aria-label={"Explore " + career.name}
          className="map-open"
        >
          <ArrowUpRight size={22} aria-hidden="true" />
        </Link>
      </div>
    </figure>
  );
}

export default function Landing() {
  const [menu, setMenu] = useState(false);
  const [step, setStep] = useState(0);
  const [hours, setHours] = useState(6);
  const root = useRef<HTMLElement>(null);
  const active = steps[step] ?? steps[0]!;
  useEffect(() => {
    const sections = root.current?.querySelectorAll("[data-reveal]");
    if (
      !sections ||
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            entry.target.classList.add("revealed");
            observer.unobserve(entry.target);
          }
      },
      { threshold: 0.16 },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);
  return (
    <div className="landing">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <div className="landing-frame">
        <header className="landing-header">
          <div className="marketing-shell header-inner">
            <Brand />
            <button
              className="icon-button mobile-menu-button"
              aria-label={menu ? "Close navigation" : "Open navigation"}
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
            <nav
              className={menu ? "landing-nav open" : "landing-nav"}
              aria-label="Main navigation"
            >
              <a href="#how" onClick={() => setMenu(false)}>
                How it works
              </a>
              <Link to="/workspace/discover">Explore careers</Link>
              <a href="#future" onClick={() => setMenu(false)}>
                Future Lab
              </a>
            </nav>
            <div className="header-actions">
              <Link to="/workspace" className="nav-demo">
                Live demo
              </Link>
              <Link
                className="button button-secondary button-small"
                to="/onboarding"
              >
                Get started
              </Link>
            </div>
          </div>
        </header>
        <main id="main" ref={root}>
          <section className="marketing-shell hero">
            <div className="hero-text">
              <p className="eyebrow hero-eyebrow">
                Career workspace for students
              </p>
              <h1>
                <span>Your future is</span> <mark>yours to build.</mark>
              </h1>
              <p className="hero-description">
                Explore what interests you. Make a plan you can change. Build
                work you’re proud to share.
              </p>
              <div className="hero-actions">
                <Link className="button button-primary" to="/onboarding">
                  Find my next step
                </Link>
                <Link className="button button-secondary" to="/workspace">
                  <Play size={16} aria-hidden="true" /> Explore interactive demo
                </Link>
              </div>
            </div>
            <div className="hero-art" aria-hidden="true">
              <img
                src="/career-paths-480.webp"
                srcSet="/career-paths-480.webp 480w, /career-paths-900.webp 900w"
                sizes="(max-width: 760px) min(65vw, 290px), (max-width: 1300px) 38vw, 480px"
                width={900}
                height={985}
                fetchPriority="high"
                alt=""
              />
            </div>
          </section>
          <nav
            className="marketing-shell hero-features"
            aria-label="Explore NEXTWARD"
          >
            <a className="hero-feature" href="#journey">
              <span className="hero-feature-art feature-map" aria-hidden="true">
                <GitBranch size={32} />
              </span>
              <span className="hero-feature-copy">
                <strong>Journey Map</strong>
                <span>
                  Find careers, skills and starter projects that interest you.
                </span>
                <span className="feature-action">Explore the map</span>
              </span>
            </a>
            <a className="hero-feature" href="#future">
              <span className="hero-feature-art feature-lab" aria-hidden="true">
                <Route size={32} />
              </span>
              <span className="hero-feature-copy">
                <strong>Future Lab</strong>
                <span>Compare two paths and see what fits your week.</span>
                <span className="feature-action">Try a study plan</span>
              </span>
            </a>
          </nav>
          <section
            className="marketing-shell journey-section"
            id="journey"
            aria-labelledby="journey-title"
            data-reveal
          >
            <div>
              <h2 id="journey-title">Where could your interests take you?</h2>
              <p>Choose a destination to see how you might get there.</p>
            </div>
            <JourneyMap />
          </section>

          <section className="story-band" id="how">
            <div className="marketing-shell journey-story" data-reveal>
              <div>
                <p className="eyebrow">How it works</p>
                <h2>
                  Small steps.
                  <br />
                  Real progress.
                </h2>
                <div
                  className="story-stops"
                  role="group"
                  aria-label="Explore journey steps"
                >
                  {steps.map((item, index) => (
                    <button
                      key={item.title}
                      type="button"
                      aria-pressed={index === step}
                      onClick={() => setStep(index)}
                    >
                      <item.icon size={19} aria-hidden="true" />
                      {item.title}
                    </button>
                  ))}
                </div>
              </div>
              <article
                className="story-preview"
                key={active.route}
                aria-live="polite"
              >
                <div className="story-illustration" aria-hidden="true">
                  <span>{active.from}</span>
                  <svg viewBox="0 0 260 66" width="260" height="66">
                    <path
                      d="M15 32H100Q124 32 134 17T170 9H242M100 32Q124 32 134 48T170 57H242"
                      stroke="currentColor"
                      fill="none"
                      strokeWidth="3"
                    />
                    <circle cx="15" cy="32" r="8" fill="#f28c45" />
                    <circle cx="242" cy="9" r="7" fill="#fff" />
                    <circle cx="242" cy="57" r="7" fill="#f28c45" />
                  </svg>
                  <span>{active.to}</span>
                </div>
                <h3>{active.heading}</h3>
                <p>{active.copy}</p>
                <Link
                  className="button button-secondary"
                  to={"/workspace/" + active.route}
                >
                  Try {active.title.toLowerCase()} in the demo
                </Link>
              </article>
            </div>
          </section>
          <section
            className="marketing-shell lab-preview"
            id="future"
            data-reveal
          >
            <div>
              <p className="eyebrow">Future Lab</p>
              <h2>What if your week looked different?</h2>
              <p>
                Try a different time budget and see how it changes two example
                study plans.
              </p>
              <Link className="button button-primary" to="/workspace/future">
                Open Future Lab
              </Link>
            </div>
            <div className="lab-preview-controls">
              <label>
                Hours available each week <strong>{hours} hours</strong>
                <input
                  type="range"
                  min="2"
                  max="24"
                  value={hours}
                  onChange={(event) => setHours(Number(event.target.value))}
                  aria-label="Preview weekly learning hours"
                />
              </label>
              {routes.slice(0, 2).map(({ id }) => {
                const weeks = Math.ceil(
                  careers[id].skills.reduce(
                    (sum, skill) => sum + skills[skill].hours,
                    0,
                  ) / hours,
                );
                return (
                  <div className="preview-route" key={id}>
                    <strong>{careers[id].name}</strong>
                    <span>{weeks} estimated weeks</span>
                    <div
                      className="preview-track"
                      style={{
                        transform: "scaleX(" + Math.min(weeks / 22, 1) + ")",
                      }}
                      aria-hidden="true"
                    />
                  </div>
                );
              })}
            </div>
          </section>
          <section className="marketing-shell landing-tools" data-reveal>
            <h2>Take your next step.</h2>
            <div>
              <Link to="/workspace/twin">
                <Network aria-hidden="true" />
                See how your skills connect
              </Link>
              <Link to="/workspace/identity">
                <UserRound aria-hidden="true" />
                Build your professional profile
              </Link>
              <Link to="/workspace/jobs">
                <Flag aria-hidden="true" />
                Explore internships and jobs
              </Link>
              <Link to="/workspace/agent">
                <Sparkles aria-hidden="true" />
                Ask NEXT about your plan
              </Link>
            </div>
          </section>
          <section className="marketing-shell final-cta">
            <h2>Ready when you are.</h2>
            <Link className="button button-primary" to="/onboarding">
              Find my next step
            </Link>
          </section>
        </main>
        <footer className="marketing-shell landing-footer">
          <Brand />
          <Link to="/workspace">Open workspace</Link>
        </footer>
      </div>
    </div>
  );
}
