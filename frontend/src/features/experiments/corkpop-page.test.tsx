/**
 * The cork's page against the engine's defaults (`src/test/experiments.ts`): the bottle and its two charts, every equation explained; the pop
 * run to the end of the jet, again from the start, and from a cool bottle; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CorkpopPage, CorkpopPreview } from "./corkpop-page";

const X = E.corkpop;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const bottle = () => screen.findByRole("img", { name: X.view_scene });
/** Restart runs the clock from the cork's leaving, whether it stood or ran. */
const pop = () =>
  act(() => fireEvent.click(screen.getByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.restart })));
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};
/** The end from a bottle at 20 °C, and from one at 6 °C. */
const WARM = { ms: "0.75", cm: "1.2", kmh: "55", temp: "−89" };
const COOL = { ms: "0.50", cm: "0.5", kmh: "39", temp: "−78" };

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

describe("the pop of the cork", () => {
  it("draws the bottle and the charts, every equation explained", async () => {
    renderWithProviders(<CorkpopPage />);
    expect(await bottle()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_energy })).toBeInTheDocument();
    // Two in the model, four in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(S.ready, { bar: "7.6" });
  });

  it("runs until the gas is no longer faster than sound, and again from the start", async () => {
    renderWithProviders(<CorkpopPage />);
    await bottle();
    pop();
    passSeconds(2);
    const [, faster] = plain(S.jet).split("{{bar}}");
    expect(lines().some((line) => line.includes(faster.split("{{cm}}")[0]))).toBe(true);
    passSeconds(3);
    await says(S.freezes, WARM);
    pop();
    passSeconds(5);
    await says(S.freezes, WARM);
  }, 180_000);

  it("puts the cork back when the bottle changes, and leaves a cool bottle's gas too warm for dry ice", async () => {
    renderWithProviders(<CorkpopPage />);
    await bottle();
    pop();
    passSeconds(1);
    setSlider(X.play.temperature, "6");
    await says(S.ready, { bar: "4.7" });
    pop();
    passSeconds(4);
    await says(S.too_warm, COOL);
  }, 180_000);

  it("sets up the cool bottle at the end of its jet, and the bottle at 20 °C with its cork just out", async () => {
    renderWithProviders(<CorkpopPage />);
    await bottle();
    await setUp(2);
    await says(S.too_warm, COOL);
    await setUp(0);
    await says(S.ready, { bar: "7.6" });
  });

  it("previews the bottle, no controls", async () => {
    renderWithProviders(<CorkpopPreview paused />);
    expect(await bottle()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
