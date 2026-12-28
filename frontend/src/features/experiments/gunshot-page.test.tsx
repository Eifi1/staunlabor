/**
 * The shot's page against the engine's defaults (`src/test/experiments.ts`): the scene, the chart and the lead, every equation explained; the
 * shot run to the gun's bang and again from the start; a bullet slower than sound and a microphone beside the cone; the check cases' "Set it
 * up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GunshotPage, GunshotPreview } from "./gunshot-page";

const X = E.gunshot;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** Restart runs the clock from the shot, whether it stood or ran. */
const shoot = () =>
  act(() => fireEvent.click(screen.getByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.restart })));
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};

/** Frames by hand, each a twentieth of a second: the page's clock stands until they come. */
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

describe("the crack before the shot", () => {
  it("draws the shot, the chart and the lead, every equation explained", async () => {
    renderWithProviders(<GunshotPage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_lead })).toBeInTheDocument();
    // Two in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.ready);
  });

  it("hears the bullet first and the gun 549 ms later, and again from the start", async () => {
    renderWithProviders(<GunshotPage />);
    await scene();
    shoot();
    // A quarter of the real pace: after 3 s the shot is 0.75 s old, the crack was there after 0.62.
    passSeconds(3);
    await says(S.cracked, { s: "0.62" });
    passSeconds(3);
    await says(S.done, { gap: "549", m: "400" });
    shoot();
    passSeconds(6);
    await says(S.done, { gap: "549", m: "400" });
  }, 180_000);

  it("hears only the gun where the bullet is slower than sound, and where the cone passes by", async () => {
    renderWithProviders(<GunshotPage />);
    await scene();
    setSlider(X.play.muzzle_m_s, "340");
    await says(S.ready);
    shoot();
    passSeconds(6);
    await says(S.done_slow, { s: "1.17" });
    setSlider(X.play.muzzle_m_s, "840");
    setSlider(X.play.beside_m, "200");
    setSlider(X.play.along_m, "50");
    shoot();
    passSeconds(4);
    await says(S.done_aside, { s: "0.60" });
  }, 180_000);

  it("sets up the recorded shot and the longest time, both heard to the end", async () => {
    renderWithProviders(<GunshotPage />);
    await scene();
    await setUp(1);
    await says(S.done, { gap: "4.3", m: "7.3" });
    await setUp(5);
    await says(S.done_far, { gap: "914", m: "1,000" });
  });

  it("previews the shot, no controls", async () => {
    renderWithProviders(<GunshotPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
