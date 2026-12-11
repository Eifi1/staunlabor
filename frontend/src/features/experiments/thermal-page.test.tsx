/**
 * The heat picture's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the camera off until the reader has
 * guessed, the steel mug cool with the hand warm in it, the painted mugs
 * alike, water as warm as the room, and the check cases' "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ThermalPage } from "./thermal-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);
const cup = (name: keyof typeof E.thermal.in_text, seen: string, mirror: string, water = "60") =>
  fill(E.thermal.play.status_cup, { cup: E.thermal.in_text[name], true: water, seen, mirror });
const heat = (values: Record<string, string>) => fill(E.thermal.play.heat_view, values);

const cameraOn = async () => {
  fireEvent.click(await screen.findByRole("switch", { name: E.thermal.play.camera }));
};
const choose = (name: keyof typeof E.thermal.objects) =>
  fireEvent.click(
    within(screen.getByRole("radiogroup", { name: E.thermal.play.target })).getByRole("radio", {
      name: E.thermal.objects[name],
    }),
  );

describe("the heat picture", () => {
  it("starts with the camera off and the question open, every equation explained", async () => {
    renderWithProviders(<ThermalPage />);
    expect(await screen.findByRole("img", { name: E.thermal.play.off_view })).toBeInTheDocument();
    expect(screen.getByText(E.thermal.play.guess)).toBeInTheDocument();
    // What the camera shows is held back until it is on.
    expect(screen.queryByText(E.thermal.figures.seen)).not.toBeInTheDocument();
    // Five in the model, six check cases.
    expect(legends()).toHaveLength(11);
  });

  it("shows the steel mug near the room's warmth and the hand mirrored in it warmer than the hand", async () => {
    renderWithProviders(<ThermalPage />);
    await cameraOn();
    expect(
      await screen.findByRole("img", {
        name: heat({ black: "56.6", metal: "24.4", white: "56.6", glass: "58.3", hand: "33.8", room: "21.0" }),
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(cup("metal", "24.4", "35.9"))).toBeInTheDocument();
    choose("hand");
    expect(screen.getByText(fill(E.thermal.play.status_hand, { true: "34", seen: "33.8" }))).toBeInTheDocument();
  });

  it("reads the white mug as the black one, paint being paint to the camera", async () => {
    renderWithProviders(<ThermalPage />);
    await cameraOn();
    choose("black");
    expect(await screen.findByText(cup("black", "56.6", "57.6"))).toBeInTheDocument();
    choose("white");
    expect(screen.getByText(cup("white", "56.6", "57.6"))).toBeInTheDocument();
  });

  it("loses every mug in the room when the water is as warm as the room", async () => {
    renderWithProviders(<ThermalPage />);
    await cameraOn();
    setSlider(E.thermal.play.water, "21");
    expect(
      await screen.findByRole("img", {
        name: heat({ black: "21.0", metal: "21.0", white: "21.0", glass: "21.0", hand: "33.8", room: "21.0" }),
      }),
    ).toBeInTheDocument();
  });

  it("sets the steel mug up for the polished case, the camera on", async () => {
    renderWithProviders(<ThermalPage />);
    await screen.findByRole("img", { name: E.thermal.play.off_view });
    choose("glass");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[4]);
    expect(await screen.findByText(cup("metal", "24.4", "35.9"))).toBeInTheDocument();
  });
});
