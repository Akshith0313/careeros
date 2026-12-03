import { Check, Circle, LockKeyhole, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { Chip, External } from "../app/ui";
import { skills, type SkillId } from "../domain/catalog";
import type { LearningMilestone } from "../domain/engine";
import type { StudentProject } from "../domain/model";

const columnWidth = 180;
const rowHeight = 64;

export function RoadmapMap({
  steps,
  selected,
  select,
  projects,
  nextSkill,
}: {
  steps: LearningMilestone[];
  selected: string | null;
  select: (id: SkillId) => void;
  projects: StudentProject[];
  nextSkill?: SkillId;
}) {
  const columns: number[] = [];
  const positions = new Map<
    SkillId,
    { x: number; y: number; column: number }
  >();
  for (const step of steps) {
    const column = Math.max(
      0,
      ...step.needs.map((id) => (positions.get(id)?.column ?? -1) + 1),
    );
    const row = columns[column] ?? 0;
    positions.set(step.id, {
      column,
      x: column * columnWidth + 12,
      y: row * rowHeight + 12,
    });
    columns[column] = row + 1;
  }
  const next = steps.find((step) => step.id === nextSkill);
  const detail =
    steps.find((step) => step.id === selected) ?? next ?? steps.at(-1);
  if (!detail) return null;
  const width = columns.length * columnWidth;
  const height = Math.max(...columns) * rowHeight + 8;
  const example = projects.find((project) =>
    project.skills.includes(detail.id),
  );
  return (
    <section className="roadmap-atlas" aria-label="Career GPS">
      <div className="inline spread">
        <h2>Career GPS</h2>
        {next && (
          <Chip tone="peach">
            <MapPin size={14} aria-hidden="true" />
            &nbsp; Next stop · {next.name}
          </Chip>
        )}
      </div>
      <p>
        Select a stop to see what it unlocks. The lines show prerequisite
        skills.{" "}
        <a className="text-link" href="#milestone-list">
          Use the milestone list
        </a>
      </p>
      <div
        className="roadmap-scroll"
        tabIndex={0}
        role="region"
        aria-label="Scrollable milestone map"
      >
        <div className="roadmap-grid" style={{ width, height }}>
          <svg width={width} height={height} aria-hidden="true">
            {steps.flatMap((step) =>
              step.needs.map((need) => {
                const from = positions.get(need);
                const to = positions.get(step.id);
                if (!from || !to) return null;
                const start = from.x + 144;
                const end = to.x;
                const middle = (start + end) / 2;
                return (
                  <path
                    key={need + "-" + step.id}
                    d={`M${start} ${from.y + 23} H${middle} V${to.y + 23} H${end}`}
                    className={
                      step.id === detail.id || need === detail.id
                        ? "roadmap-link active"
                        : "roadmap-link"
                    }
                  />
                );
              }),
            )}
          </svg>
          {steps.map((step) => {
            const position = positions.get(step.id);
            const Icon = step.done
              ? Check
              : step.status === "Locked"
                ? LockKeyhole
                : Circle;
            return (
              <button
                key={step.id}
                className={
                  "roadmap-stop" + (step.id === next?.id ? " roadmap-next" : "")
                }
                style={{ left: position?.x, top: position?.y }}
                aria-pressed={detail.id === step.id}
                onClick={() => select(step.id)}
              >
                <Icon size={15} aria-hidden="true" />
                <span>
                  {step.name} <small>{step.status}</small>
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="roadmap-inspector" aria-live="polite">
        <div key={detail.id}>
          <Chip tone={detail.done ? "sage" : "blue"}>{detail.status}</Chip>
          <h3>{detail.name}</h3>
          <p>{detail.description}</p>
        </div>
        <div className="stack stack-sm">
          <strong>{detail.hours} study hours</strong>
          <p>
            {detail.needs.length
              ? "Prerequisites · " +
                detail.needs.map((id) => skills[id].name).join(", ")
              : "No prerequisites"}
          </p>
          <p>
            {detail.lesson
              ? "Complete the lesson and pass its knowledge check."
              : "Review the resource and record your practice in the milestone list."}
          </p>
          <External href={detail.source}>Learning resource</External>
          {detail.lesson && detail.status !== "Locked" && (
            <Link
              className="text-link"
              to={"/workspace/learn?skill=" + detail.id}
            >
              Open {detail.name} lesson
            </Link>
          )}
          {example && (
            <Link
              className="text-link"
              to={"/workspace/build?project=" + example.id}
            >
              Apply it in {example.title}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
