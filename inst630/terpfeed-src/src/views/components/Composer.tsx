import { useComposer } from "../../controllers/useComposer";
import { initials } from "../format";

/** "Create post": on the feed you choose a group; on a group page it posts there. */
export function Composer({ groupId }: { groupId?: string }) {
  const c = useComposer(groupId);
  if (!c.show) return null;
  const id = groupId ? `composer-${groupId}` : "composer-feed";

  if (!c.open) {
    return (
      <button className="card composer composer--closed" onClick={() => c.setOpen(true)} aria-label="Create post">
        <span className="avatar" aria-hidden="true">
          {initials(c.userName)}
        </span>
        <span className="composer__prompt">Share an update with one of your groups…</span>
        <span className="btn btn--primary btn--sm" aria-hidden="true">
          Create post
        </span>
      </button>
    );
  }

  return (
    <form
      className="card composer"
      noValidate
      aria-labelledby={`${id}-h`}
      onSubmit={(e) => {
        e.preventDefault();
        c.publish();
      }}
    >
      <h2 id={`${id}-h`} className="composer__h">
        {c.fixed && c.group ? `Post to ${c.group.name}` : "Create post"}
      </h2>

      {!c.fixed && (
        <div className="field">
          <label htmlFor={`${id}-group`}>Post to</label>
          <select id={`${id}-group`} value={c.draft.groupId} onChange={(e) => c.change("groupId", e.target.value)}>
            {c.groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
                {c.isAdminOf(g.id) ? " (admin)" : ""}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="field">
        <label htmlFor={`${id}-title`}>Title</label>
        <input
          id={`${id}-title`}
          value={c.draft.title}
          maxLength={120}
          onChange={(e) => c.change("title", e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor={`${id}-body`}>Message</label>
        <textarea id={`${id}-body`} rows={3} value={c.draft.body} onChange={(e) => c.change("body", e.target.value)} />
      </div>
      {c.isAdmin && (
        <label className="check">
          <input
            type="checkbox"
            checked={c.draft.important}
            disabled={c.importantLeft === 0}
            onChange={(e) => c.change("important", e.target.checked)}
          />
          Mark as Important
          <span className="muted">
            {" "}
            ({c.importantLeft} of {c.importantPerWeek} left this week)
          </span>
        </label>
      )}
      <div className="field__error" role="alert">
        {c.error}
      </div>
      <div className="form-actions">
        {!c.fixed && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => c.setOpen(false)}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn--primary btn--sm">
          Post
        </button>
      </div>
    </form>
  );
}
