/**
 * The blood's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained, the sound off; nothing across the flow, blood running away, a peak read backwards and how more pulses
 * put it right; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BloodflowPage, BloodflowPreview } from "./bloodflow-page";

const X = E.bloodflow;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("blood one can hear", () => {
  it("draws the artery and the trick, every equation explained, the echo 2338 Hz higher, the sound off", async () => {
    renderWithProviders(<BloodflowPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.toward, { hz: "2,338", speed: "72" }));
    expect(screen.getByRole("switch", { name: E.play.sound })).not.toBeChecked();
  });

  it("falls silent across the flow and hears a lower echo beyond", async () => {
    renderWithProviders(<BloodflowPage />);
    await scene();
    setSlider(X.play.angle_deg, 90);
    expect(status()).toContain(S.silent);
    expect(screen.getByText(fill(X.scene.angle, { deg: "90" }))).toBeInTheDocument();
    // Neither a speed nor a limit for it.
    expect(screen.getAllByText(X.play.across)).toHaveLength(2);
    expect(screen.getByText(X.play.off_none)).toBeInTheDocument();
    setSlider(X.play.angle_deg, 120);
    expect(status()).toContain(fill(S.away, { hz: "2,338", speed: "72" }));
  });

  it("reads the peak backwards at 45 degrees, and right again with more pulses", async () => {
    renderWithProviders(<BloodflowPage />);
    await scene();
    setSlider(X.play.angle_deg, 45);
    expect(status()).toContain(fill(S.backwards, { hz: "3,306", limit: "3,000", read: "−59", speed: "72" }));
    setSlider(X.play.pulses_khz, 8);
    expect(status()).toContain(fill(S.toward, { hz: "3,306", speed: "72" }));
  });

  it("reads far too fast blood merely as slow", async () => {
    renderWithProviders(<BloodflowPage />);
    await scene();
    // 6494 Hz at 6000 pulses a second: 494 Hz, 15 cm/s.
    setSlider(X.play.peak_cm_s, 200);
    expect(status()).toContain(fill(S.slower, { hz: "6,494", limit: "3,000", read: "15", speed: "200" }));
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<BloodflowPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(X.play.angle_deg)).toMatch(/^0/);
    expect(status()).toContain(fill(S.toward, { hz: "649", speed: "20" }));
    act(() => fireEvent.click(buttons[3]));
    expect(status()).toContain(fill(S.backwards, { hz: "3,600", limit: "3,000", read: "−74", speed: "111" }));
  });

  it("previews the pulsing blood, no controls", async () => {
    renderWithProviders(<BloodflowPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
