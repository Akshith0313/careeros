import { Component, lazy, StrictMode, Suspense, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import Landing from "./features/Landing";
import "./styles.css";

const WorkspaceProvider = lazy(() => import("./app/WorkspaceProvider"));
const Shell = lazy(() => import("./app/Shell"));
const Onboarding = lazy(() => import("./features/Onboarding"));
const Overview = lazy(() =>
  import("./features/Journey").then((view) => ({ default: view.Overview })),
);
const Discover = lazy(() =>
  import("./features/Journey").then((view) => ({ default: view.Discover })),
);
const Roadmap = lazy(() =>
  import("./features/Journey").then((view) => ({ default: view.Roadmap })),
);
const Learn = lazy(() =>
  import("./features/Journey").then((view) => ({ default: view.Learn })),
);
const Build = lazy(() =>
  import("./features/Studio").then((view) => ({ default: view.Build })),
);
const Identity = lazy(() =>
  import("./features/Studio").then((view) => ({ default: view.Identity })),
);
const Proof = lazy(() =>
  import("./features/Studio").then((view) => ({ default: view.Proof })),
);
const Opportunities = lazy(() =>
  import("./features/Opportunities").then((view) => ({
    default: view.Opportunities,
  })),
);
const Jobs = lazy(() =>
  import("./features/Opportunities").then((view) => ({ default: view.Jobs })),
);
const Prepare = lazy(() =>
  import("./features/Opportunities").then((view) => ({
    default: view.Prepare,
  })),
);
const Agent = lazy(() => import("./features/Agent"));
const Future = lazy(() =>
  import("./features/Explore").then((view) => ({ default: view.Future })),
);
const Twin = lazy(() =>
  import("./features/Explore").then((view) => ({ default: view.Twin })),
);
const Replay = lazy(() =>
  import("./features/Explore").then((view) => ({ default: view.Replay })),
);
const Settings = lazy(() => import("./features/Settings"));

class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <main className="app-loading">
        <h1>The workspace hit a problem.</h1>
        <p>Reload the page to try again.</p>
        <button
          className="button button-primary"
          onClick={() => location.reload()}
        >
          Reload page
        </button>
      </main>
    ) : (
      this.props.children
    );
  }
}
function Missing() {
  return (
    <section className="app-loading">
      <h1>We couldn't find this page.</h1>
      <Link className="button button-primary" to="/workspace">
        Open your workspace
      </Link>
    </section>
  );
}

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <StrictMode>
      <ErrorBoundary>
        <BrowserRouter>
          <Suspense
            fallback={
              <div className="app-loading" role="status">
                <img src="/nextward.svg" width="36" height="36" alt="" />
                Loading NEXTWARD…
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route element={<WorkspaceProvider />}>
                <Route path="/onboarding" element={<Onboarding />} />
                <Route path="/workspace" element={<Shell />}>
                  <Route index element={<Overview />} />
                  <Route path="discover" element={<Discover />} />
                  <Route path="roadmap" element={<Roadmap />} />
                  <Route path="learn" element={<Learn />} />
                  <Route path="build" element={<Build />} />
                  <Route path="opportunities" element={<Opportunities />} />
                  <Route path="identity" element={<Identity />} />
                  <Route path="jobs" element={<Jobs />} />
                  <Route path="agent" element={<Agent />} />
                  <Route path="future" element={<Future />} />
                  <Route path="twin" element={<Twin />} />
                  <Route path="prepare" element={<Prepare />} />
                  <Route path="proof" element={<Proof />} />
                  <Route path="replay" element={<Replay />} />
                  <Route path="settings" element={<Settings />} />
                  <Route path="*" element={<Missing />} />
                </Route>
              </Route>
              <Route path="*" element={<Missing />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </ErrorBoundary>
    </StrictMode>,
  );
