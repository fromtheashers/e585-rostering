"use client";

import { greetingFor, myRoles } from "@/lib/roster";
import { useSaver } from "./optimistic";
import { PushNumber } from "./motion";
import { dropKey, openCount, takeKey, type PaneData } from "./ui";

/*
 * Counts that sit beside things you can tap. A tap changes the panes or the
 * Friday rows at once, so these read the same pending saves and change with them,
 * instead of waiting for the server's copy of the page.
 */

type Who = NonNullable<PaneData["person"]>;

/** The home heading: "Asher, 2 slots are open this Friday." */
export function LiveGreeting({ me, panes, meetingId, when }: { me: Who; panes: PaneData[]; meetingId: number; when: string }) {
  const { pending } = useSaver();
  const live = panes.map((p): PaneData => {
    if (pending.has(takeKey(meetingId, p.roleId))) return { ...p, person: me, suggested: false };
    if (pending.has(dropKey(meetingId, p.roleId))) return { ...p, person: null, suggested: false };
    return p;
  });
  return <>{greetingFor({ me, mine: myRoles(live, me.id), open: openCount(live), when })}</>;
}

/** A month's "2 meetings", counting Fridays that are being added or called off right now. */
export function MonthCount({ fridays, meetingDates }: { fridays: string[]; meetingDates: string[] }) {
  const { pending } = useSaver();
  const count = fridays.filter((d) => meetingDates.includes(d) !== pending.has(`meeting:${d}`)).length;
  if (count === 0) return <>No meetings</>;
  return (
    <>
      <PushNumber value={count} /> {count === 1 ? "meeting" : "meetings"}
    </>
  );
}
