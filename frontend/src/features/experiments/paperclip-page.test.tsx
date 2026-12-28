/**
 * The page of the bent paper clip against the engine's defaults (`src/test/experiments.ts`): the wire and its charts, every equation
 * explained; bent once by the button, on until it breaks, and anew; to one side; so gently that a swing stands for many bends; the check
 * cases' "Set it up"; the preview; and a reader who asked for reduced motion.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PaperclipPage, PaperclipPreview } from "./paperclip-page";

const X = E.paperclip;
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
const wire = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

/** Frames by hand, each a twentieth of a second, the most the page's clock takes in one: it stands until they come. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passFrames = (count: number) => {
  for (let i = 0; i < count; i += 1) {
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

describe("the bent paper clip", () => {
  it("draws the new wire and the charts, every equation explained", async () => {
    renderWithProviders(<PaperclipPage />);
    expect(await wire()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Three in the model, six check cases.
    expect(legends()).toHaveLength(9);
    await says(S.ready, { total: "21" });
  });

  it("bends once by the button, and stops", async () => {
    renderWithProviders(<PaperclipPage />);
    await wire();
    press(X.play.bend_once);
    passFrames(20);
    await says(S.going, { bends: "1", used: "1.4", left: "20" });
  });

  it("bends on until the twenty-first breaks it, and takes a new wire", async () => {
    renderWithProviders(<PaperclipPage />);
    await wire();
    press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
    passFrames(290);
    await says(S.broken, { bends: "21" });
    expect(screen.getByRole("button", { name: X.play.bend_once })).toBeDisabled();
    press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
    await says(S.ready, { total: "21" });
  }, 180_000);

  it("lasts longer to one side only, and a gentle bend so long that one swing stands for many", async () => {
    renderWithProviders(<PaperclipPage />);
    await wire();
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.one })));
    await says(S.ready, { total: "68" });
    setSlider(X.play.angle, "10");
    await says(S.ready, { total: "4,150" });
    expect(screen.getByRole("button", { name: fill(X.play.bend_many, { times: "100" }) })).toBeEnabled();
  });

  it("sets up the wire after twenty bends, and after ten", async () => {
    renderWithProviders(<PaperclipPage />);
    await wire();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(S.going, { bends: "20", used: "96.7", left: "1" });
    act(() => fireEvent.click(buttons[4]));
    await says(S.going, { bends: "10", used: "46.6", left: "11" });
  });

  it("shows the broken wire at once to a reader who asked for reduced motion", async () => {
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
    renderWithProviders(<PaperclipPage />);
    await wire();
    press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
    await says(S.broken, { bends: "21" });
  });

  it("previews the wire, no controls", async () => {
    renderWithProviders(<PaperclipPreview paused />);
    expect(await wire()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
