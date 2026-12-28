/**
 * The page of the eight rules against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; number 30; the known numbers; a flipped rule; the slider's ends; a first row by lot; the
 * picture drawn again; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the picture is whole at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EightrulesPage, EightrulesPreview } from "./eightrules-page";

const X = E.eightrules;
const S = X.play.status;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, String(value)), line);
/** The first sentence of the status line; numbers of 1000 and more as the formatter groups them. */
const so = (rule: number, black: string | number) => fill(S.so, { rule, black, cells: "1,000" });
const drawing = () => screen.findByRole("img", { name: X.view_pattern });
/** The page's own line among the status regions (the stat tiles have empty ones), its hard spaces kept. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));
const press = (name: string, role = "button") => act(() => fireEvent.click(screen.getByRole(role, { name })));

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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("the eight rules", () => {
  it("shows number 30 with 481 black cells of 1000, every equation explained", async () => {
    renderWithProviders(<EightrulesPage />);
    await drawing();
    expect(screen.getByRole("img", { name: X.view_surplus })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(`${so(30, 481)} ${S.never}`);
  });

  it("tells a column of one colour from one that repeats", async () => {
    renderWithProviders(<EightrulesPage />);
    await drawing();
    press("90", "radio");
    await says(`${so(90, 1)} ${S.still}`);
    press("110", "radio");
    await says(`${so(110, "1,000")} ${S.still}`);
    setSlider(X.play.rule, 50);
    await says(`${so(50, 500)} ${fill(S.repeats, { steps: 2 })}`);
  });

  it("turns one rule's answer over, and the number follows", async () => {
    renderWithProviders(<EightrulesPage />);
    await drawing();
    const { black, white } = X.rules;
    // The case 010 counts 2; without it number 30 is number 26.
    press(fill(X.rules.case, { left: white, here: black, right: white, below: black }));
    await waitFor(() => expect(sliderText(X.play.rule)).toMatch(/^26\b/));
    expect(
      screen.getByRole("button", {
        name: fill(X.rules.case, { left: white, here: black, right: white, below: white }),
      }),
    ).toBeInTheDocument();
  });

  it("holds at the ends of the numbers", async () => {
    renderWithProviders(<EightrulesPage />);
    await drawing();
    setSlider(X.play.rule, 0);
    await says(`${so(0, 1)} ${S.still}`);
    setSlider(X.play.rule, 255);
    await says(`${so(255, "1,000")} ${S.still}`);
  });

  it("draws the first row by lot, and says that chance was there already", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    renderWithProviders(<EightrulesPage />);
    await drawing();
    press(X.play.again);
    expect(screen.getByRole("radio", { name: X.play.start_lot })).toBeChecked();
    await waitFor(() =>
      expect(screen.getAllByRole("status").some((element) => element.textContent?.endsWith(S.never_lot))).toBe(true),
    );
  });

  it("starts again from the first row, and is whole at once for a reader without motion", async () => {
    renderWithProviders(<EightrulesPage />);
    const ink = (await drawing()).querySelector("path");
    const whole = ink?.getAttribute("d");
    press(E.actions.restart);
    await waitFor(() => expect(ink?.getAttribute("d")).toBe("M63 0h1v1H63z"));
    press(PLAY.start);
    await waitFor(() => expect(ink?.getAttribute("d")).toBe(whole));
  });

  it("sets up a check case, and offers no button where nothing is to be set", async () => {
    renderWithProviders(<EightrulesPage />);
    await drawing();
    press("184", "radio");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    // Six cases, the one of ten thousand cells without a setting.
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(X.play.rows)).toMatch(/^18\b/));
    await says(`${so(30, 481)} ${S.never}`);
  });

  it("previews the pattern, no controls", async () => {
    renderWithProviders(<EightrulesPreview paused />);
    expect(await drawing()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
