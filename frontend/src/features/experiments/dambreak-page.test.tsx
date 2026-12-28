/**
 * The page of the wall that is suddenly gone against the engine's defaults (`src/test/experiments.ts`): the lake and its charts, every equation
 * explained; the water on its way, at the pole and at the run's end; without friction; a deeper lake, whose run is shorter; the check cases'
 * "Set it up"; the preview; and a reader who asked for reduced motion.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DambreakPage, DambreakPreview } from "./dambreak-page";

const X = E.dambreak;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (line: string, values: Record<string, string>) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(
      plain(fill(line, values)),
    ),
  );
const lake = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

/** Frames by hand, each a twentieth of a second, the longest the kit's loop counts: the page's clock stands until they come. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (length: number) => {
  for (let i = 0; i < length * 20; i += 1) {
    act(() => {
      now += 50;
      const due = frames;
      frames = [];
      due.forEach((frame) => frame(now));
    });
  }
};

beforeEach(() => {
  mockExperiments();
  frames = [];
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the wall that is suddenly gone", () => {
  it("draws the lake behind its wall and the charts, every equation explained", async () => {
    renderWithProviders(<DambreakPage />);
    expect(await lake()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(S.ready, { depth: "20" });
  });

  it("lets the water out, past the pole and to the run's end, where the wall's place is as deep as ever", async () => {
    renderWithProviders(<DambreakPage />);
    await lake();
    // The run is 14.3 s long; restart lets it go from the break.
    press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
    passSeconds(15);
    await says(S.there, { time: "14.3", depth: "4.2", arrival: "8.2", wall: "8.9" });
  }, 180_000);

  it("is on its way at five seconds, and further on without friction", async () => {
    renderWithProviders(<DambreakPage />);
    await lake();
    setSlider(X.play.time, "5");
    await says(S.coming, { time: "5.0", front: "96", dip: "70", arrival: "8.2" });
    press(X.play.without_drag);
    await says(S.coming, { time: "5.0", front: "140", dip: "70", arrival: "5.4" });
    press(X.play.with_drag);
    await says(S.coming, { time: "5.0", front: "96", dip: "70", arrival: "8.2" });
  });

  it("stands at the end of the shorter run when the lake is made deeper", async () => {
    renderWithProviders(<DambreakPage />);
    await lake();
    setSlider(X.play.time, "14");
    setSlider(X.play.depth, "50");
    await says(S.there, { time: "9.0", depth: "8.9", arrival: "4.7", wall: "22.2" });
  });

  it("sets up the dip after five seconds and the slowed front after twelve", async () => {
    renderWithProviders(<DambreakPage />);
    await lake();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(S.coming, { time: "5.0", front: "140", dip: "70", arrival: "5.4" });
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(document.body.textContent).toContain("208"));
  });

  it("shows the water where it ends up at once to a reader who asked for reduced motion", async () => {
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
    renderWithProviders(<DambreakPage />);
    await lake();
    press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
    await says(S.there, { time: "14.3", depth: "4.2", arrival: "8.2", wall: "8.9" });
  });

  it("previews the lake, no controls", async () => {
    renderWithProviders(<DambreakPreview paused />);
    expect(await lake()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
