import { useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useStudent } from "../app/store";
import { Brand, Chip, Notice, PageTitle } from "../app/ui";
import {
  interestLabels,
  interests,
  skillIds,
  skills,
  type CareerId,
  type SkillId,
} from "../domain/catalog";
import { matchCareers, prerequisiteOrder } from "../domain/engine";
import {
  blankState,
  directionOptions,
  educationOptions,
  learningOptions,
  type StudentProfile,
} from "../domain/model";
import "../app/workspace.css";

export default function Onboarding() {
  const [form, setForm] = useState(blankState().profile);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<CareerId | null>(null);
  const [message, setMessage] = useState("");
  const [, dispatch] = useStudent();
  const navigate = useNavigate();
  const recommendations = matchCareers(form).slice(0, 3);
  function field<K extends keyof StudentProfile>(
    key: K,
    value: StudentProfile[K],
  ) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }
  function advance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step < 2) {
      setStep(step + 1);
      return;
    }
    const result = dispatch({
      type: "profile",
      profile: { ...form, career: picked },
      personal: true,
    });
    if (result.ok) void navigate("/workspace");
    else setMessage(result.message);
  }
  return (
    <main className="onboarding">
      <div className="onboarding-header">
        <Brand />
        <Link className="text-link" to="/workspace">
          Explore the demo
        </Link>
      </div>
      <PageTitle
        label={"Career DNA · Step " + (step + 1) + " of 3"}
        title={
          [
            "Let's find your starting point.",
            "Make room for learning.",
            "Your Career Blueprint",
          ][step] ?? "Your Career Blueprint"
        }
        description={
          [
            "Start with what you enjoy. It's fine if you're still deciding.",
            "Tell us what a realistic week looks like for you.",
            "These paths are starting points based on the interests and skills you selected. You can change direction later.",
          ][step]
        }
      />
      <form className="panel stack" onSubmit={advance}>
        {step === 0 && (
          <>
            <label className="field">
              How should we call you?
              <input
                required
                maxLength={70}
                value={form.name}
                onChange={(event) => field("name", event.target.value)}
              />
            </label>
            <label className="field">
              Where are you in your education?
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
            <fieldset>
              <legend>What sounds interesting?</legend>
              <div className="choice-set">
                {interests.map((interest) => (
                  <button
                    type="button"
                    key={interest}
                    aria-pressed={form.interests.includes(interest)}
                    onClick={() =>
                      field(
                        "interests",
                        form.interests.includes(interest)
                          ? form.interests.filter((item) => item !== interest)
                          : [...form.interests, interest],
                      )
                    }
                  >
                    {interestLabels[interest]}
                  </button>
                ))}
              </div>
            </fieldset>
          </>
        )}
        {step === 1 && (
          <>
            <fieldset>
              <legend>Skills you have tried</legend>
              <div className="choice-set">
                {skillIds.map((id: SkillId) => (
                  <button
                    type="button"
                    key={id}
                    aria-pressed={form.skills.includes(id)}
                    onClick={() =>
                      field(
                        "skills",
                        form.skills.includes(id)
                          ? form.skills.filter((item) => item !== id)
                          : [...form.skills, id],
                      )
                    }
                  >
                    {skills[id].name}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="columns">
              <label className="field">
                Hours available each week
                <input
                  type="number"
                  min="1"
                  max="40"
                  required
                  value={form.hours}
                  onChange={(event) =>
                    field("hours", Number(event.target.value))
                  }
                />
              </label>
              <label className="field">
                How do you like to learn?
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
            </div>
            <label className="field">
              One thing you'd like to accomplish
              <input
                value={form.goal}
                maxLength={220}
                onChange={(event) => field("goal", event.target.value)}
                placeholder="For example, build a project I can show"
              />
            </label>
          </>
        )}
        {step === 2 && (
          <fieldset>
            <legend>Pick a direction to try</legend>
            {recommendations.map(({ career, interests: overlap }) => {
              const first = prerequisiteOrder(career.skills).order.find(
                (id) => !form.skills.includes(id),
              );
              return (
                <div key={career.id} className="summary-row">
                  <div>
                    <label className="check">
                      <input
                        type="radio"
                        name="first-direction"
                        checked={picked === career.id}
                        onChange={() => setPicked(career.id)}
                      />
                      <strong>{career.name}</strong>
                    </label>
                    <p>
                      {overlap.length
                        ? "Matches " + overlap.join(", ").toLowerCase() + "."
                        : career.description}
                    </p>
                    {first && (
                      <Chip tone="blue">
                        First action · {skills[first].name}
                      </Chip>
                    )}
                  </div>
                </div>
              );
            })}
            <label className="check">
              <input
                type="radio"
                name="first-direction"
                checked={picked === null}
                onChange={() => setPicked(null)}
              />
              I'm not sure yet
            </label>
            <p>
              Strengths you listed ·{" "}
              {form.skills.map((id) => skills[id].name).join(", ") ||
                "None selected yet."}
            </p>
          </fieldset>
        )}
        {message && <Notice>{message}</Notice>}
        <div className="inline spread">
          {step > 0 && (
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setStep(step - 1)}
            >
              Back
            </button>
          )}
          <button className="button button-primary">
            {step === 0
              ? "Continue"
              : step === 1
                ? "See my blueprint"
                : "Open my workspace"}
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>
      </form>
    </main>
  );
}
