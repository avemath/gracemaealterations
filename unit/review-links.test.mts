// The two Google links under the testimonials: each appears only once its
// Site Settings link is filled in, and never with stars or review text.
// Run with `npm run test:unit`.
import { test } from "node:test";
import assert from "node:assert/strict";
import React, { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// tsx compiles JSX the classic way (React.createElement); Next doesn't need this.
(globalThis as { React?: typeof React }).React = React;
const { default: ReviewLinks } = await import("../src/components/ui/ReviewLinks");
const text = { reviewsReadOnGoogle: "Read reviews on Google", reviewsLeave: "Leave a review" };
const render = (props: { businessUrl?: string; reviewUrl?: string }) =>
  renderToStaticMarkup(createElement(ReviewLinks, { ...props, text }));

const PROFILE = "https://g.page/r/example";
const REVIEW = "https://g.page/r/example/review";

test("nothing at all until a Google link is set", () => {
  assert.equal(render({}), "");
  assert.equal(render({ businessUrl: "", reviewUrl: "" }), "");
});

test("the profile link reads reviews, the review link leaves one", () => {
  const both = render({ businessUrl: PROFILE, reviewUrl: REVIEW });
  assert.match(both, new RegExp(`href="${PROFILE}"[^>]*>Read reviews on Google`));
  assert.match(both, new RegExp(`href="${REVIEW}"[^>]*>Leave a review`));
  assert.match(both, /rel="noopener noreferrer"/);
});

test("each link stands on its own", () => {
  const onlyProfile = render({ businessUrl: PROFILE });
  assert.match(onlyProfile, /Read reviews on Google/);
  assert.doesNotMatch(onlyProfile, /Leave a review/);
  const onlyReview = render({ reviewUrl: REVIEW });
  assert.match(onlyReview, /Leave a review/);
  assert.doesNotMatch(onlyReview, /Read reviews on Google/);
});

test("no stars, ratings or review markup", () => {
  const html = render({ businessUrl: PROFILE, reviewUrl: REVIEW });
  assert.doesNotMatch(html, /★|☆|rating|itemprop|schema\.org/i);
});
