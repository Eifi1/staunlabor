/**
 * The page of the picture one can look round against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained, the ball hidden at first; the eye
 * moved past the card; the film broken and made whole; green and white light, none, and the beam from
 * straight behind; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HologramPage, HologramPreview } from "./hologram-page";

const X = E.hologram;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const told = (line: string) => screen.findByText(line);
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const eyeView = () => screen.getByRole("img", { name: X.view_eye });

beforeEach(() => mockExperiments());

describe("the picture one can look round", () => {
  it("draws the film, the view, the stripes and the trick, every equation explained, the ball hidden", async () => {
    renderWithProviders(<HologramPage />);
    await scene();
    for (const name of [X.view_eye, X.view_stripes, X.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(await told(P.status.hidden)).toBeInTheDocument();
    // The stripes opposite the card, in the magnified film and in the trick's middle patch.
    expect(screen.getAllByText(fill(X.trick.per_mm, { n: "1,117" }))).toHaveLength(2);
  });

  it("shows the ball to an eye that looks past the card, on either side", async () => {
    renderWithProviders(<HologramPage />);
    await scene();
    setSlider(P.eye, "44");
    expect(await told(fill(P.status.partly, { n: "75" }))).toBeInTheDocument();
    for (const eye of ["60", "-60"]) {
      setSlider(P.eye, eye);
      expect(await told(P.status.free)).toBeInTheDocument();
    }
  });

  it("breaks the film in half, looks past both from the wrong side, and makes it whole", async () => {
    renderWithProviders(<HologramPage />);
    await scene();
    expect(screen.getByRole("button", { name: P.whole })).toBeDisabled();
    press(P.break);
    await waitFor(() => expect(sliderText(P.piece)).toMatch(/^50\b/));
    setSlider(P.eye, "-60");
    expect(await told(P.status.none)).toBeInTheDocument();
    setSlider(P.eye, "60");
    expect(await told(P.status.free)).toBeInTheDocument();
    press(P.whole);
    await waitFor(() => expect(sliderText(P.piece)).toMatch(/^100\b/));
  });

  it("turns the picture in green light, smears it in white, shows nothing without", async () => {
    renderWithProviders(<HologramPage />);
    await scene();
    setSlider(P.colour, "532");
    const green = fill(P.status.colour, { deg: "7.4", deep: "96" });
    expect(await screen.findByText((text) => text.endsWith(green))).toBeInTheDocument();
    expect(eyeView().querySelectorAll('[data-part="card"]')).toHaveLength(1);
    choose(P.lamps.white);
    expect(await told(fill(P.status.white, { smear: "17.2", wide: "10.6" }))).toBeInTheDocument();
    expect(eyeView().querySelectorAll('[data-part="card"]')).toHaveLength(7);
    choose(P.lamps.off);
    expect(await told(P.status.off)).toBeInTheDocument();
    expect(eyeView().querySelectorAll('[data-part="card"]')).toHaveLength(0);
  });

  it("says of another colour only what its figures show", async () => {
    renderWithProviders(<HologramPage />);
    await scene();
    setSlider(P.colour, "634");
    expect(await told(`${P.status.hidden} ${fill(P.status.colour_turned, { deg: "0.1" })}`)).toBeInTheDocument();
    setSlider(P.beam, "20");
    setSlider(P.colour, "633");
    expect(await told(P.status.hidden)).toBeInTheDocument();
    setSlider(P.beam, "0");
    setSlider(P.colour, "532");
    const deep = fill(P.status.colour_deep, { deep: "95" });
    expect(await told(`${P.status.hidden} ${deep} ${P.status.glare}`)).toBeInTheDocument();
  });

  it("dazzles the eye with a beam from straight behind", async () => {
    renderWithProviders(<HologramPage />);
    await scene();
    expect(eyeView().querySelector('[data-part="glare"]')).toBeNull();
    setSlider(P.beam, "0");
    expect(await told(`${P.status.hidden} ${P.status.glare}`)).toBeInTheDocument();
    expect(eyeView().querySelector('[data-part="glare"]')).not.toBeNull();
  });

  it("sets up the eye that sees half the ball, and the two millimetres of film", async () => {
    renderWithProviders(<HologramPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(await told(fill(P.status.partly, { n: "50" }))).toBeInTheDocument();
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(P.piece)).toMatch(/^2\b/));
  });

  it("previews the eye wandering, no controls", async () => {
    renderWithProviders(<HologramPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
