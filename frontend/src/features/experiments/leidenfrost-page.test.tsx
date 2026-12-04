/**
 * The dancing drop's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the drop hanging over the plate at
 * 250 °C, let fall to float on its vapour, the plate turned below the point,
 * a plate whose point is higher, and the check cases' "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LeidenfrostPage } from "./leidenfrost-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const L = E.leidenfrost;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);
const hanging = (plate: string) => fill(L.view_hanging, { plate });
const fall = () => fireEvent.click(screen.getByRole("button", { name: L.play.drop }));

describe("the dancing drop", () => {
  it("hangs a 2 mm drop over the plate at 250 °C, every equation explained", async () => {
    renderWithProviders(<LeidenfrostPage />);
    expect(await screen.findByRole("img", { name: hanging("250") })).toBeInTheDocument();
    expect(screen.getByText(L.play.ready)).toBeInTheDocument();
    expect(screen.getByText(fill(L.play.caption, { radius: "2.0" }))).toBeInTheDocument();
    // Four in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(11);
  });

  it("lets the drop fall to float on 62 µm of vapour for 148 s", async () => {
    renderWithProviders(<LeidenfrostPage />);
    await screen.findByRole("img", { name: hanging("250") });
    fall();
    expect(screen.getByRole("img", { name: fill(L.view_floating, { plate: "250", film: "62" }) })).toBeInTheDocument();
    expect(screen.getByText(fill(L.play.floating, { film: "62", life: "148" }))).toBeInTheDocument();
  });

  it("touches the metal and boils away in 0.96 s on a plate turned down to 150 °C", async () => {
    renderWithProviders(<LeidenfrostPage />);
    await screen.findByRole("img", { name: hanging("250") });
    fall();
    setSlider(L.play.plate, "150");
    expect(await screen.findByText(fill(L.play.touching, { life: "0.96" }))).toBeInTheDocument();
    expect(screen.getByRole("img", { name: fill(L.view_touching, { plate: "150" }) })).toBeInTheDocument();
  });

  it("gives the longest life at the point, 225 s, against half a second just below it", async () => {
    renderWithProviders(<LeidenfrostPage />);
    await screen.findByRole("img", { name: hanging("250") });
    expect(screen.getByText(fill(L.change.at_point, { point: "193" }))).toBeInTheDocument();
    expect(screen.getByText("225")).toBeInTheDocument();
    expect(screen.getByText("0.52")).toBeInTheDocument();
    expect(screen.getByText(fill(L.change.ratio, { times: "436" }))).toBeInTheDocument();
  });

  it("lets a drop touch at 250 °C on a plate whose point is raised to 260 °C", async () => {
    renderWithProviders(<LeidenfrostPage />);
    await screen.findByRole("img", { name: hanging("250") });
    setSlider(L.change.point, "260");
    await screen.findByText(fill(L.change.at_point, { point: "260" }));
    fall();
    expect(await screen.findByRole("img", { name: fill(L.view_touching, { plate: "250" }) })).toBeInTheDocument();
  });

  it("sets the plate to 370 °C and lets a drop fall for the evaporation number's case", async () => {
    renderWithProviders(<LeidenfrostPage />);
    await screen.findByRole("img", { name: hanging("250") });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    fireEvent.click(buttons[1]);
    await waitFor(() => expect(sliderText(L.play.plate)).toMatch(/^370/));
    expect(screen.queryByText(L.play.ready)).not.toBeInTheDocument();
  });
});
