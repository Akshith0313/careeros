import { useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Braces,
  ChevronRight,
  CircleDot,
  Compass,
  Flag,
  GitBranch,
  GraduationCap,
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
import "./landing.css";

const destinations = [
  {
    name: "AI Engineering",
    copy: "Use data to build systems that can recognize patterns.",
    path: "ai",
    icon: Sparkles,
    tone: "blue",
  },
  {
    name: "Full-Stack Development",
    copy: "Build useful things people can find and use on the web.",
    path: "web",
    icon: Braces,
    tone: "peach",
  },
  {
    name: "Product Design",
    copy: "Make digital tools easier to understand and use.",
    path: "design",
    icon: Compass,
    tone: "sage",
  },
];
const steps = [
  {
    verb: "Discover",
    copy: "Explore what different careers actually involve.",
    icon: Compass,
    route: "discover",
  },
  {
    verb: "Learn",
    copy: "Build the skills your direction needs.",
    icon: BookOpen,
    route: "learn",
  },
  {
    verb: "Build",
    copy: "Put what you learn to work in a project.",
    icon: Braces,
    route: "build",
  },
  {
    verb: "Prove",
    copy: "Show what you can do with real evidence.",
    icon: Flag,
    route: "proof",
  },
  {
    verb: "Advance",
    copy: "Find opportunities and prepare for them.",
    icon: ArrowUpRight,
    route: "opportunities",
  },
];
const blocks = [
  ["Discover", "Find a direction that fits", "discover", Compass],
  ["Roadmap", "Turn a direction into a plan", "roadmap", Route],
  ["Learn & Upskill", "Learn through practice", "learn", BookOpen],
  ["Build & Showcase", "Create work worth sharing", "build", Braces],
  ["Opportunities", "Find ways to get involved", "opportunities", Flag],
  [
    "Professional Identity",
    "Build a portfolio and résumé",
    "identity",
    UserRound,
  ],
  [
    "Internships & Jobs",
    "Get ready for your first role",
    "jobs",
    GraduationCap,
  ],
  [
    "AI Career Agent",
    "Get guidance grounded in your progress",
    "agent",
    Sparkles,
  ],
] as const;

function JourneyMap() {
  const [selected, setSelected] = useState(0);
  const destination = destinations[selected] ?? destinations[0]!;
  return (
    <figure className="journey-map">
      <figcaption>
        <span className="live-dot" /> THE JOURNEY MAP{" "}
        <span>EXPLORE A PATH</span>
      </figcaption>
      <div className="map-canvas">
        <svg
          className="map-lines"
          viewBox="0 0 620 365"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <pattern
              id="map-dots"
              width="19"
              height="19"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="6" cy="6" r="1.15" fill="#aebbf0" />
            </pattern>
          </defs>
          <rect width="620" height="365" fill="url(#map-dots)" />
          <path
            d="M95 187H221Q245 187 245 163V88Q245 66 268 66H552"
            fill="none"
            stroke={selected === 0 ? "#2447e8" : "#7c8dbb"}
            strokeWidth={selected === 0 ? 4 : 2}
            strokeDasharray={selected === 0 ? undefined : "5 6"}
          />
          <path
            d="M95 187H552"
            fill="none"
            stroke={selected === 1 ? "#2447e8" : "#7c8dbb"}
            strokeWidth={selected === 1 ? 4 : 2}
            strokeDasharray={selected === 1 ? undefined : "5 6"}
          />
          <path
            d="M95 187H221Q245 187 245 211V281Q245 303 269 303H552"
            fill="none"
            stroke={selected === 2 ? "#2447e8" : "#7c8dbb"}
            strokeWidth={selected === 2 ? 4 : 2}
            strokeDasharray={selected === 2 ? undefined : "5 6"}
          />
          <circle
            cx="245"
            cy="187"
            r="11"
            fill="#f7f6f2"
            stroke="#2447e8"
            strokeWidth="4"
          />
          <circle
            cx="317"
            cy="66"
            r="6"
            fill="#f28c45"
            stroke="#171a26"
            strokeWidth="2"
          />
          <circle
            cx="340"
            cy="187"
            r="6"
            fill="#f28c45"
            stroke="#171a26"
            strokeWidth="2"
          />
          <circle
            cx="317"
            cy="303"
            r="6"
            fill="#f28c45"
            stroke="#171a26"
            strokeWidth="2"
          />
          <path
            d="M445 65v36m0 122v32M380 302v-34"
            stroke="#7085c2"
            strokeWidth="1.5"
            strokeDasharray="3 5"
          />
        </svg>
        <span className="map-origin">
          <CircleDot size={19} aria-hidden="true" /> <span>You are here</span>
        </span>
        <span className="map-note note-skills">Learn a skill</span>
        <span className="map-note note-project">Build a project</span>
        <span className="map-note note-opportunity">Find an opportunity</span>
        {destinations.map((item, index) => (
          <button
            key={item.path}
            className={
              "map-destination map-destination-" + index + " map-" + item.tone
            }
            aria-pressed={selected === index}
            onClick={() => setSelected(index)}
          >
            <item.icon size={18} aria-hidden="true" />
            <span>{item.name}</span>
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className="map-caption" aria-live="polite">
        <div>
          <strong>{destination.name}</strong>
          <p>{destination.copy}</p>
        </div>
        <Link
          className="map-open"
          to={"/workspace/discover?career=" + destination.path}
          aria-label={"Explore " + destination.name}
        >
          <ArrowUpRight size={23} aria-hidden="true" />
        </Link>
      </div>
    </figure>
  );
}

export default function Landing() {
  const [menu, setMenu] = useState(false);
  const [step, setStep] = useState(0);
  const active = steps[step] ?? steps[0]!;
  return (
    <div className="landing">
      <a className="skip" href="#main">
        Skip to content
      </a>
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
            aria-label="Main navigation"
            className={menu ? "landing-nav open" : "landing-nav"}
          >
            <a href="#how" onClick={() => setMenu(false)}>
              How it works
            </a>
            <Link to="/workspace/discover">Explore careers</Link>
            <a href="#features" onClick={() => setMenu(false)}>
              Features
            </a>
          </nav>
          <div className="header-actions">
            <Link className="nav-demo" to="/workspace">
              Live demo
            </Link>
            <Link
              className="button button-primary button-small"
              to="/onboarding"
            >
              Get started <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>
      <main id="main">
        <section className="marketing-shell hero">
          <div className="hero-text">
            <p className="eyebrow hero-eyebrow">
              <span /> A LITTLE DIRECTION CHANGES EVERYTHING.
            </p>
            <h1>
              You don't need
              <br className="hero-break" /> it all figured out.
              <br />
              <em>Just what's next.</em>
            </h1>
            <p className="hero-description">
              Discover your possibilities, build your capabilities and create a
              future that feels like yours.
            </p>
            <div className="hero-actions">
              <Link className="button button-primary" to="/onboarding">
                Find my next step <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
              <Link className="button button-secondary" to="/workspace">
                <Play size={16} aria-hidden="true" /> Explore interactive demo
              </Link>
            </div>
            <p className="hero-note">
              A career workspace for students. No sign-up required.
            </p>
          </div>
          <JourneyMap />
        </section>
        <div className="marketing-shell hero-divider">
          <span>
            <GitBranch size={16} aria-hidden="true" /> Meet your future. Then
            build it.
          </span>
          <a href="#how">
            See how it works <ArrowDown size={17} aria-hidden="true" />
          </a>
        </div>
        <section className="marketing-shell connected-section" id="how">
          <div>
            <p className="eyebrow">HOW IT WORKS</p>
            <h2>
              Build a career
              <br />
              one step at a time.
            </h2>
          </div>
          <p className="section-intro">
            Career planning gets hard when courses, projects and opportunities
            live in different places. NEXTWARD connects them so each step helps
            you decide what to do next.
          </p>
          <div
            className="step-buttons"
            role="group"
            aria-label="Explore journey steps"
          >
            {steps.map((item, index) => (
              <button
                key={item.verb}
                aria-pressed={index === step}
                onClick={() => setStep(index)}
              >
                <item.icon size={19} aria-hidden="true" />
                {item.verb}
              </button>
            ))}
          </div>
          <article className="step-preview" aria-live="polite">
            <div className="step-scene">
              <div className="step-shape">
                <active.icon size={76} strokeWidth={1.35} aria-hidden="true" />
              </div>
            </div>
            <div>
              <p className="eyebrow">THE CONNECTED JOURNEY</p>
              <h3>{active.verb}</h3>
              <p>{active.copy}</p>
              <Link
                className="button button-primary"
                to={"/workspace/" + active.route}
              >
                Try it in the demo <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </article>
        </section>
        <section className="features-band" id="features">
          <div className="marketing-shell feature-layout">
            <div>
              <p className="eyebrow">YOUR CAREER WORKSPACE</p>
              <h2>Every step has a place.</h2>
              <p>
                Switch from exploring options to preparing for a real next step,
                with your progress beside you.
              </p>
            </div>
            <div>
              {blocks.map(([name, copy, route, Icon]) => (
                <Link
                  key={route}
                  className="feature-row"
                  to={"/workspace/" + route}
                >
                  <Icon size={20} aria-hidden="true" />
                  <span>
                    <strong>{name}</strong>
                    <small>{copy}</small>
                  </span>
                  <ArrowUpRight size={17} aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>
        </section>
        <section className="marketing-shell signature-section">
          <article className="signature signature-blue">
            <GitBranch size={34} aria-hidden="true" />
            <h2>Compare possible futures.</h2>
            <p>
              Try two careers side by side. See what changes when you have more
              or less time to learn.
            </p>
            <Link className="text-link" to="/workspace/future">
              Try Future Lab <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </article>
          <article className="signature signature-sage">
            <Network size={34} aria-hidden="true" />
            <h2>See what your work proves.</h2>
            <p>
              Connect coursework, projects and the skills they support in your
              Career Digital Twin.
            </p>
            <Link className="text-link" to="/workspace/twin">
              View the skills map <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </article>
          <article className="signature signature-peach">
            <Flag size={34} aria-hidden="true" />
            <h2>Get ready for an opportunity.</h2>
            <p>
              Paste a listing, see where you align, and turn the gaps into a
              preparation plan.
            </p>
            <Link className="text-link" to="/workspace/prepare">
              Analyze a sample role{" "}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </article>
        </section>
        <section className="marketing-shell final-cta">
          <p className="eyebrow">YOUR FUTURE STARTS WITH A STEP</p>
          <h2>Ready when you are.</h2>
          <Link className="button button-primary" to="/onboarding">
            Find my next step <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </section>
      </main>
      <footer className="marketing-shell landing-footer">
        <Brand />
        <p>Meet your future. Then build it.</p>
        <Link to="/workspace">Open workspace</Link>
      </footer>
    </div>
  );
}
