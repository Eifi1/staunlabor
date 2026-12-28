/**
 * The lid's page against the engine's defaults (`src/test/experiments.ts`): the pots and both charts, every equation explained; the run to its
 * end; every sentence of the status line at a setting that gives it; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PotlidPage, PotlidPreview } from "./potlid-page";

const X = E.potlid;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const pots = () => screen.findByRole("img", { name: X.view_pots });

/** Frames by hand, each a twentieth of a second: the page's loop counts no longer step. */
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

const KEPT = { hold: "90", keeps: "59", needs: "386", times: "6.5" };

describe("the lid on the pot", () => {
  it("draws the pots and both charts, every equation explained, and waits at the start", async () => {
    renderWithProviders(<PotlidPage />);
    expect(await pots()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_hob })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_keep })).toBeInTheDocument();
    // Two in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.start, { hold: "90" });
  });

  it("runs its ninety minutes to the end, both pots kept warm", async () => {
    renderWithProviders(<PotlidPage />);
    await pots();
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.restart })));
    // However many frames the run loses at its start, after eighteen seconds it has ended.
    passSeconds(18);
    await says(S.both, { ...KEPT, time: "90.0" });
  }, 180_000);

  it("lets a number be typed while it runs: the clock stands once its field is entered", async () => {
    renderWithProviders(<PotlidPage />);
    await pots();
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.restart })));
    passSeconds(1);
    const field = screen.getByRole("textbox", { name: (name) => name.startsWith(X.play.minutes) });
    act(() => field.focus());
    const held = sliderText(X.play.minutes);
    passSeconds(1);
    expect(sliderText(X.play.minutes)).toBe(held);
  });

  it("tells when both still warm up, when only the lid's pot is there, and when both are", async () => {
    renderWithProviders(<PotlidPage />);
    await pots();
    setSlider(X.play.minutes, "10");
    await says(S.heating, { time: "10.0", open: "79.0", covered: "82.2" });
    setSlider(X.play.minutes, "12");
    await says(S.lid, { time: "12.0", open: "88.7", covered: "90.0", keeps: "59" });
    setSlider(X.play.minutes, "60");
    await says(S.both, { ...KEPT, time: "60.0" });
  });

  it("says so when the hob is too weak for the open pot", async () => {
    renderWithProviders(<PotlidPage />);
    await pots();
    setSlider(X.play.heat_w, "300");
    setSlider(X.play.minutes, "60");
    await says(S.weak, { ...KEPT, time: "60.0", open: "78.3", covered: "90.0" });
  });

  it("sets up the measured pot of the first check case", async () => {
    renderWithProviders(<PotlidPage />);
    await pots();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(S.both, { ...KEPT, time: "25.0" });
    expect(sliderText(X.play.fill_pct)).toMatch(/^74/);
  });

  it("previews the pots, no controls", async () => {
    renderWithProviders(<PotlidPreview paused />);
    expect(await pots()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
