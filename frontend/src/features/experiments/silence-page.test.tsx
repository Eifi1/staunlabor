/**
 * The page of silence from two sounds against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the three drawings, every equation explained; the
 * drone 38 decibels quieter at the start, 8.5 at 3000 Hz, 6 louder as it is; a whole swing
 * late silent for the tone and louder for the bang; the limits only where they hold; the
 * sound off until asked; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SilencePage, SilencePreview } from "./silence-page";

const T = E.silence;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: how loud it is at the ear and how late the counter-sound came. */
const says = (line: string, values: Record<string, string>) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(fill(line, values)),
  );
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });

beforeEach(() => {
  mockExperiments();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("silence from two sounds", () => {
  it("draws the waves, the chart and the room, every equation explained, the drone 38 dB quieter", async () => {
    renderWithProviders(<SilencePage />);
    await scene();
    expect(screen.getByRole("img", { name: T.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    await says(`${S.quieter} ${S.late}`, { db: "38.0", late: "0.2" });
    expect(screen.getByTestId("level")).toHaveTextContent("38.0 dB quieter");
    for (const [hz, cm] of [
      ["300", "10"],
      ["1,000", "3"],
      ["3,000", "1"],
    ]) {
      expect(screen.getByText(fill(T.trick.patch, { hz, cm }))).toBeInTheDocument();
    }
    // Nothing moves for a reader who asked for reduced motion, and nothing sounds.
    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  it("leaves over a third of a high whistle with the same delay", async () => {
    renderWithProviders(<SilencePage />);
    await scene();
    press("3,000 Hz");
    await says(`${S.quieter} ${S.late}`, { db: "8.5", late: "6.0" });
    expect(sliderText(T.play.pitch)).toMatch(/^3,?000\b/);
    press("100 Hz");
    await says(`${S.quieter} ${S.late}`, { db: "38.0", late: "0.2" });
  });

  it("is louder with the noise as it is, and says so when nothing is played", async () => {
    renderWithProviders(<SilencePage />);
    await scene();
    pick(T.play.counters.same);
    await says(`${S.louder} ${S.late}`, { db: "6.0", late: "0.2" });
    // The limits hold for the tone upside down alone.
    expect(screen.getAllByText(T.play.steady_note)).toHaveLength(2);
    pick(T.play.counters.off);
    await says(S.off, {});
    expect(screen.getByTestId("level")).toHaveTextContent(T.scene.even);
    expect(screen.queryByTestId("lateness")).not.toBeInTheDocument();
  });

  it("is silent again a whole swing late, but not for a bang", async () => {
    renderWithProviders(<SilencePage />);
    await scene();
    press(T.play.whole);
    await says(`${S.silent} ${S.late}`, { late: "100.0" });
    pick(T.play.kinds.knock);
    await says(`${S.louder} ${S.late}`, { db: "1.0", late: "100.0" });
  });

  it("needs the right strength and no delay for every pitch", async () => {
    renderWithProviders(<SilencePage />);
    await scene();
    setSlider(T.play.delay, 0);
    await says(`${S.silent} ${S.late}`, { late: "0.0" });
    expect(screen.getAllByText(T.play.every_note)).toHaveLength(2);
    setSlider(T.play.strength, 50);
    await says(`${S.quieter} ${S.late}`, { db: "6.0", late: "0.0" });
    expect(screen.getByText(T.play.never_note)).toBeInTheDocument();
  });

  it("sets up the ear on the other side and the late bang", async () => {
    renderWithProviders(<SilencePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await says(`${S.louder} ${S.late}`, { db: "6.0", late: "50.1" });
    act(() => fireEvent.click(buttons[4]));
    await says(`${S.louder} ${S.late}`, { db: "1.0", late: "100.0" });
  });

  it("previews the waves without controls", async () => {
    renderWithProviders(<SilencePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
