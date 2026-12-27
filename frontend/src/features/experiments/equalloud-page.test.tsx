/**
 * The page "Equally loud is not equally strong" against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the bass behind at the start and every equation
 * explained; the knob down to where the bass is gone, and up again; other pitches; the
 * A-weighting; the sound off until asked; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EqualloudPage, EqualloudPreview } from "./equalloud-page";
import { HZ } from "./simulate/equalloud";

const Q = E.equalloud;
const P = Q.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(document.querySelector("p[role=status]")?.textContent).toBe(fill(line, values)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const view = () => screen.findByRole("img", { name: Q.view });
/** The pitch's slider runs over the standard's 29 pitches. */
const pitch = (hz: number) => setSlider(P.pitch, HZ.indexOf(hz));

beforeEach(() => {
  mockExperiments();
});

describe("equally loud is not equally strong", () => {
  it("shows the bass behind after 30 dB, every equation explained, silent until asked", async () => {
    renderWithProviders(<EqualloudPage />);
    await view();
    expect(screen.getByRole("img", { name: Q.view_knob })).toBeInTheDocument();
    await says(P.status.less, { down: "30", quiet: "50", hz: "50", phon: "30.7", missing: "12.2" });
    expect(screen.getByRole("switch", { name: E.play.sound })).not.toBeChecked();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
  });

  it("turns down until the bass is gone, and up again until both are equally loud", async () => {
    renderWithProviders(<EqualloudPage />);
    await view();
    press(P.quieter);
    await says(P.status.faint, { down: "40", quiet: "40", hz: "50" });
    expect(screen.getByText(P.faint_note)).toBeInTheDocument();
    press(P.quieter);
    press(P.quieter);
    await says(P.status.silent, { down: "60", quiet: "20", hz: "50" });
    expect(screen.getByText(P.silent_note)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.quieter })).toBeDisabled();
    setSlider(P.down, 0);
    await says(P.status.equal, { quiet: "80", hz: "50", power: "149" });
    expect(screen.getByRole("button", { name: P.louder })).toBeDisabled();
    press(P.again);
    await says(P.status.less, { down: "30", quiet: "50", hz: "50", phon: "30.7", missing: "12.2" });
  });

  it("compares other pitches: one that comes out louder, and 1000 Hz with itself", async () => {
    renderWithProviders(<EqualloudPage />);
    const drawing = await view();
    expect(drawing.querySelectorAll("rect")).toHaveLength(2);
    setSlider(P.down, 60);
    pitch(3150);
    await says(P.status.more, { down: "60", quiet: "20", hz: "3150", phon: "22.6", missing: "2.82" });
    pitch(1000);
    await says(P.status.compared, { quiet: "20" });
    expect(drawing.querySelectorAll("rect")).toHaveLength(0);
  });

  it("keeps the 1000 Hz tone at 20 phon when both start more quietly", async () => {
    renderWithProviders(<EqualloudPage />);
    await view();
    setSlider(P.loud, 40);
    await waitFor(() => expect(sliderText(P.down)).toMatch(/^20\b/));
  });

  it("calls a tone just under 20 phon almost equally loud, not gone", async () => {
    renderWithProviders(<EqualloudPage />);
    await view();
    setSlider(P.loud, 40);
    setSlider(P.down, 20);
    pitch(800);
    await says(P.status.close_faint, { down: "20", quiet: "20", hz: "800" });
    pitch(50);
    await says(P.status.faint, { down: "20", quiet: "20", hz: "50" });
  });

  it("lays the A-weighting over the lines on request", async () => {
    renderWithProviders(<EqualloudPage />);
    const drawing = await view();
    const lines = drawing.querySelectorAll("path").length;
    act(() => fireEvent.click(screen.getByRole("switch", { name: P.weighting })));
    expect(drawing.querySelectorAll("path")).toHaveLength(lines + 1);
  });

  it("sets up a check case: 20 Hz at 40 phon takes almost a million times the power", async () => {
    renderWithProviders(<EqualloudPage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(P.pitch)).toBe("20 Hz"));
    expect(sliderText(P.loud)).toMatch(/^40\b/);
    expect(sliderText(P.down)).toMatch(/^0\b/);
  });

  it("previews the two tones, no controls", async () => {
    renderWithProviders(<EqualloudPreview paused />);
    expect(await view()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
