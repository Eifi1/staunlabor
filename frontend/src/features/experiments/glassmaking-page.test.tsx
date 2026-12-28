/**
 * The page of glass from sand against the engine's defaults (`src/test/experiments.ts`): the furnace, the network and the chart, every
 * equation explained; sand that stays grains, molten sand that hardly moves, soda and lime that make it flow; each of the status line's
 * sentences; the run from its start to its end; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GlassmakingPage, GlassmakingPreview } from "./glassmaking-page";

const X = E.glassmaking;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const furnace = () => screen.findByRole("img", { name: X.view_furnace });
/** One of a toggle's options, by the locale's words with their hard spaces. */
const choose = (name: string) =>
  act(() => fireEvent.click(screen.getByRole("radio", { name: (found) => plain(found) === plain(name) })));
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};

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

describe("glass from sand", () => {
  it("draws the furnace, the network and the chart, every equation explained, and leaves sand as grains", async () => {
    renderWithProviders(<GlassmakingPage />);
    expect(await furnace()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_network })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // One in the model, four in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(12);
    expect(screen.getByTestId("heap")).toBeInTheDocument();
    expect(screen.queryByTestId("open")).not.toBeInTheDocument();
    await says(S.grains, { celsius: "1,400", melts: "1,723" });
  });

  it("melts sand alone only at 1723 °C, and it hardly sinks even then", async () => {
    renderWithProviders(<GlassmakingPage />);
    await furnace();
    setSlider(X.play.temperature, "1800");
    await says(S.lump, { time: "60", unit: "s", height: "9.9" });
    expect(screen.getByTestId("lump")).toBeInTheDocument();
    choose(X.play.spans.second);
    await says(S.still, { time: "1.0", unit: "s", height: "10.0" });
  });

  it("lets it run out with soda, and stand stiff once it is cool", async () => {
    renderWithProviders(<GlassmakingPage />);
    await furnace();
    choose(X.play.recipes.soda);
    await says(S.pool, { time: "60", unit: "s" });
    expect(screen.getByTestId("pool")).toBeInTheDocument();
    // 7.5 % of the drawn piece's 82 bridges.
    expect(screen.getAllByTestId("open")).toHaveLength(6);
    setSlider(X.play.temperature, "400");
    await says(S.stiff, { celsius: "400", softens: "742" });
    choose(X.play.recipes.glass);
    expect(screen.getAllByTestId("open")).toHaveLength(12);
    expect(sliderText(X.play.lime)).toMatch(/^10\.0/);
  });

  it("runs from the start to the end of the chosen time", async () => {
    renderWithProviders(<GlassmakingPage />);
    await furnace();
    await setUp(5);
    await says(S.lump, { time: "60", unit: "s", height: "4.9" });
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.restart })));
    await says(S.still, { time: "0", unit: "s", height: "10.0" });
    passSeconds(3);
    await waitFor(() =>
      expect(lines().join(" ")).not.toContain(plain(fill(S.lump, { time: "60", unit: "s", height: "4.9" }))),
    );
    // However many frames the run loses at its start, after nine seconds it has ended.
    passSeconds(6);
    await says(S.lump, { time: "60", unit: "s", height: "4.9" });
  }, 180_000);

  it("sets up the measured glass of silica and soda", async () => {
    renderWithProviders(<GlassmakingPage />);
    await furnace();
    await setUp(1);
    expect(sliderText(X.play.soda)).toMatch(/^20\.2/);
    expect(sliderText(X.play.temperature)).toMatch(/^548\.5/);
    expect(screen.queryByRole("slider", { name: X.play.lime })).not.toBeInTheDocument();
  });

  it("previews the lump, no controls", async () => {
    renderWithProviders(<GlassmakingPreview paused />);
    expect(await furnace()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
