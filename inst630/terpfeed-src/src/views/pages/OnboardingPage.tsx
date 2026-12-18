import { useOnboardingController } from "../../controllers/useOnboardingController";
import { GroupIcon, JoinButton, LoadError, Loading } from "../components/common";
import { Combobox } from "../components/Combobox";
import { ClickableCard } from "../components/ClickableCard";

export function OnboardingPage() {
  const c = useOnboardingController();
  if (c.hidden) return null;

  return (
    <div className="container onboard">
      <p className="eyebrow">Step {c.step} of 2</p>
      <div className={`progress ${c.step === 2 ? "progress--full" : ""}`} aria-hidden="true">
        <span />
      </div>

      <section hidden={c.step !== 1}>
        {c.step === 1 && <h1 className="title-lg">What do you want to follow?</h1>}
        <p className="muted">
          Add your Spring 2027 classes, then pick sports and interests. We'll suggest groups to follow next.
        </p>
        {c.status === "error" ? (
          <LoadError />
        ) : c.status !== "ready" ? (
          <Loading what="choices" />
        ) : (
          c.sections.map((s) => (
            <section className="interest-group" aria-labelledby={`h-${s.key}`} key={s.key}>
              <p className="eyebrow" id={`h-${s.key}`}>
                {s.title}
              </p>
              <p className="field__hint section-hint">{s.hint}</p>
              <Combobox
                id={s.key}
                label={s.title}
                placeholder={s.placeholder}
                showToggle={s.showToggle}
                closeOnChoose={s.closeOnChoose}
                search={(q) => c.search(s.key, q)}
                isSelected={(v) => c.isSelected(s.key, v)}
                onChoose={(v) => c.choose(s.key, v)}
              />
              <div className="chips" role="group" aria-label={`Selected ${s.title.toLowerCase()}`}>
                {s.chips.length ? (
                  s.chips.map((chip) => (
                    <button
                      key={chip.value}
                      type="button"
                      className={`chip ${chip.removable ? "chip--removable" : ""}`}
                      aria-pressed={chip.pressed}
                      aria-label={chip.removable ? `Remove ${chip.label}` : undefined}
                      title={chip.title}
                      onClick={() => c.toggleChip(s.key, chip.value)}
                    >
                      {chip.label}
                      {chip.removable && <span aria-hidden="true"> ×</span>}
                    </button>
                  ))
                ) : (
                  <span className="muted text-sm">{s.emptyText}</span>
                )}
              </div>
            </section>
          ))
        )}
      </section>

      <section hidden={c.step !== 2}>
        {c.step === 2 && <h1 className="title-lg">Suggested groups</h1>}
        <p className="muted">Based on what you picked. Follow as many as you like; you can change this anytime.</p>
        <div className="group-grid">
          {c.suggestions.map(({ group: g, membership }) => (
            <ClickableCard href={`group.html?id=${g.id}`} className="card group-card" key={g.id}>
              <div className="suggest-head">
                <GroupIcon group={g} />
                <div>
                  <a className="group-title group-title--link" href={`group.html?id=${g.id}`}>
                    {g.name}
                  </a>
                  <div className="post__meta">
                    {g.category} · {g.followers} followers
                  </div>
                </div>
              </div>
              <p className="group-card__desc">{g.description}</p>
              <div>
                <JoinButton group={g} status={membership} onToggle={() => c.toggleMembership(g)} />
              </div>
            </ClickableCard>
          ))}
        </div>
      </section>

      <div className="onboard__footer">
        <button className="btn btn--ghost" hidden={c.step === 1} onClick={c.back}>
          Back
        </button>
        <span className="muted" aria-live="polite">
          {c.countLabel}
        </span>
        <button className="btn btn--primary" onClick={c.next}>
          {c.step === 1 ? "Continue" : "Go to my feed"}
        </button>
      </div>
    </div>
  );
}
