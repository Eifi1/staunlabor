/**
 * The page "The star that trembles" against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`): the scene and the trick's chart, every equation
 * explained; too few nights; thirty nights folded on a wrong year and on the right one;
 * the search; an earth that 1995's instrument never finds; the long drawn path no wave
 * fits; a planet changed by hand and one seen from above; the check cases' "Set it up";
 * and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WobblePage, WobblePreview } from "./wobble-page";

const M = E.wobble;
const P = M.play;
/** The play's line under the controls. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.className.includes("text-primary"))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const planet = () => screen.getByRole("combobox", { name: P.world });
const choose = (name: string) => act(() => fireEvent.change(planet(), { target: { value: name } }));
/** Types a value into a slider's number box, as a reader does on a logarithmic track. */
const typeIn = (name: string, value: string, unit = "") => {
  const box = screen.getByRole("textbox", { name: unit ? `${name} (${unit})` : name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: M.view_scene });

beforeEach(() => mockExperiments());

describe("the star that trembles", () => {
  it("draws the scene and the trick's chart, every equation explained, and starts with too few nights", async () => {
    renderWithProviders(<WobblePage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_trials })).toBeInTheDocument();
    // Five in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toMatch(/^Nights so far: 1\. Through so few points/);
    expect(screen.getByRole("button", { name: P.search })).toBeDisabled();
    expect(screen.getByText(M.model.nights)).toBeInTheDocument();
    expect(screen.getByText(M.sweet.numbers)).toBeInTheDocument();
  });

  it("shows no wave on a wrong year, and 52 m/s and 0.43 Jupiters on the right one", async () => {
    renderWithProviders(<WobblePage />);
    await scene();
    typeIn(P.nights, "30");
    typeIn(P.trial, "3", P.days);
    await waitFor(() => expect(status()).toMatch(/^Folded on 3(\.00)? days no sure wave .* up to 100 % of cases/));
    typeIn(P.trial, "40", P.days);
    await waitFor(() => expect(status()).toMatch(/^Nights so far: 30, spread over 29 days/));
    typeIn(P.trial, "4.23", P.days);
    await waitFor(() => expect(status()).toMatch(/^A wave of 52(\.0)? m\/s every 4\.23 days .* at least 0\.433 /));
    expect(status()).toContain("137 earth masses");
  });

  it("finds the year by itself once there are nights enough", async () => {
    renderWithProviders(<WobblePage />);
    await scene();
    typeIn(P.nights, "30");
    await waitFor(() => expect(screen.getByRole("button", { name: P.search })).toBeEnabled());
    press(P.search);
    await waitFor(() => expect(status()).toMatch(/^A wave of 52\.1 m\/s every 4\.24 days/));
  });

  it("never finds an earth with the instrument of 1995, and with ESPRESSO after 488 readings", async () => {
    renderWithProviders(<WobblePage />);
    await scene();
    choose("earth");
    await waitFor(() => expect(screen.getAllByText(P.too_many)).toHaveLength(2));
    press(M.instruments.espresso);
    await waitFor(() => expect(screen.queryByText(P.too_many)).not.toBeInTheDocument());
    expect(screen.getByText("488")).toBeInTheDocument();
  });

  it("a planet changed by hand is the reader's own, and one seen from above stands still", async () => {
    renderWithProviders(<WobblePage />);
    await scene();
    expect(screen.queryByRole("option", { name: M.worlds.own })).not.toBeInTheDocument();
    act(() => {
      setSlider(P.incline, "0");
    });
    await waitFor(() => expect(planet()).toHaveValue("own"));
    expect(screen.getByText(M.scene.still)).toBeInTheDocument();
    expect(screen.getAllByText(P.too_many)).toHaveLength(2);
  });

  it("sets up the check cases: 1995's least mass, and the long drawn path that is no wave", async () => {
    renderWithProviders(<WobblePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toMatch(/^A wave of 55\.1 m\/s every 4\.23 days .* at least 0\.438 /));
    expect(planet()).toHaveValue("own");
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toMatch(/^Folded on 111 days there is order, but the points lie 8\.9 errors/));
    expect(planet()).toHaveValue("hd80606");
  });

  it("previews the nights, no controls", async () => {
    renderWithProviders(<WobblePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
