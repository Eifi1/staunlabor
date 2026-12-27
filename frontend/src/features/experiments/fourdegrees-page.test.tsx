/**
 * The page of water that swells as it cools against the engine's defaults (`src/test/experiments.ts`): the drawings, every
 * equation explained; the level sinking, turning and climbing; the flask changed; ice until the tube runs over and until
 * all is frozen; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FourdegreesPage, FourdegreesPreview } from "./fourdegrees-page";
import { useTried } from "./tried";

const F = E.fourdegrees;
const S = F.play.status;
/** A status line with its values. */
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
/** `textContent` keeps the hard spaces, as the catalogue has them. */
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const flask = () => screen.findByRole("img", { name: F.view.flask });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("water that swells as it cools", () => {
  it("draws the flask, the chart and the two packings, every equation explained, and waits at 12 °C", async () => {
    renderWithProviders(<FourdegreesPage />);
    expect(await flask()).toBeInTheDocument();
    for (const name of [F.view.chart, F.view.lattice]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    // The maker's readings from 0.5 to 12 °C.
    expect(screen.getAllByTestId("reading")).toHaveLength(24);
    await says(fill(S.contracts, { above: "56.4" }));
  });

  it("sinks, turns near 4.6 °C in laboratory glass and climbs again down to 0 °C", async () => {
    renderWithProviders(<FourdegreesPage />);
    await flask();
    setSlider(F.play.temperature, "4.6");
    await says(fill(S.lowest, { lowest: "4.6" }));
    setSlider(F.play.temperature, "4");
    await says(fill(S.vessel, { above: "0.4" }));
    setSlider(F.play.temperature, "0");
    await says(fill(S.swells, { above: "24.7" }));
  });

  it("turns at another temperature in another glass, without the maker's readings", async () => {
    renderWithProviders(<FourdegreesPage />);
    await flask();
    pick(F.play.vessels.glass);
    setSlider(F.play.temperature, "5.6");
    await says(fill(S.lowest, { lowest: "5.6" }));
    expect(screen.queryAllByTestId("reading")).toHaveLength(0);
    pick(F.play.vessels.quartz);
    setSlider(F.play.temperature, "4.1");
    await says(fill(S.lowest, { lowest: "4.1" }));
  });

  it("freezes at 0 °C, runs over and ends all ice; warming takes the ice away", async () => {
    renderWithProviders(<FourdegreesPage />);
    await flask();
    setSlider(F.play.frozen, "1");
    await says(fill(S.freezing, { share: "1.0", above: "153" }));
    expect(sliderText(F.play.temperature)).toMatch(/^0\.0/);
    expect(screen.queryByTestId("now")).not.toBeInTheDocument();
    setSlider(F.play.frozen, "3");
    await says(fill(S.over, { share: "3.0" }));
    setSlider(F.play.frozen, "100");
    await says(fill(S.solid, { metres: "12.9", spilled: "22.1" }));
    setSlider(F.play.temperature, "12");
    await says(fill(S.contracts, { above: "56.4" }));
    expect(sliderText(F.play.frozen)).toMatch(/^0\.0/);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<FourdegreesPage />);
    await flask();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await says(fill(S.lowest, { lowest: "5.6" }));
    act(() => fireEvent.click(buttons[4]));
    await says(fill(S.solid, { metres: "12.9", spilled: "22.1" }));
  });

  it("previews the flask, no controls", async () => {
    renderWithProviders(<FourdegreesPreview paused />);
    expect(await flask()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
