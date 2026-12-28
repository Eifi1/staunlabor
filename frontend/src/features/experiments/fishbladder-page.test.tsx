/**
 * The fish and its bubble of gas, the page against the engine's defaults (`src/test/experiments.ts`): the sea, the two charts, every
 * equation explained; the fish pulled up and the hours until its gas is right; every line of the status with a setting that gives it; a
 * check case by "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FishbladderPage, FishbladderPreview } from "./fishbladder-page";

const X = E.fishbladder;
const P = X.play;
const S = P.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string>) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

/** Frames by hand, each a twentieth of a second. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (seconds: number) => {
  for (let i = 0; i < seconds * 20; i += 1) {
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

describe("the fish and its bubble of gas", () => {
  it("draws the sea and the charts, every equation explained, and waits in balance", async () => {
    renderWithProviders(<FishbladderPage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_size })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_two })).toBeInTheDocument();
    // Six in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    says(S.balanced, { depth: "30", right: "99" });
  });

  it("swells as it is pulled up, and is in balance there hours later", async () => {
    renderWithProviders(<FishbladderPage />);
    await scene();
    press(P.up);
    says(S.stranded, { percent: "200", lift: "102", hours: "6.3" });
    press(PLAY.start);
    // 6.3 hours at two a second, and what the loop loses at its start.
    passSeconds(5);
    says(S.balanced, { depth: "10", right: "99" });
    press(P.down);
    says(S.heavy, { percent: "50", lift: "51", hours: "41" });
  }, 60_000);

  it("says whether a perch would still swim freely", async () => {
    renderWithProviders(<FishbladderPage />);
    await scene();
    setSlider(P.depth, 29);
    says(S.easy, { percent: "103" });
    setSlider(P.depth, 25);
    says(S.light, { percent: "114", lift: "15", hours: "0.7" });
    setSlider(P.balance, 100);
    says(S.stranded, { percent: "314", lift: "218", hours: "11" });
  });

  it("begins anew with Restart", async () => {
    renderWithProviders(<FishbladderPage />);
    await scene();
    press(P.up);
    press(PLAY.restart);
    says(S.balanced, { depth: "30", right: "99" });
  });

  it("sets up the fish pulled from thirty metres to ten", async () => {
    renderWithProviders(<FishbladderPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(sliderText(P.depth)).toMatch(/^10(\.0)?\b/);
    says(S.stranded, { percent: "200", lift: "102", hours: "6.3" });
  });

  it("previews the fish, no controls", async () => {
    renderWithProviders(<FishbladderPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
