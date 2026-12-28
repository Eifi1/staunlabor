/**
 * The page of the highest possible mountain against the engine's defaults (`src/test/experiments.ts`): the mountain, the chart and the three
 * bodies, every equation explained; the run that piles up to twice the limit and stops; the height set by hand on Mars and on the Moon; the
 * limit itself; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HighestmountainPage, HighestmountainPreview } from "./highestmountain-page";

const X = E.highestmountain;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const mountain = () => screen.findByRole("img", { name: X.view_mountain });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const restart = () => act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.restart })));

/** Frames by hand, each a twentieth of a second: the page's loop counts no longer step. */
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

describe("the highest possible mountain", () => {
  it("draws the mountain, the chart and the three bodies, every equation explained, and waits at three kilometres", async () => {
    renderWithProviders(<HighestmountainPage />);
    expect(await mountain()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_round })).toBeInTheDocument();
    // Two in the model, two in the trick, six check cases.
    expect(legends()).toHaveLength(10);
    await says(S.holds, { height: "3.0", stress: "40", strength: "100", limit: "7.5" });
  });

  it("piles up to twice the limit and stops there", async () => {
    renderWithProviders(<HighestmountainPage />);
    await mountain();
    restart();
    passSeconds(9);
    await says(S.gives, { height: "15.1", stress: "200", strength: "100", limit: "7.5" });
  }, 180_000);

  it("knows the height set by hand on Mars and on the Moon", async () => {
    renderWithProviders(<HighestmountainPage />);
    await mountain();
    setSlider(X.play.height, "30");
    await says(S.gives, { height: "30.0", stress: "398", strength: "100", limit: "7.5" });
    pick(X.play.worlds.mars);
    await says(S.gives, { height: "30.0", stress: "151", strength: "100", limit: "19.9" });
    pick(X.play.worlds.moon);
    await says(S.holds, { height: "30.0", stress: "66", strength: "100", limit: "45.7" });
  });

  it("says so where the rock is just at its limit", async () => {
    renderWithProviders(<HighestmountainPage />);
    await mountain();
    setSlider(X.play.strength, "80");
    setSlider(X.play.height, "6");
    await says(S.edge, { height: "6.0", stress: "80", strength: "80", limit: "6.0" });
  });

  it("sets up Olympus Mons", async () => {
    renderWithProviders(<HighestmountainPage />);
    await mountain();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await says(S.gives, { height: "21.9", stress: "110", strength: "100", limit: "19.9" });
    expect(sliderText(X.play.gravity)).toMatch(/^3\.73/);
  });

  it("stops for a number typed while it runs, and leaves it as it is typed", async () => {
    renderWithProviders(<HighestmountainPage />);
    await mountain();
    restart();
    passSeconds(1);
    const field = screen.getByRole("textbox", { name: new RegExp(`^${X.play.height}`) });
    act(() => field.focus());
    act(() => fireEvent.change(field, { target: { value: "9" } }));
    passSeconds(1);
    expect(field).toHaveValue("9");
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
  });

  it("previews the mountain, no controls", async () => {
    renderWithProviders(<HighestmountainPreview paused />);
    expect(await mountain()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
