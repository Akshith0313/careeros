import { careerIds, careers, opportunities, skills } from "./catalog";
import {
  alignment,
  extractSkills,
  getOpportunity,
  matchCareers,
  nextMove,
  skillStatus,
} from "./engine";
import {
  limit,
  weeklyHours,
  type AgentAction,
  type StudentState,
} from "./model";

export const assistantTopics = [
  {
    id: "learn",
    text: "What should I learn next? Which skills am I missing? Add a milestone to my roadmap or suggest a learning resource.",
  },
  {
    id: "compare",
    text: "Compare two careers. I am unsure about AI engineering or web development. Help me pick a direction.",
  },
  {
    id: "interests",
    text: "Which career matches my interests? Find a career direction based on what I enjoy and my existing skills.",
  },
  {
    id: "build",
    text: "What can I build with my skills? Create a project or find an idea for practical evidence.",
  },
  {
    id: "prepare",
    text: "Get ready for an internship job application interview. Create a preparation checklist for a saved role.",
  },
  {
    id: "evidence",
    text: "Does my project demonstrate my abilities? Improve my resume, portfolio, professional identity or bio.",
  },
  {
    id: "save",
    text: "Save an opportunity, hackathon, workshop or competition that fits my current interests.",
  },
] as const;
type Topic = (typeof assistantTopics)[number]["id"];
type Reply = {
  text: string;
  link: { label: string; path: string };
  action?: AgentAction;
};
const words: { topic: Topic; expression: RegExp }[] = [
  {
    topic: "interests",
    expression:
      /\b(?:matches?|fits?|based on)\b.*\b(?:my interests|what i enjoy)\b/i,
  },
  {
    topic: "compare",
    expression:
      /\b(compare|deciding|confused|direction|paths?)\b|\b(?:ai|web)\b.*\b(?:ai|web)\b/i,
  },
  {
    topic: "evidence",
    expression:
      /\b(evidence|demonstrates?|proof|portfolio|r[ée]sum[ée]|bio)\b/i,
  },
  {
    topic: "save",
    expression: /\b(save|hackathon|competition|workshop|scholarship)\b/i,
  },
  {
    topic: "prepare",
    expression:
      /\b(internship|interview|job|role|prepare|preparation|application)\b/i,
  },
  { topic: "build", expression: /\b(build|project|make|create)\b/i },
];

export function answerQuestion(
  state: StudentState,
  input: string,
  meaning?: string,
): Reply {
  const prompt = input
    .trim()
    .slice(0, limit.prompt)
    .normalize("NFKD")
    .replace(/\p{M}/gu, "");
  const budget =
    /\b(\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten)\s*(?:hours?|hrs?)\b/i.exec(
      prompt,
    );
  if (budget?.[1]) {
    const numberWords = [
      "one",
      "two",
      "three",
      "four",
      "five",
      "six",
      "seven",
      "eight",
      "nine",
      "ten",
    ];
    const hours = numberWords.includes(budget[1].toLowerCase())
      ? numberWords.indexOf(budget[1].toLowerCase()) + 1
      : Number(budget[1]);
    if (!weeklyHours.safeParse(hours).success)
      return {
        text: "Choose a whole number from 1 to 40 hours per week.",
        link: { label: "Roadmap", path: "roadmap" },
      };
    return {
      text:
        "Your current plan uses " +
        state.profile.hours +
        " hours per week. I can recalculate the schedule using " +
        hours +
        " hours per week.",
      link: { label: "Roadmap", path: "roadmap" },
      action: { type: "hours", hours },
    };
  }
  const topic =
    assistantTopics.find((item) => item.id === meaning)?.id ??
    words.find((item) => item.expression.test(prompt))?.topic ??
    "learn";
  const path = careers[state.profile.career ?? "ai"];
  const move = nextMove(state);
  switch (topic) {
    case "interests": {
      const match = matchCareers(state.profile).find(
        (item) => item.interests.length || item.overlap.length,
      );
      if (!match)
        return {
          text: "Choose a few interests in your profile to get a starting point for career exploration.",
          link: { label: "Update interests", path: "settings" },
        };
      const reasons = [
        match.interests.length
          ? "your interests in " + match.interests.join(", ")
          : "",
        match.overlap.length
          ? "your experience with " +
            match.overlap.map((id) => skills[id].name).join(", ")
          : "",
      ]
        .filter(Boolean)
        .join(" and ");
      return {
        text:
          match.career.name +
          " lines up with " +
          reasons +
          ". Compare its day-to-day work and starter project in Discover.",
        link: {
          label: "Explore " + match.career.name,
          path: "discover?career=" + match.career.id,
        },
      };
    }
    case "compare": {
      const first = path;
      const named = careerIds
        .map((id) => careers[id])
        .find(
          (item) =>
            item.id !== first.id &&
            (prompt.toLowerCase().includes(item.name.toLowerCase()) ||
              (item.id === "web" && /\bweb\b/i.test(prompt))),
        );
      const second = named ?? careers[first.id === "web" ? "ai" : "web"];
      const common = first.skills
        .filter((id) => second.skills.includes(id))
        .map((id) => skills[id].name)
        .join(", ");
      return {
        text:
          first.name +
          " · " +
          first.description +
          " " +
          second.name +
          " · " +
          second.description +
          (common ? " They share " + common + "." : "") +
          " Future Lab estimates the workload using your " +
          state.profile.hours +
          " weekly hours.",
        link: { label: "Compare in Future Lab", path: "future" },
      };
    }
    case "evidence": {
      const entry = state.evidence.at(-1);
      if (!entry)
        return {
          text: "There are no project artifacts in your evidence ledger yet. Add a link to work you can describe. Use a short résumé bullet that explains what you made and how you tested it.",
          link: { label: "Build & Showcase", path: "build" },
        };
      return {
        text:
          "Your artifact “" +
          entry.label +
          "” supports " +
          skills[entry.skill].name +
          ". In your résumé, explain one decision you made and what the artifact shows. Its current profile status is " +
          skillStatus(state, entry.skill).toLowerCase() +
          ".",
        link: { label: "Professional Identity", path: "identity" },
      };
    }
    case "save": {
      const opportunity = opportunities.find(
        (item) =>
          !state.saved.includes(item.id) &&
          item.kind !== "Internship" &&
          item.kind !== "Job" &&
          item.required.some((id) => path.skills.includes(id)),
      );
      if (!opportunity)
        return {
          text: "Explore the radar for more opportunities related to your interests.",
          link: { label: "Opportunity Radar", path: "opportunities" },
        };
      return {
        text:
          "The fictional " +
          opportunity.kind.toLowerCase() +
          " “" +
          opportunity.title +
          "” uses " +
          opportunity.required
            .filter((id) => path.skills.includes(id))
            .map((id) => skills[id].name)
            .join(", ") +
          ", which appears in your career plan.",
        link: { label: "Opportunity Radar", path: "opportunities" },
        action: { type: "save", opportunity: opportunity.id },
      };
    }
    case "prepare": {
      const normalized = prompt.toLowerCase();
      const role =
        opportunities.find((item) =>
          normalized.includes(
            item.title.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase(),
          ),
        ) ??
        state.saved
          .map(getOpportunity)
          .find(
            (item) =>
              item && (item.kind === "Internship" || item.kind === "Job"),
          ) ??
        getOpportunity("ai-intern");
      if (!role)
        return {
          text: "Paste a role description and compare it with your workspace.",
          link: { label: "Analyze a description", path: "prepare" },
        };
      const gaps = alignment(state, role.required);
      const missing = [...gaps.developing, ...gaps.missing].map(
        (id) => skills[id].name,
      );
      return {
        text:
          "For the fictional " +
          role.title +
          " role, " +
          (missing.length
            ? "plan to build evidence for " + missing.join(", ") + "."
            : "you have learning or evidence for all listed skills. Prepare a concise example of your work."),
        link: { label: "Open preparation", path: "prepare?role=" + role.id },
        action: { type: "prepare", opportunity: role.id },
      };
    }
    case "build": {
      const project = state.projects.find((item) =>
        item.steps.some((step) => !step.done),
      );
      if (project && !/\b(new|create)\b/i.test(prompt))
        return {
          text:
            "Your project “" +
            project.title +
            "” is active. Its next step is to " +
            (project.steps.find((step) => !step.done)?.label.toLowerCase() ??
              "document the result") +
            ".",
          link: { label: "Open project studio", path: "build" },
        };
      const projectSkills = path.skills.slice(0, 2);
      return {
        text:
          "Try “" +
          path.project +
          "”. It gives you a way to practice " +
          projectSkills.map((id) => skills[id].name).join(" and ") +
          ". Begin by defining a small problem and a test for success.",
        link: { label: "Open project studio", path: "build" },
        action: {
          type: "project",
          project: {
            title: path.project,
            description:
              "Build a small prototype for students and document what you tested.",
            skills: projectSkills,
          },
        },
      };
    }
    default: {
      const id = extractSkills(prompt)[0] ?? move.skill;
      const action = id
        ? {
            type: /\b(add|milestone)\b/i.test(prompt)
              ? ("milestone" as const)
              : ("resource" as const),
            skill: id,
          }
        : undefined;
      return {
        text:
          move.title +
          ". " +
          move.reason +
          " Allow about " +
          move.hours +
          " hours. " +
          move.criteria,
        link: { label: "Open recommended step", path: move.href },
        action,
      };
    }
  }
}

export function actionLabel(action: AgentAction) {
  switch (action.type) {
    case "hours":
      return "Set " + action.hours + " study hours per week";
    case "project":
      return "Create " + action.project.title;
    case "save":
      return (
        "Save " + (getOpportunity(action.opportunity)?.title ?? "opportunity")
      );
    case "prepare":
      return (
        "Add a preparation plan for " +
        (getOpportunity(action.opportunity)?.title ?? "this role")
      );
    case "milestone":
      return "Add " + skills[action.skill].name + " to your roadmap";
    case "resource":
      return "Accept the " + skills[action.skill].name + " resource";
  }
}
