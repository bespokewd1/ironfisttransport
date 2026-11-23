import assert from "node:assert/strict";
import test from "node:test";
import { isPostPublished, parsePublicationDate } from "../src/lib/blog-publication.mjs";

test("December publication begins at exactly 09:00 Edmonton, not midnight UTC", () => {
  const post = { draft: false, date: "2026-12-01T09:00:00-07:00" };
  assert.equal(isPostPublished(post, new Date("2026-12-01T15:59:59.999Z")), false);
  assert.equal(isPostPublished(post, new Date("2026-12-01T16:00:00Z")), true);
});

test("draft or unspecified approval stays private even after its date", () => {
  const now = new Date("2027-01-01T00:00:00Z");
  for (const draft of [true, undefined, "false", null]) {
    assert.equal(isPostPublished({ draft, date: "2026-12-01" }, now), false);
  }
});

test("published November article retains its Edmonton calendar date", () => {
  const date = parsePublicationDate("2026-11-10T00:00:00-07:00");
  assert.equal(date.toLocaleDateString("en-CA", { timeZone: "America/Edmonton" }), "2026-11-10");
  assert.equal(isPostPublished({ date, draft: false }, new Date("2026-11-23T00:00:00Z")), true);
});

test("invalid or timezone-ambiguous timestamps cannot become public", () => {
  const now = new Date("2027-01-01T00:00:00Z");
  for (const date of ["", "2026-12-01T09:00:00", "2026-02-31", "2026-12-01T24:00:00Z", "2026-12-01T09:60:00Z", "2026-12-01T09:00:60Z", new Date(NaN), null]) {
    assert.equal(parsePublicationDate(date), null, String(date));
    assert.equal(isPostPublished({ draft: false, date }, now), false);
  }
});

test("offset timestamps and UTC describe the same instant, including Edmonton summer offset", () => {
  assert.equal(parsePublicationDate("2026-12-01T09:00:00-07:00").toISOString(), "2026-12-01T16:00:00.000Z");
  assert.equal(parsePublicationDate("2026-07-01T09:00:00-06:00").toISOString(), "2026-07-01T15:00:00.000Z");
});
