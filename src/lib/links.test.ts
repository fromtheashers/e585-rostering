import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanLink, linkLabel } from "./links.ts";

test("keeps an empty box empty", () => {
  assert.equal(cleanLink("  "), "");
});

test("accepts YouTube links, with or without https://", () => {
  assert.equal(cleanLink("https://www.youtube.com/watch?v=abc123"), "https://www.youtube.com/watch?v=abc123");
  assert.equal(cleanLink("youtu.be/abc123?si=x"), "https://youtu.be/abc123?si=x");
});

test("refuses addresses that could run script or aren't web pages", () => {
  assert.equal(cleanLink("javascript:alert(1)"), null);
  assert.equal(cleanLink("data:text/html,hi"), null);
  assert.equal(cleanLink("not a link"), null);
  assert.equal(cleanLink("https://" + "a".repeat(600) + ".com"), null);
});

test("names YouTube links YouTube and others by their site", () => {
  assert.equal(linkLabel("https://www.youtube.com/watch?v=abc"), "YouTube");
  assert.equal(linkLabel("https://m.youtube.com/watch?v=abc"), "YouTube");
  assert.equal(linkLabel("https://music.youtube.com/watch?v=abc"), "YouTube");
  assert.equal(linkLabel("https://youtu.be/abc"), "YouTube");
  assert.equal(linkLabel("https://open.spotify.com/track/1"), "open.spotify.com");
});
