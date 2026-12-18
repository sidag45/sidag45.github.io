import { useHomeController } from "../../controllers/useHomeController";
import { formatDate, formatTime } from "../format";
import { ClickableCard } from "../components/ClickableCard";

const STEPS = [
  { title: "Verify your UMD email", text: "Only UMD students can join, so every group and post comes from campus." },
  {
    title: "Follow classes, clubs and teams",
    text: "Search by name or course code, like INST630, and follow in one click.",
  },
  {
    title: "Get one low-noise feed",
    text: "Important posts are highlighted. Events go straight to your Google or Outlook calendar.",
  },
];
const PLACES = [
  { name: "Canvas", text: "Class announcements buried under assignments." },
  { name: "TerpLink", text: "Club events most students rarely check." },
  { name: "GroupMe", text: "Team chats where updates get lost in the noise." },
  { name: "Email", text: "Admin notices that sit unread in the inbox." },
];

export function HomePage() {
  const c = useHomeController();
  const ev = c.previewEvent;
  const eventDate = ev ? `${formatDate(ev.eventStart)} · ${formatTime(ev.eventStart)}` : "";

  return (
    <div className="container">
      <section className="hero">
        <div>
          <p className="eyebrow">For UMD students</p>
          <h1>
            Every class, club and team. <span>One feed.</span>
          </h1>
          <p className="hero__lede">
            Stop checking Canvas, TerpLink, GroupMe and email separately. Follow what you care about and see every
            update in one place, with the important ones on top.
          </p>
          <div className="hero__cta">
            {c.loggedIn ? (
              <a className="btn btn--primary" href="feed.html">
                Go to your feed
              </a>
            ) : (
              <a className="btn btn--primary" href="login.html?mode=signup">
                Sign up with your UMD email
              </a>
            )}
            <a className="btn btn--ghost" href="explore.html">
              Browse groups
            </a>
          </div>
          <p className="muted text-sm">Works with @umd.edu and @terpmail.umd.edu addresses.</p>
        </div>

        <div className="hero__preview" aria-label="Example feed">
          <ClickableCard href="post.html?id=p1" className="card post post--important">
            <div className="post__head">
              <span className="group-icon" aria-hidden="true">
                IN
              </span>
              <div>
                <strong>INST711</strong>
                <div className="post__meta">Announcement · 2h ago</div>
              </div>
              <span className="badge badge--accent push-right">Important</span>
            </div>
            <h2 className="post__title">
              <a href="post.html?id=p1">Midterm room changed to HBK 0302</a>
            </h2>
            <p className="post__body">Same time, new room. Bring a pencil and your student ID.</p>
          </ClickableCard>
          <ClickableCard href="post.html?id=p3" className="card post">
            <div className="post__head">
              <span className="group-icon" aria-hidden="true">
                TT
              </span>
              <div>
                <strong>Terp Tennis Club</strong>
                <div className="post__meta">Event · Yesterday</div>
              </div>
            </div>
            <h2 className="post__title">
              <a href="post.html?id=p3">{ev?.title ?? "Tennis Meetup: hit the court"}</a>
            </h2>
            {ev && (
              <div className="post__event">
                <strong>{eventDate}</strong>
                <span className="muted">{ev.location}</span>
              </div>
            )}
          </ClickableCard>
        </div>
      </section>

      <section className="steps" aria-labelledby="how-heading">
        <h2 id="how-heading" className="sr-only">
          How it works
        </h2>
        {STEPS.map((step, i) => (
          <div className="card step" key={step.title}>
            <div className="step__num">{String(i + 1).padStart(2, "0")}</div>
            <h3>{step.title}</h3>
            <p className="muted">{step.text}</p>
          </div>
        ))}
      </section>

      <section className="compare" aria-labelledby="compare-heading">
        <p className="eyebrow eyebrow--accent">The problem</p>
        <h2 id="compare-heading">Four places to check. One you'll actually open.</h2>
        <div className="compare__grid">
          {PLACES.map((p) => (
            <div className="card" key={p.name}>
              <h3>{p.name}</h3>
              <p className="muted">{p.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="cta-band">
        <h2>Ready to clean up your week?</h2>
        {c.loggedIn ? (
          <a className="btn" href="feed.html">
            Open your feed
          </a>
        ) : (
          <a className="btn" href="login.html?mode=signup">
            Create your feed
          </a>
        )}
      </section>
    </div>
  );
}
