/**
 * The stone dome's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the half sphere that cracks and the iron that holds it; the flat cap that pushes
 * outwards; the hole that gives way to a rising foot; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DomePage, DomePreview } from "./dome-page";

const D = E.dome;
const S = D.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: D.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("the dome that cracks at the foot", () => {
  it("draws the dome, its section and the trick, every equation explained", async () => {
    renderWithProviders(<DomePage />);
    await scene();
    expect(screen.getByRole("img", { name: D.view_section })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: D.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.pulled_stone, { deg: "51.8" }));
  });

  it("holds the half sphere with iron rings", async () => {
    renderWithProviders(<DomePage />);
    await scene();
    pick(D.play.rings_iron);
    expect(status()).toContain(fill(S.pulled_iron, { deg: "51.8", kn: "294" }));
  });

  it("does not crack as a flat cap, whose edge needs almost the same ring", async () => {
    renderWithProviders(<DomePage />);
    await scene();
    press(D.play.flat);
    expect(status()).toContain(S.pressed_stone);
    pick(D.play.rings_iron);
    expect(status()).toContain(fill(S.pressed_iron, { kn: "287" }));
  });

  it("starts the pull lower with a hole and a thin top, and lets the hole give way to the foot", async () => {
    renderWithProviders(<DomePage />);
    await scene();
    press(D.play.holed);
    expect(status()).toContain(fill(S.pulled_stone, { deg: "62.2" }));
    expect(sliderText(D.play.hole)).toMatch(/^15/);
    setSlider(D.play.foot, 20);
    expect(sliderText(D.play.hole)).toMatch(/^10/);
    expect(status()).toContain(S.pressed_stone);
  });

  it("sets the check cases up, with the iron where the case speaks of it", async () => {
    renderWithProviders(<DomePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(D.play.foot)).toMatch(/^60/);
    expect(status()).toContain(fill(S.pulled_iron, { deg: "51.8", kn: "225" }));
    act(() => fireEvent.click(buttons[4]));
    expect(status()).toContain(fill(S.pulled_stone, { deg: "60.0" }));
  });

  it("previews the dome, no controls", async () => {
    renderWithProviders(<DomePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
