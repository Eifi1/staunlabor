/**
 * The page of the aerial against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained; what a rod as long as a phone gets of FM radio, bare and with a coil; the fitting length at every
 * radio; too long, a full wave, one and a half; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AntennaPage, AntennaPreview } from "./antenna-page";

const X = E.antenna;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const coil = () => act(() => fireEvent.click(screen.getByRole("switch", { name: X.play.coil })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const type = (label: string, value: string) => {
  const field = screen.getByRole("textbox", { name: label });
  act(() => {
    fireEvent.change(field, { target: { value } });
    fireEvent.blur(field);
  });
};
const cut = (cm: string) => type(`${X.play.length} (cm)`, cm);

beforeEach(() => {
  mockExperiments();
});

describe("the aerial", () => {
  it("draws the rod, the curve and the five rods, every equation explained, next to nothing arriving", async () => {
    renderWithProviders(<AntennaPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_rods })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.short, { got: "0.003" }));
    expect(screen.getByRole("radio", { name: X.play.services.fm })).toBeChecked();
  });

  it("fits the rod at 144 cm for FM radio and at 8 cm for the phone, 99 percent at both", async () => {
    renderWithProviders(<AntennaPage />);
    await scene();
    press(X.play.fit);
    expect(status()).toContain(fill(S.fits, { got: "99" }));
    expect(sliderText(X.play.length)).toMatch(/^144\.0/);
    pick(X.play.services.phone1800);
    // The radio's rod is longer than the model reckons there: kept to one and a half waves.
    expect(sliderText(X.play.length)).toMatch(/^25\.0/);
    press(X.play.fit);
    expect(status()).toContain(fill(S.fits, { got: "99" }));
    expect(sliderText(X.play.length)).toMatch(/^8\.0/);
  });

  it("brings the short rod into step with a coil, 2 percent instead of 0.003", async () => {
    renderWithProviders(<AntennaPage />);
    await scene();
    coil();
    expect(status()).toContain(fill(S.coil, { got: "2.0", bare: "0.003" }));
    // A rod that fits needs none.
    press(X.play.fit);
    expect(status()).toContain(fill(S.fits, { got: "99" }));
  });

  it("tells a rod too long, one full wave long and one and a half", async () => {
    renderWithProviders(<AntennaPage />);
    await scene();
    cut("200");
    expect(status()).toContain(S.long.split("{{got}}")[0]);
    cut("299.8");
    expect(status()).toContain(S.full);
    cut("435");
    expect(status()).toContain(S.three.split("{{got}}")[0]);
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<AntennaPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toContain(fill(S.fits, { got: "92" }));
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(X.play.length)).toMatch(/^30\.0/);
    expect(status()).toContain(fill(S.short, { got: "0.030" }));
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain(fill(S.coil, { got: "12", bare: "0.030" }));
  });

  it("previews the rod, no controls", async () => {
    renderWithProviders(<AntennaPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
