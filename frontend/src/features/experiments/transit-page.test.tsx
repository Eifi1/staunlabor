/**
 * The page "The shadow of another world" against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the star, the wobble and the trick's
 * chart, every equation explained; the planet before, in front of and past its star;
 * an earth that Kepler needs three transits for and the camera of 1999 a hundred and
 * fifty; 51 Pegasi b that never crosses; a planet changed by hand; the check cases'
 * "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TransitPage, TransitPreview } from "./transit-page";

const M = E.transit;
const P = M.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line under the controls. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.className.includes("text-primary"))?.textContent;
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (planet: string) =>
  act(() => fireEvent.change(screen.getByRole("combobox", { name: P.world }), { target: { value: planet } }));
/** Types a value into a slider's number box, as a reader does on a logarithmic track. */
const typeIn = (name: string, value: string, unit = "") => {
  const box = screen.getByRole("textbox", { name: unit ? `${name} (${unit})` : name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const star = () => screen.findByRole("img", { name: M.view_star });

beforeEach(() => mockExperiments());

describe("the shadow of another world", () => {
  it("draws the star, the wobble and the trick's chart, every equation explained, and starts before the transit", async () => {
    renderWithProviders(<TransitPage />);
    await star();
    expect(screen.getByRole("img", { name: M.view_wobble })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_fold })).toBeInTheDocument();
    // Seven in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(15);
    expect(status()).toBe(P.status.coming);
    expect(screen.getByText(M.model.limb_numbers)).toBeInTheDocument();
    expect(screen.getByText(M.sweet.numbers)).toBeInTheDocument();
  });

  it("dims the star by 1.6 % in the middle and gives the light back after it", async () => {
    renderWithProviders(<TransitPage />);
    await star();
    setSlider(P.hours, "0");
    await waitFor(() => expect(status()).toMatch(/1\.6\d* % of the light is missing/));
    setSlider(P.hours, "3.5");
    await waitFor(() => expect(status()).toBe(P.status.past));
    // Three transits with the camera of 1999: the signal is √3 of one's 39.
    typeIn(P.transits, "3");
    const found = fill(P.status.found, { n: "3", signal: "67.5" });
    await waitFor(() => expect(status()).toBe(`${P.status.past} ${found}`));
  });

  it("finds an earth with Kepler after three transits, and with the camera of 1999 after 150 years", async () => {
    renderWithProviders(<TransitPage />);
    await star();
    choose("earth");
    typeIn(P.transits, "1");
    const camera = fill(P.status.lost, { n: "1", signal: "0.581", needed: "150", years: "150" });
    await waitFor(() => expect(status()).toContain(camera));
    pick(M.instruments.kepler);
    const once = fill(P.status.lost, { n: "1", signal: "4.43", needed: "3", years: "3" });
    await waitFor(() => expect(status()).toContain(once));
    typeIn(P.transits, "3");
    await waitFor(() => expect(status()).toContain(fill(P.status.found, { n: "3", signal: "7.68" })));
  });

  it("51 Pegasi b never crosses: no light is missing, only the wobble gives it away", async () => {
    renderWithProviders(<TransitPage />);
    await star();
    choose("pegasi");
    const never = fill(P.status.never, { radii: "6.35", speed: "55.3" });
    await waitFor(() => expect(status()).toBe(never));
    expect(screen.getAllByText(P.no_transit)).toHaveLength(2);
  });

  it("a planet changed by hand is the reader's own, and a tilt of 8° takes it off the star", async () => {
    renderWithProviders(<TransitPage />);
    await star();
    expect(screen.queryByRole("option", { name: M.worlds.own })).not.toBeInTheDocument();
    typeIn(P.radius, "7", P.earth_radii);
    await waitFor(() => expect(screen.getByRole("combobox", { name: P.world })).toHaveValue("own"));
    expect(status()).toBe(P.status.coming);
    typeIn(P.tilt, "8", "°");
    await waitFor(() => expect(status()).toMatch(/^Seen from here this planet passes/));
  });

  it("sets up the depth of HD 209458 and Kepler's single earth", async () => {
    renderWithProviders(<TransitPage />);
    await star();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toContain("The signal is 4.43 times"));
    expect(screen.getByRole("combobox", { name: P.world })).toHaveValue("earth");
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toContain("Transits so far: 2."));
    expect(screen.getByRole("combobox", { name: P.world })).toHaveValue("osiris");
  });

  it("previews the transit, no controls", async () => {
    renderWithProviders(<TransitPreview paused />);
    expect(await star()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
