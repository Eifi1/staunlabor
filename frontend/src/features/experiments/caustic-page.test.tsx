/**
 * The heart in the coffee cup's page against a mocked engine whose answer is
 * the real engine's (`src/test/experiments.ts`): the sun's point half the
 * radius from the middle, held back until the light is tried, the lamp on
 * the rim's a third, the second reflection's on the light's side, the lamp
 * moved away, and the check cases' "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CausticPage } from "./caustic-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const status = (meet: string) => E.caustic.play.status.replace("{{meet}}", meet);
const second = (meet: string) => E.caustic.play.status_second.replace("{{meet}}", meet);
const choose = (group: string, option: string) =>
  fireEvent.click(within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name: option }));

describe("the heart in the coffee cup", () => {
  it("draws the cup in sunlight on a picture of 240 cells a side, every equation explained", async () => {
    const { container } = renderWithProviders(<CausticPage />);
    expect(await screen.findByRole("img", { name: E.caustic.cup_view })).toBeInTheDocument();
    const picture = container.querySelector("canvas");
    expect(picture?.getAttribute("width")).toBe("240");
    expect(picture?.getAttribute("height")).toBe("240");
    // Five in the model, five check cases.
    expect(legends()).toHaveLength(10);
  });

  it("draws the computed curve and rings where the middle rays meet only when asked", async () => {
    renderWithProviders(<CausticPage />);
    const cup = await screen.findByRole("img", { name: E.caustic.cup_view });
    expect(cup.querySelectorAll("polyline")).toHaveLength(0);
    fireEvent.click(screen.getByRole("switch", { name: E.caustic.play.curve }));
    expect(cup.querySelectorAll("polyline")).toHaveLength(1);
    choose(E.caustic.play.reflections, E.caustic.play.reflections_value["2"]);
    expect(cup.querySelectorAll("polyline")).toHaveLength(2);
  });

  it("holds back where the point lies until the light is tried, then says half the radius", async () => {
    renderWithProviders(<CausticPage />);
    await screen.findByRole("img", { name: E.caustic.cup_view });
    expect(screen.queryByText(status("0.50"))).not.toBeInTheDocument();
    setSlider(E.caustic.play.rays, "800");
    expect(await screen.findByText(status("0.50"))).toBeInTheDocument();
  });

  it("keeps the point where it is as the light goes round the cup", async () => {
    renderWithProviders(<CausticPage />);
    await screen.findByRole("img", { name: E.caustic.cup_view });
    showAnswer();
    setSlider(E.caustic.play.direction, "90");
    expect(sliderText(E.caustic.play.direction)).toContain("90");
    expect(screen.getByText(status("0.50"))).toBeInTheDocument();
  });

  it("brings the point to a third of the radius with a lamp on the rim", async () => {
    renderWithProviders(<CausticPage />);
    await screen.findByRole("img", { name: E.caustic.cup_view });
    choose(E.caustic.play.light, E.caustic.play.lights.lamp);
    expect(await screen.findByText(status("0.33"))).toBeInTheDocument();
  });

  it("says where the middle rays meet again after a second reflection, on the light's side", async () => {
    renderWithProviders(<CausticPage />);
    await screen.findByRole("img", { name: E.caustic.cup_view });
    choose(E.caustic.play.reflections, E.caustic.play.reflections_value["2"]);
    expect(await screen.findByText(second("0.25"))).toBeInTheDocument();
    choose(E.caustic.play.light, E.caustic.play.lights.lamp);
    expect(await screen.findByText(second("0.20"))).toBeInTheDocument();
  });

  it("moves the lamp's point towards the sun's as the lamp is moved away", async () => {
    renderWithProviders(<CausticPage />);
    await screen.findByRole("img", { name: E.caustic.cup_view });
    setSlider(E.caustic.change.distance, "10");
    // d/(2d + 1) of the radius: 10/21.
    expect(await screen.findByText(status("0.48"))).toBeInTheDocument();
    const kind = screen.getByRole("radiogroup", { name: E.caustic.play.light });
    expect(within(kind).getByRole("radio", { name: E.caustic.play.lights.lamp })).toBeChecked();
  });

  it("sets up the lamp on the rim of the cardioid case", async () => {
    renderWithProviders(<CausticPage />);
    await screen.findByRole("img", { name: E.caustic.cup_view });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    fireEvent.click(buttons[3]);
    const kind = screen.getByRole("radiogroup", { name: E.caustic.play.light });
    await waitFor(() => expect(within(kind).getByRole("radio", { name: E.caustic.play.lights.lamp })).toBeChecked());
    expect(await screen.findByText(status("0.33"))).toBeInTheDocument();
  });
});
