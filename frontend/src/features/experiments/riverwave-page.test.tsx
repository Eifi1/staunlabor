/**
 * The river wave's page against the engine's defaults (`src/test/experiments.ts`): the river and its charts, every equation explained; the wave
 * finding its place, washed away and lost over the sill, and brought back; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RiverwavePage, RiverwavePreview } from "./riverwave-page";

const X = E.riverwave;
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
const river = () => screen.findByRole("img", { name: X.view_scene });
/** Restart puts the wave below the ramp and lets it run, whether it stood or ran. */
const again = () =>
  act(() => fireEvent.click(screen.getByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.restart })));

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

describe("the standing wave in the river", () => {
  it("draws the river and the charts, every equation explained", async () => {
    renderWithProviders(<RiverwavePage />);
    expect(await river()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_heights })).toBeInTheDocument();
    // Two in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.climbs, { wave: "6.15", water: "5.51" });
  });

  it("runs up the ramp until it stands", async () => {
    renderWithProviders(<RiverwavePage />);
    await river();
    again();
    passSeconds(20);
    await says(S.stands, { water: "5.07" });
  }, 180_000);

  it("is washed away by a shallow river, comes back, and runs off over the sill of a deep one", async () => {
    renderWithProviders(<RiverwavePage />);
    await river();
    setSlider(X.play.level, "1.1");
    again();
    passSeconds(9);
    await says(S.swept, { lowest: "1.33" });
    expect(screen.getByText(X.scene.gone)).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("button", { name: X.play.bring_back })));
    expect(screen.queryByText(X.scene.gone)).not.toBeInTheDocument();
    setSlider(X.play.level, "2.5");
    passSeconds(9);
    await says(S.drowned, { highest: "1.85" });
  }, 180_000);

  it("sets up the Eisbach's wave at rest, and the wave below the ramp on its way", async () => {
    renderWithProviders(<RiverwavePage />);
    await river();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(S.stands, { water: "5.00" });
    act(() => fireEvent.click(buttons[2]));
    await says(S.climbs, { wave: "6.15", water: "5.51" });
  });

  it("previews the river, no controls", async () => {
    renderWithProviders(<RiverwavePreview paused />);
    expect(await river()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
