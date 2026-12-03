import { useRef, useState, type KeyboardEvent } from "react";
import { ChevronRight, Search } from "lucide-react";
import { Link } from "react-router-dom";
import {
  careerIds,
  careers,
  lessons,
  opportunities,
  skillIds,
  skills,
} from "../domain/catalog";
import { nextMove } from "../domain/engine";
import { useStudent } from "./store";
import { Modal } from "./ui";

type Item = {
  label: string;
  path: string;
  keywords?: string;
  action?: () => void;
};
export function CommandPalette({
  modules,
  close,
  ask,
}: {
  modules: Item[];
  close: () => void;
  ask: () => void;
}) {
  const [state] = useStudent();
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const move = nextMove(state);
  const groups: { name: string; items: Item[] }[] = [
    {
      name: "Quick actions",
      items: [
        {
          label: "Ask NEXT",
          path: "agent",
          keywords: "AI assistant",
          action: ask,
        },
        {
          label: move.title,
          path: move.href,
          keywords: "next step recommended",
        },
        {
          label: "New project",
          path: "build?create=1",
          keywords: "create build",
        },
      ],
    },
    { name: "Modules", items: modules },
    {
      name: "Careers",
      items: careerIds.map((id) => ({
        label: careers[id].name,
        path: "discover?career=" + id,
        keywords: careers[id].interests.join(" "),
      })),
    },
    {
      name: "Lessons",
      items: lessons.map((lesson) => ({
        label: lesson.title,
        path: "learn?skill=" + lesson.id,
        keywords: skills[lesson.id].name,
      })),
    },
    {
      name: "Skills",
      items: skillIds.map((id) => ({
        label: skills[id].name,
        path: "twin?skill=" + id,
        keywords: skills[id].aliases.join(" "),
      })),
    },
    {
      name: "Projects",
      items: state.projects.map((project) => ({
        label: project.title,
        path: "build?project=" + project.id,
        keywords: "project",
      })),
    },
    {
      name: "Saved opportunities",
      items: opportunities
        .filter((item) => state.saved.includes(item.id))
        .map((item) => ({
          label: item.title,
          path: "prepare?role=" + item.id,
          keywords: item.host + " " + item.kind,
        })),
    },
  ];
  const words = query.trim().toLowerCase().split(/\s+/);
  const visible = groups
    .map(({ name, items }) => ({
      name,
      items: items
        .filter((item) =>
          words.every((word) =>
            (item.label + " " + (item.keywords ?? ""))
              .toLowerCase()
              .includes(word),
          ),
        )
        .slice(0, query.trim() ? 8 : name === "Modules" ? 5 : 3),
    }))
    .filter((group) => group.items.length);
  function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
    const items = Array.from(
      results.current?.querySelectorAll<HTMLElement>("[data-command]") ?? [],
    );
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (
      items.length &&
      (event.key === "ArrowDown" || event.key === "ArrowUp")
    ) {
      event.preventDefault();
      if (event.key === "ArrowUp" && index === 0) input.current?.focus();
      else
        items[
          index < 0 && event.key === "ArrowUp"
            ? items.length - 1
            : Math.min(
                items.length - 1,
                index + (event.key === "ArrowDown" ? 1 : -1),
              )
        ]?.focus();
    }
    if (
      event.key === "Enter" &&
      event.target === input.current &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      items[0]?.click();
    }
  }
  return (
    <Modal
      title="Search workspace"
      close={close}
      variant="palette"
      initialFocus={input}
    >
      <div onKeyDown={moveFocus}>
        <label className="field palette-field">
          <span>
            <Search size={15} aria-hidden="true" /> Search modules
          </span>
          <input
            ref={input}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Careers, skills, projects, or actions"
          />
        </label>
        <div className="palette-results" ref={results}>
          {visible.map(({ name, items }) => (
            <section key={name}>
              <h3>{name}</h3>
              <ul className="search-results">
                {items.map((item) => (
                  <li key={item.path + item.label}>
                    {item.action ? (
                      <button
                        className="command-button"
                        data-command
                        onClick={item.action}
                      >
                        {item.label}
                        <ChevronRight size={15} aria-hidden="true" />
                      </button>
                    ) : (
                      <Link
                        data-command
                        to={"/workspace" + (item.path ? "/" + item.path : "")}
                        onClick={close}
                      >
                        {item.label}
                        <ChevronRight size={15} aria-hidden="true" />
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {!visible.length && (
            <p role="status">
              No matches. Try a career, skill, or project name.
            </p>
          )}
        </div>
        <p className="palette-hint">
          Use the arrow keys to move, Enter to open, or Escape to close.
        </p>
      </div>
    </Modal>
  );
}
