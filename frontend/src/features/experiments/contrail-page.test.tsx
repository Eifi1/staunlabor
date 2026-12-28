/**
 * The contrail's page against the engine's defaults (`src/test/experiments.ts`): the sky and both charts, every equation explained; the run to
 * its end; every sentence of the status line at a setting that gives it; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ContrailPage, ContrailPreview } from "./contrail-page";

const X = E.contrail;
const P = X.play;
const S = P.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const sky = () => screen.findByRole("img", { name: X.view_sky });
/** The trails in the sky: the white shapes, one at most for each jet. */
const trails = async () => (await sky()).querySelectorAll('path[fill-opacity="0.9"]');

/** Frames by hand, each a twentieth of a second. */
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

describe("the line in the sky", () => {
  it("draws the sky and both charts, every equation explained, and one line at the start", async () => {
    renderWithProviders(<ContrailPage />);
    expect(await sky()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_humidity })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_mixing })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(S.only_b_fades, { gap_b: "69", gone_b: "5.0 s", peak_a: "95.8" });
    expect(await trails()).toHaveLength(1);
  });

  it("tells when neither draws a line, when both do, and when the lines stay", async () => {
    renderWithProviders(<ContrailPage />);
    await sky();
    setSlider(P.height_km, "9.5");
    await says(S.none, { height: "9.50", peak_a: "79.7", peak_b: "86.9" });
    expect(await trails()).toHaveLength(0);
    setSlider(P.height_km, "10.5");
    await says(S.both_fades, { gap_a: "53", gap_b: "39", gone_a: "9.7 s", gone_b: "10 s" });
    setSlider(P.humidity_pct, "70");
    await says(S.both_stays, { gap_a: "49", gap_b: "37" });
    expect(await trails()).toHaveLength(2);
  });

  it("tells when only one draws a line, whichever it is", async () => {
    renderWithProviders(<ContrailPage />);
    await sky();
    setSlider(P.a_pct, "40");
    setSlider(P.b_pct, "23");
    await says(S.only_a_fades, { gap_a: "40", gone_a: "5.4 s", peak_b: "95.8" });
    setSlider(P.b_pct, "15");
    setSlider(P.humidity_pct, "62");
    await says(S.only_a_stays, { gap_a: "37", peak_b: "98.5" });
  });

  it("says no more than the thinning was measured when a line outlasts it", async () => {
    renderWithProviders(<ContrailPage />);
    await sky();
    setSlider(P.height_km, "11");
    setSlider(P.warmer_k, "-14");
    setSlider(P.humidity_pct, "50");
    const gone = fill(P.status_more.beyond, { time: "166 min" });
    const line = fill(S.both_fades, { gap_a: "16", gap_b: "13", gone_a: gone, gone_b: gone });
    await says(`${line} ${P.status_more.beyond_note}`);
  });

  it("says that the air is too thin above the band, where there would be a line lower down", async () => {
    renderWithProviders(<ContrailPage />);
    await sky();
    setSlider(P.height_km, "14");
    setSlider(P.humidity_pct, "0");
    setSlider(P.a_pct, "30");
    await says(`${S.none} ${P.status_more.thin_note}`, { height: "14.00", peak_a: "97.1", peak_b: "98.5" });
  });

  it("runs its minute to the end, by when a short line is gone", async () => {
    renderWithProviders(<ContrailPage />);
    await sky();
    setSlider(P.seconds, "57");
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.run })));
    // However many frames the run loses at its start, after five seconds it has ended.
    passSeconds(5);
    await waitFor(() => expect(sliderText(P.seconds)).toMatch(/^60/));
    expect(await trails()).toHaveLength(0);
  }, 60_000);

  it("holds still once the reader is in the field of the time, so that nothing writes over what he types", async () => {
    renderWithProviders(<ContrailPage />);
    await sky();
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.run })));
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
    act(() => fireEvent.focus(screen.getByRole("textbox", { name: `${P.seconds} (s)` })));
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
  });

  it("sets up the air saturated over water of the first check case", async () => {
    renderWithProviders(<ContrailPage />);
    await sky();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(P.humidity_pct)).toMatch(/^100/));
    expect(sliderText(P.height_km)).toMatch(/^9\.00/);
    expect(sliderText(P.a_pct)).toMatch(/^30/);
  });

  it("previews the sky, no controls", async () => {
    renderWithProviders(<ContrailPreview paused />);
    expect(await sky()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
