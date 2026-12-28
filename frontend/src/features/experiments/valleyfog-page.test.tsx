/**
 * The valley's page against the engine's defaults (`src/test/experiments.ts`): the valley and its two charts, every equation explained; the
 * clock run through the first night; December's fog that stays and the plain without any; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ValleyfogPage, ValleyfogPreview } from "./valleyfog-page";

const X = E.valleyfog;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const valley = () => screen.findByRole("img", { name: X.view_scene });
const page = () => plain(document.body.textContent);
const restart = () =>
  act(() => fireEvent.click(screen.getByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.restart })));
const december = () => act(() => fireEvent.click(screen.getByRole("radio", { name: "Dec" })));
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

describe("grey below, sun above", () => {
  it("draws the valley and the charts, every equation explained", async () => {
    renderWithProviders(<ValleyfogPage />);
    expect(await valley()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_profile })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_days })).toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(S.none, { floor: "10.0", hut: "6.1" });
    expect(page()).toContain(plain(fill(X.play.first_fog.gone, { from: "1.8", until: "18.2" })));
  });

  it("fills the valley with cold air, then with fog, as the clock runs", async () => {
    renderWithProviders(<ValleyfogPage />);
    await valley();
    restart();
    passSeconds(3);
    const [before] = plain(S.fog_night).split("{{fog}}");
    expect(lines().some((line) => line.startsWith(before))).toBe(true);
  }, 180_000);

  it("shows the sun at the hut over the fog after the first sunrise, and none of it by the afternoon", async () => {
    renderWithProviders(<ValleyfogPage />);
    await valley();
    setSlider(X.play.hours, 13.5);
    const [, sunny] = plain(S.fog_day).split("{{floor}}");
    await waitFor(() => expect(lines().some((line) => line.includes(sunny.split("{{hut}}")[0]))).toBe(true));
    setSlider(X.play.hours, 22);
    await says(S.none, { floor: "10.0", hut: "6.1" });
  });

  it("keeps December's fog for three days, and has none on a dry plain", async () => {
    renderWithProviders(<ValleyfogPage />);
    await valley();
    december();
    await waitFor(() => expect(page()).toContain(plain(fill(X.play.first_fog.stays, { from: "1.8" }))));
    setSlider(X.play.gap, 10);
    setSlider(X.play.floor, 100);
    await waitFor(() => expect(page()).toContain(plain(X.play.first_fog.none)));
  });

  it("sets up the dry plain at its first sunrise", async () => {
    renderWithProviders(<ValleyfogPage />);
    await valley();
    await setUp(4);
    await waitFor(() => expect(page()).toContain(plain(X.play.first_fog.none)));
    const [before] = plain(S.pool).split("{{lid}}");
    expect(lines().some((line) => line.startsWith(`${before}322`))).toBe(true);
  });

  it("previews the valley, no controls", async () => {
    renderWithProviders(<ValleyfogPreview paused />);
    expect(await valley()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
