/**
 * The confirmation message an admin sends once a Friday is fully rostered.
 * Kept free of app imports so it can be tested with plain node.
 */

export interface ConfirmPane {
  roleName: string;
  required: boolean;
  person: { name: string } | null;
  suggested?: boolean;
}

export interface ConfirmSong {
  title: string;
  songKey: string;
}

/** A pane counts as filled only when a real person is on it, not an auto-fill pencil-in. */
const filled = (p: ConfirmPane) => Boolean(p.person) && !p.suggested;

/** Every required role has someone confirmed. Optional roles (like Games) never hold it back. */
export function allFilled(panes: ConfirmPane[]): boolean {
  return panes.length > 0 && panes.filter((p) => p.required).every(filled) && panes.some(filled);
}

/** Plain text for the group chat, asking everyone on the roster to confirm. */
export function confirmText(opts: { date: string; time: string; panes: ConfirmPane[]; songs: ConfirmSong[]; link: string }): string {
  const lines = [`Serving on ${opts.date}${opts.time ? `, ${opts.time}` : ""}`, ""];
  for (const p of opts.panes) {
    if (filled(p)) lines.push(`${p.roleName}: ${p.person!.name}`);
  }
  const set = opts.songs.filter((s) => s.title.trim());
  if (set.length) {
    lines.push("", `Songs: ${set.map((s) => (s.songKey ? `${s.title} (${s.songKey})` : s.title)).join(", ")}`);
  }
  lines.push("", "Please reply 👍 to confirm your role. If you can't make it, let me know or tap \"I can't make it\" here:", opts.link);
  return lines.join("\n");
}
