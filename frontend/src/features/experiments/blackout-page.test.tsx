/**
 * The page of the grid that goes dark against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; a line tapped, and what it pulls along; the same with less consumption, with the rule and with
 * the control room; a line that no one misses; the rounds one by one; a check case's "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BlackoutPage, BlackoutPreview } from "./blackout-page";
import { figures, run, type Setup } from "./simulate/blackout";

const X = E.blackout;
const S = X.play.status;
/** B–C cut at the page's start: ten more lines in four rounds. */
const FIRST: Setup = { grid: "country", rule: "even", use: 1, reserve: 0.2, cut: 1, acts: false };
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, String(value)), line);
const PARTLY = fill(S.partly, { line: "B–C", more: 10, rounds: 4, share: "4.5" });
const grid = () => screen.findByRole("group", { name: X.view_grid });
const tap = (line: string) =>
  act(() => fireEvent.click(screen.getByRole("button", { name: fill(X.play.cut_line, { line }) })));
/** The page's own line among the status regions (the stat tiles have empty ones), its hard spaces kept. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));

/** jsdom has no matchMedia; here it answers as the browser of a reader who asked for reduced motion, or did not. */
const motion = (reduced: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));

beforeEach(() => {
  mockExperiments();
  motion(true);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("the grid that goes dark", () => {
  it("starts whole, every equation explained", async () => {
    renderWithProviders(<BlackoutPage />);
    await grid();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Five in the model, six check cases.
    expect(legends()).toHaveLength(11);
    await says(fill(S.whole, { full: 83 }));
    expect(screen.getByRole("button", { name: PLAY.start })).toBeDisabled();
  });

  it("loses all but 4.5 % after one tap, and nothing with a fifth less consumption", async () => {
    renderWithProviders(<BlackoutPage />);
    await grid();
    tap("B–C");
    await says(PARTLY);
    setSlider(X.play.use, 80);
    await says(fill(S.held, { line: "B–C" }));
  });

  it("goes dark altogether without B–E, and not with the control room or by the rule", async () => {
    renderWithProviders(<BlackoutPage />);
    await grid();
    tap("B–E");
    await says(fill(S.dark, { line: "B–E", more: 10, rounds: 3 }));
    const acts = screen.getByRole("switch", { name: X.play.acts });
    act(() => fireEvent.click(acts));
    const { shed } = figures({ ...FIRST, cut: 4, acts: true });
    await says(fill(S.shed, { line: "B–E", shed: (Math.ceil(1000 * shed) / 10).toFixed(1) }));
    act(() => fireEvent.click(acts));
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.rules.rule })));
    await says(fill(S.held, { line: "B–E" }));
  });

  it("takes the line from the list too, and one that no one misses", async () => {
    renderWithProviders(<BlackoutPage />);
    await grid();
    act(() => fireEvent.change(screen.getByRole("combobox", { name: X.play.cut }), { target: { value: "14" } }));
    await says(fill(S.held, { line: "H–I" }));
  });

  it("draws a line by lot", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    renderWithProviders(<BlackoutPage />);
    await grid();
    act(() => fireEvent.click(screen.getByRole("button", { name: X.play.draw })));
    await says(PARTLY);
  });

  it("goes round by round until no line is above its limit", async () => {
    // Frames by hand, each a twentieth of a second.
    let frames: FrameRequestCallback[] = [];
    let now = 0;
    motion(false);
    vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
    vi.stubGlobal("cancelAnimationFrame", () => {
      frames = [];
    });
    const play = (count: number) => {
      for (let i = 0; i < count; i += 1) {
        act(() => {
          now += 50;
          const due = frames;
          frames = [];
          due.forEach((frame) => frame(now));
        });
      }
    };
    renderWithProviders(<BlackoutPage />);
    await grid();
    tap("B–C");
    await says(fill(S.about, { line: "B–C" }));
    // A round is 1.6 s, 32 frames: after 45 the line is gone and two others are above their limit.
    play(45);
    expect(run(FIRST)[1].over).toHaveLength(2);
    await says(fill(S.round, { off: 1, over: 2, share: "100.0" }));
    play(160);
    await says(PARTLY);
  }, 180_000);

  it("sets up the ring's twin", async () => {
    renderWithProviders(<BlackoutPage />);
    await grid();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(fill(S.held, { line: "A–C" }));
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.shows.power })));
    expect((await grid()).textContent).toContain("889");
  });

  it("previews the grid, no controls", async () => {
    renderWithProviders(<BlackoutPreview paused />);
    expect(await screen.findByRole("img", { name: X.view_grid })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
