/**
 * The page of the fridge without a motor against the engine's defaults (`src/test/experiments.ts`): the ring, the pressures, the
 * limit and the trick's bars, every equation explained; 120 W of the flame, 24 W from the cold and 144 W to the room; the
 * same flame in a hot room; the limit, where nothing more is possible; the smallest watts, which still add up; the ammonia on
 * its way; the check cases' "Set it up"; and the preview. Frames are stepped by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FlamefridgePage, FlamefridgePreview } from "./flamefridge-page";
import { useTried } from "./tried";

const F = E.flamefridge;
const S = F.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** Waits until one of the page's status lines reads `text`, hard spaces and all. */
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const scene = () => screen.findByRole("img", { name: F.view_ring });
/** A tile's text: its label and its number. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
/** Types the share into its field: on a logarithmic track the slider's own place is no percentage. */
function typeShare(value: string) {
  const field = screen.getByRole("textbox", { name: `${F.play.share} (%)` });
  act(() => {
    fireEvent.change(field, { target: { value } });
    fireEvent.blur(field);
  });
}
const START = { heat: "120", drawn: "24", out: "144", most: "302" };

/** Plays `seconds` of the page, 50 ms a frame. */
let frames: FrameRequestCallback[] = [];
let now = 0;
function passSeconds(seconds: number) {
  for (let k = 0; k < seconds * 20; k += 1) {
    now += 50;
    const due = frames;
    frames = [];
    act(() => due.forEach((frame) => frame(now)));
  }
}

beforeEach(() => {
  useTried.getState().forget();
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

describe("the fridge without a motor", () => {
  it("draws the ring, the pressures, the limit and the trick, every equation explained", async () => {
    renderWithProviders(<FlamefridgePage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [F.view_pressure, F.view_limit, F.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    await says(fill(S.real, START));
    expect(tile(F.play.ratio)).toContain("0.20");
    expect(tile(F.play.limit)).toContain("2.52");
    expect(tile(F.play.ammonia)).toContain("80");
    expect(tile(F.play.total)).toContain("13.5");
  });

  it("draws less from the cold in a hot room", async () => {
    renderWithProviders(<FlamefridgePage />);
    await scene();
    setSlider(F.play.room, "35");
    await says(fill(S.real, { heat: "120", drawn: "18", out: "138", most: "219" }));
  });

  it("says that nothing more is possible at the limit", async () => {
    renderWithProviders(<FlamefridgePage />);
    await scene();
    typeShare("100");
    await says(fill(S.limit, { heat: "120", drawn: "302", out: "422", most: "302" }));
  });

  it("gives small watts a decimal, so that they add up", async () => {
    renderWithProviders(<FlamefridgePage />);
    await scene();
    setSlider(F.play.hot, "60");
    await says(fill(S.real, { heat: "120.0", drawn: "7.6", out: "127.6", most: "94.8" }));
  });

  it("sends the ammonia round, and the flame flickers", async () => {
    renderWithProviders(<FlamefridgePage />);
    const drops = () => Array.from(document.querySelectorAll("svg circle"), (c) => c.getAttribute("cx")).join();
    await scene();
    const [before, flame] = [drops(), screen.getByTestId("flame").getAttribute("d")];
    passSeconds(0.5);
    expect(drops()).not.toBe(before);
    expect(screen.getByTestId("flame").getAttribute("d")).not.toBe(flame);
  });

  it("sets up the measured device: 0.19", async () => {
    renderWithProviders(<FlamefridgePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(tile(F.play.ratio)).toContain("0.19"));
    await says(fill(S.real, { heat: "400", drawn: "76", out: "476", most: "948" }));
  });

  it("previews the ring, no controls", async () => {
    renderWithProviders(<FlamefridgePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
