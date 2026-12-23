/**
 * The hub gear's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the views and every equation explained; the hub's
 * three gears at 0.75, 1 and 1.33; the ring held, a quarter, and the carrier held,
 * backwards; one turn of the driver counted; three planets that do not stand
 * evenly, and no more than find room; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion: the wheels start at rest and
 * "one turn" goes straight to its end, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PlanetaryPage, PlanetaryPreview } from "./planetary-page";
import { useTried } from "./tried";

const P = E.planetary;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const roles = (held: string, driver: string, output: string) => fill(P.play.status.roles, { held, driver, output });
const status = () =>
  screen.getAllByRole("status").find((element) => element.textContent?.startsWith("Held:"))?.textContent;
const view = () => screen.findByRole("img", { name: P.view_gear });
/** Picks an option of one of the choices above the drawing. */
const pick = (group: string, name: string) =>
  act(() => fireEvent.click(within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("three gears in one hub", () => {
  it("draws the gear, its six ways and the rolling planet, every equation explained, in low gear", async () => {
    renderWithProviders(<PlanetaryPage />);
    await view();
    expect(screen.getByRole("img", { name: P.view_ways })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_roll })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(
      `${roles("sun", "ring", "carrier")} ${fill(P.play.status.on_slow, { turns: "0.75", torque: "1.33" })}`,
    );
  });

  it("shifts with the hub's buttons: straight through, then a third faster", async () => {
    renderWithProviders(<PlanetaryPage />);
    await view();
    pick(P.play.hub, P.play.gears.middle);
    await waitFor(() => expect(status()).toBe(`${roles("sun", "ring", "ring")} ${P.play.status.direct}`));
    expect(screen.getByText(P.play.no_hold)).toBeInTheDocument();
    pick(P.play.hub, P.play.gears.high);
    const fast = fill(P.play.status.on_fast, { turns: "1.33", torque: "0.75" });
    await waitFor(() => expect(status()).toBe(`${roles("sun", "carrier", "ring")} ${fast}`));
  });

  it("holds another part: a quarter with the ring held, backwards with the carrier held", async () => {
    renderWithProviders(<PlanetaryPage />);
    await view();
    pick(P.play.held, P.parts.ring);
    const quarter = fill(P.play.status.on_slow, { turns: "0.25", torque: "4.00" });
    await waitFor(() => expect(status()).toBe(`${roles("ring", "sun", "carrier")} ${quarter}`));
    pick(P.play.driver, P.parts.carrier);
    await waitFor(() => expect(status()).toContain(fill(P.play.status.on_fast, { turns: "4.00", torque: "0.25" })));
    pick(P.play.held, P.parts.carrier);
    const back = fill(P.play.status.back_slow, { turns: "0.33", torque: "3.00" });
    pick(P.play.driver, P.parts.sun);
    await waitFor(() => expect(status()).toBe(`${roles("carrier", "sun", "ring")} ${back}`));
  });

  it("counts one turn of the driver and 0.75 of the output, and starts over", async () => {
    renderWithProviders(<PlanetaryPage />);
    await view();
    const turned = (turns: string) => fill(P.play.turned, { turns });
    expect(screen.getAllByText(turned("0.00"))).toHaveLength(2);
    act(() => fireEvent.click(screen.getByRole("button", { name: P.play.once })));
    expect(await screen.findByText(turned("1.00"))).toBeInTheDocument();
    expect(screen.getByText(turned("0.75"))).toBeInTheDocument();
    pick(P.play.hub, P.play.gears.high);
    await waitFor(() => expect(screen.getAllByText(turned("0.00"))).toHaveLength(2));
  });

  it("says when planets do not stand evenly and offers no more than find room", async () => {
    renderWithProviders(<PlanetaryPage />);
    await view();
    setSlider(P.play.planets, 3);
    await waitFor(() => expect(status()).toContain(fill(P.play.status.uneven, { n: "3", places: "80" })));
    expect(screen.getByRole("slider", { name: P.play.planets })).toHaveAttribute("max", "5");
    setSlider(P.play.planets, 5);
    await waitFor(() => expect(sliderText(P.play.planets)).toMatch(/^5/));
    setSlider(P.play.planet, 30);
    await waitFor(() => expect(sliderText(P.play.planets)).toMatch(/^4/));
  });

  it("sets up the SW hub and the backwards gear from the examples", async () => {
    renderWithProviders(<PlanetaryPage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toContain(fill(P.play.status.on_fast, { turns: "1.38", torque: "0.72" })));
    expect(sliderText(P.play.planets)).toMatch(/^3/);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toContain(fill(P.play.status.back_slow, { turns: "0.43", torque: "2.33" })));
    expect(sliderText(P.play.sun)).toMatch(/^24/);
  });

  it("previews the low gear, no controls", async () => {
    renderWithProviders(<PlanetaryPreview paused />);
    expect(await view()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
