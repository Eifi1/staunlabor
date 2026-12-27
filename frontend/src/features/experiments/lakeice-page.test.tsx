/**
 * The lake's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained; the pitch by thickness and the times by distance; the crack run anew; the ice read back from a tone;
 * the sound off at first; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LakeicePage, LakeicePreview } from "./lakeice-page";

const X = E.lakeice;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** Types a value into a slider's number field: the tracks are logarithmic. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  act(() => {
    fireEvent.change(field, { target: { value } });
    fireEvent.blur(field);
  });
};

beforeEach(() => {
  mockExperiments();
});

describe("the lake that whistles", () => {
  it("draws the lake and the holes, every equation explained, the whistle down to 311 Hz", async () => {
    renderWithProviders(<LakeicePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Three in the model, one in how it is computed, two in the trick, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(X.play.status.far, { whistle: "0.13", top: "1,137", hz: "311", steady: "0.35" }));
    expect(screen.getByText(fill(X.scene.tone, { hz: "311" }))).toBeInTheDocument();
  });

  it("whistles lower in thicker ice, and hardly at all close by", async () => {
    renderWithProviders(<LakeicePage />);
    await scene();
    type(X.play.thickness_cm, "cm", "20");
    expect(status()).toContain(fill(X.play.status.far, { whistle: "0.13", top: "569", hz: "156", steady: "0.35" }));
    type(X.play.distance_m, "m", "10");
    expect(status()).toContain(fill(X.play.status.near, { ms: "7" }));
  });

  it("lets the ice crack anew from the time naught", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    try {
      renderWithProviders(<LakeicePage />);
      await scene();
      expect(screen.getByText("0.20 s")).toBeInTheDocument();
      act(() => fireEvent.click(screen.getByRole("button", { name: "Start" })));
      expect(screen.getByText("0.00 s")).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("reads the ice back from the film's tone", async () => {
    renderWithProviders(<LakeicePage />);
    await scene();
    // The checks below may show the same figure: one more of it than before.
    const before = screen.queryAllByText(/^4\.3/).length;
    act(() => fireEvent.click(screen.getByRole("button", { name: X.read.film })));
    expect(sliderText(X.read.tone_hz)).toMatch(/^725/);
    expect(screen.queryAllByText(/^4\.3/).length).toBeGreaterThan(before);
  });

  it("is silent at first", async () => {
    renderWithProviders(<LakeicePage />);
    await scene();
    expect(screen.getByRole("button", { name: X.play.listen })).toBeDisabled();
    expect(screen.getByRole("switch", { name: E.play.sound })).not.toBeChecked();
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<LakeicePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(sliderText(X.read.tone_hz)).toMatch(/^195/);
    expect(sliderText(X.play.thickness_cm)).toMatch(/^16\.0/);
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain(fill(X.play.status.far, { whistle: "0.07", top: "1,137", hz: "311", steady: "0.17" }));
  });

  it("previews the crack on its way, no controls", async () => {
    renderWithProviders(<LakeicePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
