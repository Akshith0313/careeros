import { useRef, useState, type FormEvent } from "react";
import { Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { useStudent } from "../app/store";
import { Chip, External, Notice, PageTitle } from "../app/ui";
import {
  actionLabel,
  answerQuestion,
  assistantTopics,
} from "../domain/assistant";
import { opportunities, skills } from "../domain/catalog";
import { nextMove } from "../domain/engine";
import { limit, type AgentAction, type Proposal } from "../domain/model";
import { useSemantic } from "../services/semantic";

const suggestions = [
  "What should I learn next?",
  "I'm confused between AI and web development.",
  "I only have four hours this week.",
  "Help me prepare for this internship.",
];
type Exchange = {
  id: string;
  question: string;
  reply: ReturnType<typeof answerQuestion>;
  proposal?: Proposal;
  mode: string;
};

export function AgentContent({
  compact = false,
  openPage,
  context,
  roleId,
}: {
  compact?: boolean;
  openPage?: () => void;
  context?: string;
  roleId?: string | null;
}) {
  const [state, dispatch] = useStudent();
  const [prompt, setPrompt] = useState("");
  const [history, setHistory] = useState<Exchange[]>([]);
  const [resolved, setResolved] = useState<AgentAction | null>(null);
  const [message, setMessage] = useState("");
  const [local, setLocal] = useState(false);
  const semantic = useSemantic();
  const request = useRef(0);
  const next = nextMove(state);
  const project = state.projects.find((item) =>
    item.steps.some((step) => !step.done),
  );
  const saved =
    opportunities.find((item) => item.id === roleId) ??
    opportunities.find((item) => state.saved.includes(item.id));
  const contextual = context?.endsWith("/discover")
    ? "Which career matches my interests?"
    : context?.endsWith("/build")
      ? project
        ? "What should I build next for " + project.title + "?"
        : "What project can demonstrate my skills?"
      : context?.match(/\/(jobs|prepare|opportunities)$/)
        ? saved
          ? "How can I prepare for " + saved.title + "?"
          : "What should I practice for an internship?"
        : context?.endsWith("/roadmap") || context?.endsWith("/learn")
          ? next.skill
            ? "What should I learn next about " + skills[next.skill].name + "?"
            : "What should I complete next?"
          : undefined;
  const prompts = contextual
    ? [contextual, ...suggestions.slice(0, 3)]
    : suggestions;
  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = prompt.trim();
    if (!question || semantic.loading) return;
    const turn = ++request.current;
    const ranked = local
      ? await semantic.rank(
          question,
          assistantTopics.map((topic) => ({ ...topic })),
        )
      : null;
    if (turn !== request.current) return;
    const top = ranked?.[0];
    const meaning = top && top.score >= 0.25 ? top.id : undefined;
    const reply = answerQuestion(state, question, meaning);
    const id = crypto.randomUUID();
    setHistory((before) =>
      [
        {
          id,
          question,
          reply,
          proposal: reply.action ? { id, action: reply.action } : undefined,
          mode: meaning ? "Local semantic AI" : "Rule-based guidance",
        },
        ...before,
      ].slice(0, 10),
    );
    setPrompt("");
    setMessage("");
    setResolved(null);
  }
  function resolve(proposal: Proposal, confirm: boolean) {
    const result = dispatch({ type: "proposal", proposal, confirm });
    setMessage(result.message);
    setResolved(result.ok && confirm ? proposal.action : null);
  }
  return (
    <div className="stack">
      {compact && (
        <p>
          Ask about your plan, skills or an opportunity.{" "}
          <Link className="text-link" to="/workspace/agent" onClick={openPage}>
            Open AI Career Agent
          </Link>
        </p>
      )}
      <div className="choice-set">
        {prompts.map((item) => (
          <button
            key={item}
            disabled={semantic.loading}
            type="button"
            onClick={() => setPrompt(item)}
          >
            {item}
          </button>
        ))}
      </div>
      <form
        className="panel stack stack-sm"
        onSubmit={(event) => void ask(event)}
      >
        <label className="field">
          Ask a career question
          <textarea
            value={prompt}
            required
            maxLength={limit.prompt}
            rows={3}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="What should I work on this week?"
            disabled={semantic.loading}
          />
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={local}
            onChange={(event) => setLocal(event.target.checked)}
          />{" "}
          Use local semantic AI to match this question
        </label>
        {local && (
          <p className="small">
            The first use downloads a model. Your question and profile stay in
            this browser.
          </p>
        )}
        <div className="inline">
          <button
            className="button button-primary"
            disabled={!prompt.trim() || semantic.loading}
          >
            <Sparkles size={17} aria-hidden="true" />{" "}
            {semantic.loading ? "Matching your question…" : "Ask NEXT"}
          </button>
          {semantic.loading && (
            <button
              type="button"
              className="button button-secondary"
              onClick={() => {
                request.current++;
                semantic.cancel();
              }}
            >
              Cancel matching
            </button>
          )}
        </div>
        {semantic.message && <Notice>{semantic.message}</Notice>}
      </form>
      {message && <Notice>{message}</Notice>}
      {resolved?.type === "resource" && (
        <External href={skills[resolved.skill].source}>
          Open the {skills[resolved.skill].name} resource
        </External>
      )}
      {history.map((item) => (
        <article key={item.id} className="panel panel-blue stack">
          <div className="inline spread">
            <h3>{item.question}</h3>
            <Chip tone="blue">{item.mode}</Chip>
          </div>
          <p>{item.reply.text}</p>
          <Link
            className="text-link"
            to={"/workspace/" + item.reply.link.path}
            onClick={openPage}
          >
            {item.reply.link.label}
          </Link>
          {item.proposal && !state.resolved.includes(item.proposal.id) && (
            <ProposalControls proposal={item.proposal} resolve={resolve} />
          )}
        </article>
      ))}
    </div>
  );
}

function ProposalControls({
  proposal,
  resolve,
}: {
  proposal: Proposal;
  resolve: (proposal: Proposal, confirm: boolean) => void;
}) {
  return (
    <section className="panel stack stack-sm">
      <h3>Suggested action</h3>
      <p>{actionLabel(proposal.action)}</p>
      <div className="inline">
        <button
          className="button button-primary button-small"
          onClick={() => resolve(proposal, true)}
        >
          Confirm action
        </button>
        <button
          className="button button-secondary button-small"
          onClick={() => resolve(proposal, false)}
        >
          Dismiss suggestion
        </button>
      </div>
    </section>
  );
}

export default function Agent() {
  return (
    <>
      <PageTitle
        label="AI Career Agent"
        title="Ask NEXT"
        description="Get a next step grounded in your roadmap, projects and opportunities. Review suggested actions before they change your workspace."
      />
      <AgentContent />
    </>
  );
}
