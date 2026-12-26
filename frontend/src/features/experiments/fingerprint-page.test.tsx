/**
 * The page of the finger made of points against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the owner's finger known and a stranger's kept out; a threshold set too high; the count
 * run to its end; other fingers; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom all tries are counted at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FingerprintPage, FingerprintPreview } from "./fingerprint-page";

const X = E.fingerprint;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const count = (agree: string, needed = "12") => fill(S.count, { agree, needed });
const finger = () => screen.findByRole("img", { name: X.view_finger });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** The page's own line among the status regions (the stat tiles have empty ones), its hard spaces kept. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));
/** What the chart of the tries says of the two mistakes. */
const mistakes = (out: string, letIn: string, tries: string) => {
  const chart = screen.getByRole("img", { name: X.view_errors });
  expect(chart).toHaveTextContent(fill(X.errors.owner, { out, tries }));
  expect(chart).toHaveTextContent(fill(X.errors.strangers, { let_in: letIn, tries }));
};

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

describe("the finger made of points", () => {
  it("shows the owner's finger recognised, every equation explained", async () => {
    renderWithProviders(<FingerprintPage />);
    await finger();
    expect(screen.getByRole("img", { name: X.view_strangers })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(`${count("27")} ${S.owner_open}`);
    mistakes("0", "1", "10");
  });

  it("keeps a stranger's finger out, and lets it in once few enough points are needed", async () => {
    renderWithProviders(<FingerprintPage />);
    await finger();
    pick(X.play.stranger);
    await says(`${count("8")} ${S.stranger_shut}`);
    setSlider(X.play.needed, "8");
    await says(`${count("8", "8")} ${S.stranger_open}`);
  });

  it("turns the owner away once too many points are needed", async () => {
    renderWithProviders(<FingerprintPage />);
    await finger();
    setSlider(X.play.needed, "28");
    await says(`${count("27", "28")} ${S.owner_shut}`);
    mistakes("6", "0", "10");
  });

  it("counts a hundred tries of each sort, and begins again", async () => {
    renderWithProviders(<FingerprintPage />);
    await finger();
    press(PLAY.start);
    await says(`${count("29")} ${S.owner_open}`);
    mistakes("0", "4", "100");
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.restart })));
    await says(`${count("27")} ${S.owner_open}`);
  });

  it("begins the count again when fewer points are read", async () => {
    renderWithProviders(<FingerprintPage />);
    await finger();
    press(PLAY.start);
    setSlider(X.play.read, "50");
    await says(`${count("20")} ${S.owner_open}`);
    expect(sliderText(X.play.tries)).toMatch(/^10\b/);
    mistakes("1", "0", "10");
  });

  it("draws new fingers", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    renderWithProviders(<FingerprintPage />);
    await finger();
    press(X.play.again);
    await says(`${count("25")} ${S.owner_open}`);
  });

  it("sets up the stranger who reaches twelve points", async () => {
    renderWithProviders(<FingerprintPage />);
    await finger();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(`${count("12")} ${S.stranger_open}`);
    expect(sliderText(X.play.tries)).toMatch(/^6\b/);
  });

  it("previews the finger, no controls", async () => {
    renderWithProviders(<FingerprintPreview paused />);
    expect(await finger()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
