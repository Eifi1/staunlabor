/**
 * The glass fibre's page against the engine's defaults (`src/test/experiments.ts`): the sea and its two charts, every equation explained; a
 * pulse without amplifiers down to its last photon, one that drowns in the amplifiers' own light and one that gets across; the check cases'
 * "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GlassfibrePage, GlassfibrePreview } from "./glassfibre-page";

const X = E.glassfibre;
const S = X.play.status;
const n = (value: number, digits = 0) => formatNumber(value, digits, "en");
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const sea = () => screen.findByRole("img", { name: X.view_scene });
/** Restart runs the pulse from its shore, whether it stood or ran. */
const send = () =>
  act(() => fireEvent.click(screen.getByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.restart })));
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};

/** Frames by hand, each a twentieth of a second, the longest step the page's clock takes: the page's clock stands until they come. */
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

describe("light under the ocean", () => {
  it("draws the sea and the charts, every equation explained", async () => {
    renderWithProviders(<GlassfibrePage />);
    expect(await sea()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_level })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_loss })).toBeInTheDocument();
    // Two in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.ready, { photons: n(780_288), km: n(6600) });
  });

  it("loses the pulse after 295 kilometres without amplifiers", async () => {
    renderWithProviders(<GlassfibrePage />);
    await sea();
    send();
    passSeconds(3);
    expect(lines().some((line) => line.includes(plain(S.way).split("{{passed}}")[0].split("{{photons}}")[1]))).toBe(
      true,
    );
    passSeconds(5);
    await says(S.dark_shore, { km: "295", span: n(6600) });
  }, 180_000);

  it("drowns it with 28 amplifiers and gets it across with 29", async () => {
    renderWithProviders(<GlassfibrePage />);
    await sea();
    setSlider(X.play.amplifiers, "28");
    send();
    passSeconds(8);
    await says(S.drowned, { km: n(5234), passed: "23" });
    setSlider(X.play.amplifiers, "29");
    await says(S.ready, { photons: n(780_288), km: n(6600) });
    send();
    passSeconds(8);
    await says(S.arrives, { ms: "32.3", times: "1.1" });
  }, 180_000);

  it("sets up the last photon, and the ocean with 65 amplifiers", async () => {
    renderWithProviders(<GlassfibrePage />);
    await sea();
    await setUp(4);
    await says(S.dark_shore, { km: "295", span: n(6600) });
    await setUp(5);
    await says(S.arrives, { ms: "32.3", times: "122" });
  });

  it("previews the sea, no controls", async () => {
    renderWithProviders(<GlassfibrePreview paused />);
    expect(await sea()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
