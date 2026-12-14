/**
 * The felt temperature against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the page's weather with the
 * thermometer's reading held, the reading out once the wind is turned, colder
 * air and a gale with their bands of risk, and a check case's "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ChillPage } from "./chill-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const C = E.chill;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);
const status = (air: string, wind: string, force: keyof typeof C.beaufort, felt: string) =>
  fill(C.play.status, { air, wind, force: C.beaufort[force], felt });
const face = () =>
  screen.findByRole("img", { name: fill(C.play.face_view, { air: "−5", wind: "30", skin: "6.0", loss: "352" }) });

describe("the felt temperature", () => {
  it("shows the face at −5 °C in a wind of 30 km/h, felt −13 °C, the thermometer's reading held", async () => {
    renderWithProviders(<ChillPage />);
    expect(await face()).toBeInTheDocument();
    expect(screen.getByText(status("−5", "30", "5", "−13"))).toBeInTheDocument();
    expect(screen.getByText(C.play.risk.moderate)).toBeInTheDocument();
    // The thermometer's reading is the page's question: held until the wind is turned.
    expect(screen.getByText(E.frame.held)).toBeInTheDocument();
    expect(screen.queryByText(C.figures.thermometer)).not.toBeInTheDocument();
    // The model's way of the heat: the skin at 6.0 °C, this model's still air −18.7 °C.
    expect(
      screen.getByRole("img", { name: fill(C.play.path_view, { skin: "6.0", air: "−5.0", felt: "−18.7" }) }),
    ).toBeInTheDocument();
    // Five on the page, six check cases.
    expect(legends()).toHaveLength(11);
  });

  it("tells the thermometer's reading once the wind is turned: still the air's −5 °C", async () => {
    renderWithProviders(<ChillPage />);
    await face();
    setSlider(C.play.wind, 60);
    expect(await screen.findByText(fill(C.play.thermometer, { air: "−5" }))).toBeInTheDocument();
    expect(screen.getByText(C.figures.thermometer)).toBeInTheDocument();
    expect(screen.getByText(status("−5", "60", "7", "−16"))).toBeInTheDocument();
  });

  it("names the high risk at −20 °C and 30 km/h, 10 to 30 minutes", async () => {
    renderWithProviders(<ChillPage />);
    await face();
    setSlider(C.play.air, -20);
    expect(await screen.findByText(status("−20", "30", "5", "−33"))).toBeInTheDocument();
    const freeze = fill(C.play.freeze, { low: "10", high: "30" });
    expect(screen.getByText(`${C.play.risk.high} ${freeze}`)).toBeInTheDocument();
  });

  it("warns that a gale can freeze skin faster: −30 °C and 60 km/h, felt −50", async () => {
    renderWithProviders(<ChillPage />);
    await face();
    setSlider(C.play.air, -30);
    setSlider(C.play.wind, 60);
    expect(await screen.findByText(status("−30", "60", "7", "−50"))).toBeInTheDocument();
    const freeze = fill(C.play.freeze, { low: "2", high: "5" });
    expect(screen.getByText(`${C.play.risk.severe} ${freeze} ${C.play.gusts}`)).toBeInTheDocument();
  });

  it("sets the weather service's case up: 0 °F and 15 mph, felt −29 °C", async () => {
    renderWithProviders(<ChillPage />);
    await face();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[3]);
    expect(await screen.findByText(status("−18", "24", "4", "−29"))).toBeInTheDocument();
  });
});
