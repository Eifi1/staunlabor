/**
 * The megaphone page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained; the tones of the buttons and what the funnel does with each; the two shapes; the check cases' "Set it up";
 * and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MegaphonePage, MegaphonePreview } from "./megaphone-page";

const X = E.megaphone;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const type = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("the funnel in front of a mouth", () => {
  it("draws the lobe and the charts, and explains every equation", async () => {
    renderWithProviders(<MegaphonePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain("3.1");
    expect(document.body.textContent).toContain(X.play.why.load);
  });

  it("aims a high tone, so that it carries far ahead and less far to the side", async () => {
    renderWithProviders(<MegaphonePage />);
    await scene();
    press(X.play.tone.high);
    expect(sliderText(X.play.pitch_hz)).toMatch(/^4.?000/);
    expect(status()).toContain("5.6");
    expect(document.body.textContent).toContain(X.play.why.aim);
    press(X.play.tone.aside);
    expect(sliderText(X.play.angle_deg)).toMatch(/^60/);
    expect(status()).toContain("0.29");
  });

  it("does little for a tone whose wave is long against the funnel", async () => {
    renderWithProviders(<MegaphonePage />);
    await scene();
    type(`${X.play.pitch_hz} (Hz)`, "100");
    expect(status()).toContain("1.2");
    expect(document.body.textContent).toContain(fill(X.play.why.little, { wave: "3.43" }));
  });

  it("blames the narrow opening, not the wave, where the wave is short", async () => {
    renderWithProviders(<MegaphonePage />);
    await scene();
    type(`${X.play.opening_cm} (cm)`, "6");
    type(`${X.play.length_cm} (cm)`, "100");
    type(`${X.play.pitch_hz} (Hz)`, "2522");
    expect(document.body.textContent).toContain(X.play.why.narrow);
    // A short one, whose wave is long: 100 cm of it let 4 dB more of such a tone out, 20 cm a quarter of a decibel.
    type(`${X.play.length_cm} (cm)`, "20");
    type(`${X.play.pitch_hz} (Hz)`, "100");
    expect(document.body.textContent).toContain(fill(X.play.why.little, { wave: "3.43" }));
  });

  it("names a cutoff for the flared funnel alone", async () => {
    renderWithProviders(<MegaphonePage />);
    await scene();
    expect(screen.queryByText(X.play.cutoff)).not.toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.shape_flared })));
    expect(screen.getByText(X.play.cutoff)).toBeInTheDocument();
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<MegaphonePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(X.play.pitch_hz)).toMatch(/^4.?000/);
    expect(sliderText(X.play.angle_deg)).toMatch(/^26/);
    act(() => fireEvent.click(buttons[2]));
    expect(sliderText(X.play.pitch_hz)).toMatch(/^500/);
    expect(screen.getByText(X.play.cutoff)).toBeInTheDocument();
  });

  it("previews the lobe, no controls", async () => {
    renderWithProviders(<MegaphonePreview />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
