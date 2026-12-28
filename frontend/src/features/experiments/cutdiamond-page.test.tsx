/**
 * The cut diamond's page against the engine's defaults (`src/test/experiments.ts`): the stone and its curve, every equation explained; the
 * light back at the top at Tolkowsky's angle, lost below when cut too steep, and glass beside it; the lamp's swing and its start; the check
 * cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CutdiamondPage, CutdiamondPreview } from "./cutdiamond-page";
import { figures, type Setup } from "./simulate/cutdiamond";

const X = E.cutdiamond;
const S = X.play.status;
const PAGE: Setup = { pavilion_deg: 40.75, light_deg: 0, stone: "diamond" };
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
/** What the page has to say of a setting, by the port. */
const saysOf = (setup: Setup) => {
  const f = figures(setup);
  const percent = (share: number) => formatNumber(100 * share, 0, "de-CH");
  return says(f.exit_front ? S.front : S.bottom, {
    front: percent(f.front),
    bottom: percent(f.bottom),
    gloss: percent(f.gloss),
    share: percent(f.exit_share),
    hit: String(f.exit_hit),
  });
};
const stone = () => screen.findByRole("img", { name: X.view_stone });
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};

/** Frames by hand, each a tenth of a second: the page's clock stands until they come. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passFrames = (count: number) => {
  for (let i = 0; i < count; i += 1) {
    act(() => {
      now += 100;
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

describe("why a brilliant sparkles", () => {
  it("draws the stone and the curve, every equation explained", async () => {
    renderWithProviders(<CutdiamondPage />);
    expect(await stone()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_curve })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.front, { front: "75", bottom: "8", gloss: "17", share: "68", hit: "3" });
  });

  it("writes the marked ray's two angles beside the stone", async () => {
    renderWithProviders(<CutdiamondPage />);
    const drawing = await stone();
    const written = [...drawing.querySelectorAll("text")].map((element) => element.textContent);
    expect(written).toEqual([`${formatNumber(40.75, 1, "de-CH")}°`, `${formatNumber(57.75, 1, "de-CH")}°`]);
  });

  it("loses the light below when the stone is cut too steep", async () => {
    renderWithProviders(<CutdiamondPage />);
    await stone();
    setSlider(X.play.pavilion, "52");
    await saysOf({ ...PAGE, pavilion_deg: 52 });
    expect(figures({ ...PAGE, pavilion_deg: 52 }).exit_front).toBe(false);
  });

  it("lets more light out below in glass", async () => {
    renderWithProviders(<CutdiamondPage />);
    await stone();
    act(() => fireEvent.click(screen.getByText(X.stones.glass, { selector: "button, button *" })));
    await saysOf({ ...PAGE, stone: "glass" });
  });

  it("swings the lamp, stops it and brings the start back", async () => {
    renderWithProviders(<CutdiamondPage />);
    await stone();
    const before = lines();
    act(() => fireEvent.click(screen.getByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.start })));
    passFrames(20);
    expect(lines()).not.toEqual(before);
    act(() => fireEvent.click(screen.getByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.pause })));
    const stopped = lines();
    passFrames(5);
    expect(lines()).toEqual(stopped);
    act(() => fireEvent.click(screen.getByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.restart })));
    await saysOf(PAGE);
  }, 180_000);

  it("sets up the lamp at which the leak begins", async () => {
    renderWithProviders(<CutdiamondPage />);
    await stone();
    await setUp(4);
    await saysOf({ ...PAGE, light_deg: 42.75 });
  });

  it("previews the stone, no controls", async () => {
    renderWithProviders(<CutdiamondPreview paused />);
    expect(await stone()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
