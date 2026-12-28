/**
 * The page of steering eight minutes late against the engine's defaults (`src/test/experiments.ts`): the scene and both charts, every
 * equation explained; a drive nobody stops, one stopped at first sight and too late, a slow one stopped in time; the Moon; the check cases'
 * "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DelayedroverPage, DelayedroverPreview } from "./delayedrover-page";

const X = E.delayedrover;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
/** The same where the running clock decides the number: the words before it. */
const begins = (line: string) =>
  waitFor(() => expect(lines().some((said) => said.startsWith(plain(line.split("{{")[0])))).toBe(true));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Restart runs the clock from the start, whether it stood or ran. */
const driveOff = () => press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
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

describe("steering eight minutes late", () => {
  it("draws the drive and both charts, every equation explained", async () => {
    renderWithProviders(<DelayedroverPage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_ways })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.ready, { m: "20" });
    expect(screen.getByRole("button", { name: X.play.stop })).toBeDisabled();
  });

  it("hits the rock two minutes before it is on the screen, stop or no stop", async () => {
    renderWithProviders(<DelayedroverPage />);
    await scene();
    driveOff();
    passSeconds(5);
    await begins(S.blind);
    // Fifty times as fast: after 13 s the drive is some 11 minutes old, the rock on the screen since 10.
    passSeconds(8);
    await says(S.seen);
    press(X.play.stop);
    await begins(S.sent);
    passSeconds(8);
    await says(S.hit_unseen, { early: "2 min 01 s" });
  }, 180_000);

  it("stops in time where the rover is slow enough for the delay", async () => {
    renderWithProviders(<DelayedroverPage />);
    await scene();
    press(X.play.slow);
    driveOff();
    // A hundred and ten times as fast: the rock comes on the screen after 8.1 s.
    passSeconds(9);
    await says(S.seen);
    press(X.play.stop);
    passSeconds(12);
    await begins(S.stopped);
  }, 180_000);

  it("tells of a guess, and of a rock seen in time that nobody stopped for", async () => {
    renderWithProviders(<DelayedroverPage />);
    await scene();
    setSlider(X.play.speed_cm_s, "0.5");
    driveOff();
    passSeconds(1);
    press(X.play.stop);
    passSeconds(8);
    await begins(S.guess.split("{{m}}")[0]);
    expect(lines().some((said) => said.endsWith(plain(S.guess.split("{{m}}")[1])))).toBe(true);
    setSlider(X.play.speed_cm_s, "4.2");
    setSlider(X.play.sight_m, "30");
    driveOff();
    passSeconds(21);
    await says(S.hit_none);
  }, 180_000);

  it("sets up the check cases, each stopped at first sight and shown at its end", async () => {
    renderWithProviders(<DelayedroverPage />);
    await scene();
    await setUp(0);
    await says(S.hit_late, { late: "5 min 19 s" });
    await setUp(2);
    await says(S.stopped, { m: "14.9" });
  });

  it("previews the drive, no controls", async () => {
    renderWithProviders(<DelayedroverPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
