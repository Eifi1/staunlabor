/**
 * The page of white that is not a pure light against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation
 * explained; one colour through the second prism, all of them together and one taken out; the slit's run; the check cases' "Set it up"; and
 * the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { NewtonprismPage, NewtonprismPreview } from "./newtonprism-page";

const X = E.newtonprism;
const P = X.play;
const S = P.status;
const n = (value: number, digits = 0) => formatNumber(value, digits, "de-CH");
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = (arrangement: keyof typeof X.view_scene) => screen.findByRole("img", { name: X.view_scene[arrangement] });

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

describe("white is not a pure light", () => {
  it("fans the beam out, every equation explained, and has no slit to set yet", async () => {
    renderWithProviders(<NewtonprismPage />);
    expect(await scene("fan")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_strip_fan })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_turn })).toBeInTheDocument();
    // One in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(9);
    await says(S.fan, { mm: n(57), deg: n(1.6, 1) });
    expect(screen.queryByRole("slider", { name: P.nm })).not.toBeInTheDocument();
  });

  it("lets green through the slit, and green is all that comes to the wall", async () => {
    renderWithProviders(<NewtonprismPage />);
    await scene("fan");
    choose(P.arrangements.again);
    expect(await scene("again")).toBeInTheDocument();
    await says(S.again, { from: "537", to: "563", mm: "10" });
    expect(screen.getByTestId("end-colour")).toHaveAttribute("fill", "rgb(0 255 0)");
  });

  it("is white with all the colours, and orange without violet, blue and green", async () => {
    renderWithProviders(<NewtonprismPage />);
    await scene("fan");
    choose(P.arrangements.joined);
    await says(S.joined);
    expect(screen.getByTestId("end-colour")).toHaveAttribute("fill", "rgb(255 255 255)");
    choose(P.arrangements.without);
    setSlider(P.nm, 450);
    setSlider(P.width, 40);
    await says(S.without, { from: "400", to: "550" });
    expect(screen.getByTestId("end-colour")).toHaveAttribute("fill", "rgb(255 160 0)");
    setSlider(P.nm, 700);
    setSlider(P.width, 1);
    await says(S.without_little, { from: "682", to: "700" });
  });

  it("names under the drawings only what they show in each arrangement", async () => {
    renderWithProviders(<NewtonprismPage />);
    await scene("fan");
    const captions = () => Array.from(document.querySelectorAll("figcaption"), (f) => plain(f.textContent));
    expect(captions()).toEqual(expect.arrayContaining([plain(P.caption), plain(P.strip_captions.fan)]));
    for (const arrangement of ["again", "joined", "without"] as const) {
      choose(P.arrangements[arrangement]);
      await waitFor(() => expect(captions()).toContain(plain(P.strip_captions[arrangement])));
      expect(captions()).toContain(plain(P.caption_circle));
      expect(screen.getByRole("img", { name: X.view_strip })).toBeInTheDocument();
    }
  });

  it("runs the slit towards red until the reader takes it", async () => {
    renderWithProviders(<NewtonprismPage />);
    await scene("fan");
    choose(P.arrangements.again);
    const slider = () => Number.parseFloat(sliderText(P.nm) ?? "");
    act(() => fireEvent.click(screen.getByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.start })));
    passSeconds(2);
    expect(slider()).toBeGreaterThan(590);
    setSlider(P.nm, 450);
    passSeconds(1);
    expect(slider()).toBe(450);
  });

  it("sets up the last check case", async () => {
    renderWithProviders(<NewtonprismPage />);
    await scene("fan");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await says(S.again, { from: "537", to: "563", mm: "10" });
  });

  it("previews the slit's light, no controls", async () => {
    renderWithProviders(<NewtonprismPreview paused />);
    expect(await scene("again")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
