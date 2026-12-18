/** About page: static content, so it needs no model or controller. */
export function AboutPage() {
  return (
    <div className="container prose">
      <p className="eyebrow eyebrow--accent">About</p>
      <h1>Why TerpFeed exists</h1>
      <p>
        UMD students get updates from at least four places: Canvas for classes, TerpLink for clubs, GroupMe for teams
        and email for everything else. Each one has its own notifications and its own habits, so important updates get
        missed and students end up muting everything.
      </p>
      <p>
        TerpFeed puts those updates in one feed. Students follow the groups they care about. Group admins post once, and
        followers see it in their feed, with important posts highlighted at the top.
      </p>

      <h2>What makes it low-noise</h2>
      <ul>
        <li>
          <strong>You choose what to follow.</strong> Nothing shows up in your feed unless you follow the group.
        </li>
        <li>
          <strong>Important posts are limited.</strong> Admins can mark only two posts per week as Important, so the
          highlight keeps its meaning.
        </li>
        <li>
          <strong>Per-group notification levels.</strong> Set each group to All, Important only or Mute.
        </li>
        <li>
          <strong>Events go to your calendar.</strong> RSVP and add events to Google or Outlook Calendar in one click.
        </li>
      </ul>

      <h2>Who it's for</h2>
      <p>
        <strong>Students</strong> who want one place to see what matters. <strong>Group admins</strong> such as club
        officers, team captains, TAs and professors who need to reach members reliably. <strong>Moderators</strong> who
        verify class admins and review reports.
      </p>

      <h2>About this project</h2>
      <p>
        TerpFeed is a final project for INST630 at the University of Maryland. It is a front-end prototype built with
        React and TypeScript: groups and posts come from sample JSON data, and your account, follows, saved posts and
        RSVPs are stored in your browser with localStorage. Nothing is sent to a server.
      </p>
      <p>
        <a className="btn btn--primary" href="explore.html">
          Browse groups
        </a>
      </p>
    </div>
  );
}
