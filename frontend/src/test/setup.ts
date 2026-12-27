import "@testing-library/jest-dom/vitest";
import { afterEach, vi } from "vitest";
import { cleanup, configure, getConfig } from "@testing-library/react";
import { settled } from "@eifi1/ui-kit/testing/react";
import { configureMockApi, stubJsdomGaps, watchActWarnings } from "@eifi1/ui-kit/testing";

/**
 * The end of every test, in this order: what is still on its way lands inside
 * act(), the page is unmounted, and the document is put back.
 *
 * A test that asserts and returns does not stop the page. A mocked request
 * answers a few microtasks later, TanStack Query hands it on one
 * `setTimeout(0)` after that, and an answer may start another request (the
 * defaults, then a build's figures). Each such update after the last `await`
 * lands outside act(), and React says so on the console — in tests that all
 * pass. Local runs never show it, because vitest prints a passing test's
 * console only on CI.
 *
 * So the teardown waits, inside act(), until the DOM has been still for two
 * turns of the event loop (`settled`, at most twenty turns), and only then
 * unmounts. That covers what a test never looked at after its last assertion. An update
 * *between* an action and an assertion is the test's own to wait for, with a
 * `findBy*` or `waitFor`, and `failOnActWarnings` below holds every test to it.
 *
 * Under fake timers a `setTimeout` would never fire, so the teardown unmounts
 * at once there. It runs before a test file's own `afterEach`
 * (`sequence.hooks: "list"` in `vite.config.ts`), so a file that resets a store
 * or restores its mocks does it to an unmounted page.
 */
afterEach(async () => {
  if (!vi.isFakeTimers()) await settled();
  cleanup();
  // A test that reads the page at a text size sets the attribute before it
  // renders; putting it back is here, after the unmount, because removing it
  // while the page is mounted re-renders every component that reads the size,
  // and each of those re-renders warns outside act().
  document.documentElement.removeAttribute("data-text-size");
});

/**
 * An update outside act() fails the test it happened in (`failOnActWarnings`,
 * the kit's `watchActWarnings` since 0.67, which took it from here).
 *
 * React's warning is only a line on the console, and a passing test's console
 * is printed on CI alone, so such warnings go unread. Each is a test reading a
 * page that had not finished updating: harmless after its last assertion,
 * which the teardown above now absorbs, and a race before one. So the warning
 * is collected here and the test fails on it, naming the component.
 *
 * The fix is in the test, never here: wait for what the update shows
 * (`findBy*`, `waitFor`), click through Testing Library rather than the DOM's
 * own `.click()`, call `settled()` before checking that something is absent,
 * and reset a store in a file-level `afterEach`, which runs after the unmount.
 */
const actWarnings = watchActWarnings();
afterEach(function failOnActWarnings() {
  actWarnings.assertNone();
});

// How long a `findBy*` waits before giving up. **This is not `testTimeout`**:
// `vite.config.ts` gives a test thirty seconds, but every async query in it
// would still give up after Testing Library's own default second, and a test
// allowed thirty seconds whose first `findByText` fails at one is a test with
// a one-second budget.
//
// The symptom is the shape a flake takes: a full run under v8 coverage fails
// two or three files, a different two or three each time, and every one of
// them passes on its own in well under a second. What decides it is which
// worker happens to be competing for a core. A `findBy` inside a heavy page's
// test waits against exactly that contention; one second and five were both
// tried and both flaked, on a different file each run, and ten holds.
//
// It stays well under the thirty-second test budget on purpose. A query that
// will *never* resolve should fail as a query, with the DOM printed and the
// text it was looking for named, rather than as a bare test timeout that says
// only that the file ran out of clock.
configure({ asyncUtilTimeout: 10_000 });

// A `findBy*` or `waitFor` asks again at every change of the page, and each time
// the element is still missing Testing Library prints the whole document into an
// error it then throws away: a seventh of a page test's time (2026-12-26). While it
// waits the error is its message alone. Nothing is lost: when the wait gives up,
// Testing Library asks here once more, outside the wait, and that error has the DOM.
const withDocument = getConfig().getElementError;
configure({
  getElementError(message, container) {
    if (!(getConfig() as { _disableExpensiveErrorDiagnostics?: boolean })._disableExpensiveErrorDiagnostics)
      return withDocument(message, container);
    const error = new Error(message ?? "");
    error.name = "TestingLibraryElementError";
    return error;
  },
});

// What jsdom lacks and a page needs to mount quietly — a `ResizeObserver` for
// recharts, `scrollIntoView`, a canvas context that is quietly null, object
// URLs as a counter: the kit's `stubJsdomGaps` (0.67), which took them from here.
stubJsdomGaps();

// Every `mockApi` spies through vitest, so `restoreMocks` and a file's
// `vi.restoreAllMocks()` put the client back with the other mocks (ui-kit 0.68.1).
configureMockApi({ spyOn: vi.spyOn });
