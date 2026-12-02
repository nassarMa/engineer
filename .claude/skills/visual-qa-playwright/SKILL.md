---
name: visual-qa-playwright
description: Verify a web UI in a real browser with Playwright — render the page, take screenshots at phone and desktop sizes, read console and network errors, step through animations, and run an ordering or form flow end to end. Use after any UI change, when the user asks "does it look right", "check it on mobile", "test the flow", or "is the animation working", and before claiming a frontend task is done. Covers both the playwright MCP tools for interactive checks and Playwright test files for repeatable ones.
---

# Visual QA with Playwright

Code that compiles is not a UI that works. Before a frontend change is called
done, look at it in a browser the way a person will, and keep the checks that
matter as tests.

## Two ways to drive the browser

| Need | Use | Notes |
|------|-----|-------|
| Look at the page now, click around, screenshot, read console | `playwright` MCP server (`browser_navigate`, `browser_snapshot`, `browser_take_screenshot`, `browser_click`, `browser_type`, `browser_resize`, `browser_console_messages`, `browser_network_requests`, `browser_wait_for`, `browser_evaluate`) | Declared in `.mcp.json`; headless Chromium. Isolated profile, no sign-ins. Never type real credentials. |
| Repeatable check that runs in CI | `@playwright/test` spec files in the target repo | Pass `--trace off` unless debugging; `--trace on` for one failing test. In this cloud container Chromium is pre-installed; do not run `playwright install`. |

Start the app first (`run` skill or the repo's dev command), wait for the port,
then test against `http://localhost:<port>`. For a deployed preview, use its
URL; protected previews redirect to a login and cannot be tested from here.

## Run it

1. **Baseline.** Open the page, take a screenshot at the primary viewport,
   and read `browser_console_messages`. Fix errors and warnings that come from
   the app before judging the design; hydration mismatches and 404 assets are
   bugs, not noise.
2. **Three sizes minimum.** Resize to a phone (390 by 844), a tablet (820 by
   1180) and a desktop (1440 by 900) and screenshot each. Phone first: most
   visitors to a storefront are on one. Look for overflow, clipped text, tiny
   tap targets, stacked elements that should be side by side, and sticky bars
   covering content.
3. **Read the page as a tree.** `browser_snapshot` returns the accessibility
   tree. Headings in order, buttons that are buttons, images with alt text,
   form fields with labels. If a control has no name in the tree, a screen
   reader cannot use it either.
4. **Walk the main flow.** For a storefront: open a category, open a product,
   choose options, change quantity, add to cart, open the cart, edit a line,
   reach the checkout, and inspect the generated action (the WhatsApp `href`,
   the submitted payload) without sending anything. Screenshot each state and
   compare totals against a hand calculation.
5. **Check motion.** See the section below.
6. **Keyboard pass.** Tab from the top: a visible focus ring on every control,
   logical order, Escape closes dialogs and drawers, Enter and Space activate.
   `browser_press_key` drives it.
7. **Reduced motion and dark scheme.** `browser_emulate_media` with
   `reducedMotion: "reduce"` and each `colorScheme`; the page must still work
   and still read.
8. **Record what mattered.** Turn the checks that found or would catch a real
   bug into a spec file; leave the rest as a note in the report with the
   screenshots.

## Checking animations

Animations fail in ways a static screenshot hides: elements stuck at opacity 0,
ScrollTrigger pins that never release, entrance animations that replay on every
route change, jank on mobile.

- **End state first.** Wait for the entrance to finish (`browser_wait_for` with
  a time or a text), then screenshot. Everything that should be visible is
  visible, at full opacity, in its final position.
- **Frames.** For a timeline, screenshot at two or three points (right after
  load, mid-way, end) to confirm the order of entrances matches the design.
- **Scroll stories.** Scroll in steps with `browser_evaluate` (`window.scrollTo`
  or `scrollBy`), screenshot at each step, and confirm pinned sections pin and
  release where intended and the page's final height is right (no dead space
  left by a pin). After a resize, confirm the triggers refreshed.
- **State introspection.** With GSAP, `browser_evaluate` can read
  `gsap.globalTimeline.getChildren().length` and
  `ScrollTrigger.getAll().length` before and after a client-side navigation.
  Growing counts mean missing cleanup (see `gsap-react`).
- **Reduced motion.** Under `reducedMotion: "reduce"`, content appears without
  movement and nothing waits on an animation to become visible.
- **Performance smoke.** On the phone viewport, check that animated
  properties are transforms and opacity (`gsap-performance`), that no
  long-running `transition-all` is attached to large elements, and that the
  page does not layout-thrash during scroll (`browser_console_messages` with
  performance warnings, or a short trace in a spec).
- **Hydration.** Animated elements rendered on the server must not flash
  their final state before the entrance begins. Screenshot immediately after
  navigation; if the final state is visible for a frame, set the initial
  state in CSS or render with the hidden state.

## Writing the spec

Keep specs few, fast and about behavior:

```ts
import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test("builds a WhatsApp order from a customized burger", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Burgers" }).click();
  await page.getByRole("link", { name: "Smash Classic" }).click();
  await page.getByRole("radio", { name: /double/i }).check();
  await page.getByRole("checkbox", { name: /bacon/i }).check();
  await page.getByRole("button", { name: /add to order/i }).click();
  await expect(page.getByRole("status")).toContainText("1 item");
  await page.getByRole("link", { name: /review order/i }).click();
  const href = await page.getByRole("link", { name: /send on whatsapp/i }).getAttribute("href");
  const message = decodeURIComponent(new URL(href!).searchParams.get("text")!);
  expect(message).toContain("1 x Smash Classic (Double, Bacon)");
  expect(message).toMatch(/Total: .*14\.50/);
});
```

- Query by role and name, not by CSS class; it tests accessibility for free.
- Assert the generated artifact (href, payload), never follow a link to a
  third party.
- Visual regression (`toHaveScreenshot`) only for a few stable screens, with a
  fixed viewport, fonts loaded, animations disabled (`animations: "disabled"`),
  and a small tolerance; otherwise it flakes.
- One `test.describe` per flow, under a minute total. Long suites go unrun.

## Report

Lead with what is broken, then what you checked and at which sizes, with the
screenshot paths. "Looks fine" without a screenshot is not a result. If
something could not be verified (protected preview, missing data), say so.

## Checklist

- [ ] No console errors or failed requests from the app itself
- [ ] Screenshots at phone, tablet and desktop, phone first
- [ ] Accessibility tree has named controls, ordered headings, labeled fields, alt text
- [ ] Main flow walked end to end; totals and generated hand-off checked against a hand calculation
- [ ] Entrance animations reach their end state; scroll stories pin and release correctly; counts of tweens and triggers do not grow across navigations
- [ ] Keyboard pass and reduced-motion pass done
- [ ] The checks that found bugs are now spec files with `--trace off`

## See also

- `browser-testing-with-devtools` for profiling with Chrome DevTools when that server is configured.
- `test-driven-development` and `.claude/references/testing-patterns.md` for test structure.
- `gsap-react`, `gsap-scrolltrigger`, `gsap-performance` for the animation rules being checked.
- `web-design-guidelines` for a code-level UI review to pair with the browser pass.
