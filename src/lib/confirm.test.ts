import { test } from "node:test";
import assert from "node:assert/strict";
import { allFilled, confirmText, type ConfirmPane } from "./confirm.ts";

const on = (roleName: string, name: string, required = true): ConfirmPane => ({ roleName, required, person: { name } });
const empty = (roleName: string, required = true): ConfirmPane => ({ roleName, required, person: null });

test("ready once every required role has someone", () => {
  assert.equal(allFilled([on("Praise", "Jo"), on("Worship", "Sam")]), true);
});

test("an empty optional role does not hold it back", () => {
  assert.equal(allFilled([on("Praise", "Jo"), empty("Games", false)]), true);
});

test("not ready while a required role is empty", () => {
  assert.equal(allFilled([on("Praise", "Jo"), empty("Worship")]), false);
});

test("an auto-fill pencil-in does not count as filled", () => {
  assert.equal(allFilled([on("Praise", "Jo"), { ...on("Worship", "Sam"), suggested: true }]), false);
});

test("not ready when there are no roles or nobody at all", () => {
  assert.equal(allFilled([]), false);
  assert.equal(allFilled([empty("Games", false)]), false);
});

test("lists who is on each role, skips empty optional roles, and adds songs and the link", () => {
  const text = confirmText({
    date: "Friday 8 January",
    time: "7:30pm",
    panes: [on("Praise", "Jo Tan"), on("Worship", "Sam Lee"), empty("Games", false)],
    songs: [{ title: "Way Maker", songKey: "E" }, { title: "  ", songKey: "" }, { title: "Goodness of God", songKey: "" }],
    link: "https://example.com/m/2027-01-08",
  });
  assert.equal(
    text,
    [
      "Serving on Friday 8 January, 7:30pm",
      "",
      "Praise: Jo Tan",
      "Worship: Sam Lee",
      "",
      "Songs: Way Maker (E), Goodness of God",
      "",
      "Please reply 👍 to confirm your role. If you can't make it, let me know or tap \"I can't make it\" here:",
      "https://example.com/m/2027-01-08",
    ].join("\n"),
  );
});
