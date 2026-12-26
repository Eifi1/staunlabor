/**
 * The winter on a low flame, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * burrow, both charts, every equation explained; the winter awake and the others; the sliders; the winter run to its end; a check
 * case's "Set it up"; and the preview.
 *
 * The frames are the test's own, so the winter's 25 seconds take none.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HibernatePage, HibernatePreview } from "./hibernate-page";

const M = E.hibernate;
const S = M.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The line under the sliders: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(screen.getAllByRole("status").map((e) => plain(e.textContent))).toContain(fill(line, values)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name: plain(name) })));
const scene = () => screen.findByRole("img", { name: M.view_scene });
const drawn = async () => plain((await scene()).textContent);

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets the winter pass to its end; the loop counts from the browser's clock and takes at most so much a frame. */
function runOut() {
  clock = Math.max(clock, performance.now());
  for (let i = 0; i < 1200 && frames.length > 0; i++) {
    const due = frames;
    frames = [];
    clock += 100;
    act(() => due.forEach((frame) => frame(clock)));
  }
}

beforeEach(() => {
  mockExperiments();
  frames = [];
  clock = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the winter on a low flame", () => {
  it("draws the burrow and both charts, every equation explained, and the fat lasts", async () => {
    renderWithProviders(<HibernatePage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_temperature })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_fat })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.spring, { burnt: "517", fat: "1,551" });
  });

  it("starves the marmot that stays awake, whose torpor cannot be set", async () => {
    renderWithProviders(<HibernatePage />);
    await scene();
    press(M.winters.awake);
    await says(S.short, { day: "160", all: "200" });
    expect(screen.getByRole("slider", { name: M.play.torpor })).toBeDisabled();
    expect(await drawn()).toContain("34.0 °C");
    press(M.winters.cold);
    await says(S.spring, { burnt: "809", fat: "1,551" });
    press(M.winters.quiet);
    await says(S.spring, { burnt: "517", fat: "1,551" });
  });

  it("follows the sliders", async () => {
    renderWithProviders(<HibernatePage />);
    await scene();
    setSlider(M.play.fat, 500);
    await says(S.short, { day: "195", all: "200" });
    setSlider(M.play.burrow, 15);
    await says(S.spring, { burnt: "421", fat: "500" });
    expect(await drawn()).toContain(fill(M.scene.burrow, { burrow: "15.0" }));
  });

  it("runs the winter out until the fat is gone", async () => {
    renderWithProviders(<HibernatePage />);
    await scene();
    press(M.winters.awake);
    if (frames.length === 0) press("Start");
    runOut();
    expect(await drawn()).toContain(M.scene.empty);
    expect(await drawn()).toContain(fill(M.scene.day, { day: "160", all: "200" }));
  }, 60_000);

  it("sets up a case on its day", async () => {
    renderWithProviders(<HibernatePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(await drawn()).toContain("17.1 °C");
    act(() => fireEvent.click(buttons[5]));
    await says(S.short, { day: "160", all: "200" });
  });

  it("previews the marmot in its burrow, no controls", async () => {
    renderWithProviders(<HibernatePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
