/**
 * The page on proving without telling against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; rounds asked at random, a bluff caught and the play ended; the swap switched off and the
 * secret given away; a look under the caps; the maps; a restart; a run; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion; the page waits for the first question, for everyone.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ZeroknowledgePage, ZeroknowledgePreview } from "./zeroknowledge-page";

const X = E.zeroknowledge;
const P = X.play;
const S = P.status;
const plain = (text: string) => text.replace(/\u00a0/g, " ");
/** Found as the library reads a text: its hard spaces as plain ones. */
const fill = (line: string, values: Record<string, string> = {}) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const turn = (name: string) => act(() => fireEvent.click(screen.getByRole("switch", { name })));
const map = () => screen.findByRole("img", { name: X.view_map });
const SERIES = fill(P.series, { rounds: "20" });
/** The page's own line: the kit has status regions of its own. */
const status = () => screen.getAllByRole("status").find((element) => element.matches("p.text-primary"));
const says = (line: string, values: Record<string, string> = {}) =>
  expect(status()).toHaveTextContent(fill(line, values));
/** Countries still covered, by their question marks. */
const covered = (drawing: HTMLElement) =>
  [...drawing.querySelectorAll("text")].filter((text) => text.textContent === "?").length;

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("proving without telling", () => {
  it("starts covered, with its drawings and every equation explained", async () => {
    renderWithProviders(<ZeroknowledgePage />);
    expect(covered(await map())).toBe(12);
    for (const name of [X.view_notes, X.view_chart, X.view_tapes]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the background, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    says(S.start);
  });

  it("uncovers two countries at a random border and counts the rounds", async () => {
    renderWithProviders(<ZeroknowledgePage />);
    const drawing = await map();
    press(P.ask);
    expect(covered(drawing)).toBe(10);
    says(S.passed, { round: "1", percent: "95.0" });
    press(SERIES);
    says(S.passed, { round: "21", percent: "34.1" });
    expect(covered(drawing)).toBe(10);
  });

  it("exposes a bluff, and the play ends there", async () => {
    renderWithProviders(<ZeroknowledgePage />);
    const drawing = await map();
    choose(P.provers.cheats);
    expect(screen.getByRole("switch", { name: P.shuffle })).toBeDisabled();
    press(SERIES);
    says(S.passed, { round: "20", percent: "35.8" });
    press(SERIES);
    says(S.caught, { round: "21" });
    expect(drawing.querySelectorAll("path.text-danger")).toHaveLength(1);
    expect(screen.getByRole("button", { name: SERIES })).toBeDisabled();
    expect(screen.getByRole("button", { name: P.ask })).toBeDisabled();
  });

  it("gives the secret away once the colours are no longer swapped", async () => {
    renderWithProviders(<ZeroknowledgePage />);
    await map();
    turn(P.shuffle);
    press(P.ask);
    says(S.known_some, { known: "2", countries: "12" });
    press(SERIES);
    says(S.known_all, { countries: "12" });
  });

  it("looks under all the caps when asked, and finds the bluff's wrong border", async () => {
    renderWithProviders(<ZeroknowledgePage />);
    const drawing = await map();
    turn(P.peek);
    expect(covered(drawing)).toBe(0);
    expect(drawing.querySelectorAll("path.text-danger")).toHaveLength(0);
    choose(P.provers.cheats);
    expect(drawing.querySelectorAll("path.text-danger")).toHaveLength(1);
  });

  it("takes another map, and starts anew", async () => {
    renderWithProviders(<ZeroknowledgePage />);
    const drawing = await map();
    choose(fill(P.map_borders, { borders: "30" }));
    expect(covered(drawing)).toBe(17);
    press(SERIES);
    says(S.passed, { round: "20", percent: "50.8" });
    press("Start again");
    says(S.start);
    expect(covered(drawing)).toBe(17);
  });

  it("asks at once when it is run, and holds still when paused", async () => {
    renderWithProviders(<ZeroknowledgePage />);
    const drawing = await map();
    press("Start");
    says(S.running);
    expect(covered(drawing)).toBe(10);
    press("Pause");
    expect(status()).not.toHaveTextContent(fill(S.running));
  });

  it("sets up the honest answerer's four hundred rounds", async () => {
    renderWithProviders(<ZeroknowledgePage />);
    await map();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    says(S.passed_tiny, { round: "400" });
    expect(screen.getByRole("button", { name: SERIES })).toBeDisabled();
  });

  it("previews the map, no controls", async () => {
    renderWithProviders(<ZeroknowledgePreview paused />);
    expect(covered(await map())).toBe(10);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });
});
