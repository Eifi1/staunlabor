/**
 * The jacket that does not warm, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the scene, the melting and the trick, every equation explained; the room, the frost, no jacket, the wet one; a slider; the
 * ice let melt to its end; a check case's "Set it up"; and the preview.
 *
 * The frames are the test's own, so the twelve seconds of melting take none.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DownjacketPage, DownjacketPreview } from "./downjacket-page";

const M = E.downjacket;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The line under the sliders: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (person: string, ice: string, values: Record<string, string>) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((e) => plain(e.textContent))).toContain(
      `${fill(person, values)} ${fill(ice, values)}`,
    ),
  );
const S = M.play.status;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });
const drawn = async () => plain((await scene()).textContent);

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets the ice melt to the chart's end; the loop counts from the browser's clock and takes at most so much a frame. */
function runOut() {
  clock = Math.max(clock, performance.now());
  for (let i = 0; i < 600 && frames.length > 0; i++) {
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

describe("the jacket that does not warm", () => {
  it("draws the scene, the melting and the trick, every equation explained, in a room", async () => {
    renderWithProviders(<DownjacketPage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_melt })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(S.person_warm, S.ice_wrapped, { loss: "27", spare: "96", melt: "32.1 h", bare: "8.6 h" });
  });

  it("chills the person in the frost, where the ice does not melt", async () => {
    renderWithProviders(<DownjacketPage />);
    await scene();
    press(M.play.frost);
    await says(S.person_cold, S.ice_frozen, { loss: "99", spare: "96", air: "−10" });
    setSlider(M.play.air, "-9");
    await says(S.person_even, S.ice_frozen, { loss: "96", air: "−9" });
    // The skin settles warmer: comfortable up to 35.5 °C, which it passes at −5 °C.
    setSlider(M.play.air, "-6");
    await says(S.person_comfortable, S.ice_frozen, { loss: "89", spare: "96", air: "−6" });
    setSlider(M.play.air, "-5");
    await says(S.person_warm, S.ice_frozen, { loss: "87", spare: "96", air: "−5" });
  });

  it("takes the jacket off, and soaks it", async () => {
    renderWithProviders(<DownjacketPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: M.play.wet })));
    await says(S.person_comfortable, S.ice_wrapped, { loss: "90", spare: "96", melt: "13.9 h", bare: "8.6 h" });
    press(M.play.off);
    await says(S.person_cold, S.ice_bare, { loss: "173", spare: "96", bare: "8.6 h" });
  });

  it("lets the ice melt until the last is gone", async () => {
    renderWithProviders(<DownjacketPage />);
    await scene();
    expect(await drawn()).toContain(fill(M.scene.left, { share: "100" }));
    press("Start");
    runOut();
    expect(await drawn()).toContain(fill(M.scene.after, { time: "32.1 h" }));
    expect(await drawn()).not.toContain(fill(M.scene.left, { share: "100" }));
  }, 60_000);

  it("sets up a case", async () => {
    renderWithProviders(<DownjacketPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(S.person_cold, S.ice_frozen, { loss: "99", spare: "96", air: "−10" });
  });

  it("previews the melting ice, no controls", async () => {
    renderWithProviders(<DownjacketPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
