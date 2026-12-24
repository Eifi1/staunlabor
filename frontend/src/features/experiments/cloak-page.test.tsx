/**
 * The glass that vanishes in oil's page against a mocked engine whose answer is
 * the real engine's (`src/test/experiments.ts`): the tank, the rays and the
 * trick drawn, every equation explained; the rods in water in sight over 98.3
 * and 98.7 % of their width; "Match" giving the liquid the borosilicate glass's
 * 1.4713, its rods gone and the window glass left over 95.0 %; vegetable oil
 * leaving the borosilicate's edges, 13.0 %, and agreeing with it at 451 nm; one
 * colour's slider; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CloakPage, CloakPreview } from "./cloak-page";

const P = E.cloak;
const S = P.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: what is seen of each glass. */
const status = () =>
  screen.getAllByRole("status").find((element) => /rod/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const tank = () => screen.findByRole("img", { name: P.view_tank });

beforeEach(() => {
  mockExperiments();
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

describe("the glass that vanishes in oil", () => {
  it("draws the tank, the rays and the trick, every equation explained, the rods in sight in water", async () => {
    renderWithProviders(<CloakPage />);
    await tank();
    expect(screen.getByRole("img", { name: P.view_rays })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_trick })).toBeInTheDocument();
    // Seven in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(`${fill(S.boro_seen, { n: "98.3" })} ${fill(S.soda_seen, { n: "98.7" })}`);
    expect(sliderText(P.play.index)).toMatch(/^1\.3330\b/);
    expect(screen.getByText(P.model.r_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.model.colour_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.computed.numbers)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
  });

  it("“Match” gives the liquid the borosilicate glass's index: its rods vanish, the window glass stays", async () => {
    renderWithProviders(<CloakPage />);
    await tank();
    press(P.play.match);
    await waitFor(() => expect(status()).toBe(`${S.boro_gone} ${fill(S.soda_seen, { n: "95.0" })}`));
    expect(sliderText(P.play.index)).toMatch(/^1\.4713\b/);
    expect(screen.getByRole("button", { name: P.play.match })).toBeDisabled();
    expect((screen.getByLabelText(P.play.liquid) as HTMLSelectElement).value).toBe("boro");
  });

  it("vegetable oil leaves the borosilicate rods' edges and agrees with them at 451 nm", async () => {
    renderWithProviders(<CloakPage />);
    await tank();
    act(() => fireEvent.change(screen.getByLabelText(P.play.liquid), { target: { value: "oil" } }));
    await waitFor(() =>
      expect(status()).toBe(`${fill(S.boro_edges, { n: "13.0" })} ${fill(S.soda_seen, { n: "95.1" })}`),
    );
    expect(screen.getByText("451")).toBeInTheDocument();
  });

  it("one colour brings its slider, and the deep blue case sets it to 435.8 nm", async () => {
    renderWithProviders(<CloakPage />);
    await tank();
    expect(screen.queryByRole("slider", { name: P.play.wavelength })).not.toBeInTheDocument();
    pick(P.play.lights.one);
    await waitFor(() => expect(sliderText(P.play.wavelength)).toMatch(/^589\b/));
    pick(P.play.lights.white);
    await waitFor(() => expect(screen.queryByRole("slider", { name: P.play.wavelength })).not.toBeInTheDocument());
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(P.play.wavelength)).toMatch(/^436\b/));
  });

  it("sets up the rod in its own liquid, gone", async () => {
    renderWithProviders(<CloakPage />);
    await tank();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toBe(`${S.boro_gone} ${fill(S.soda_seen, { n: "95.0" })}`));
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(P.play.index)).toMatch(/^1\.0003\b/));
  });

  it("previews the liquid rising to the borosilicate glass's index, no controls", async () => {
    renderWithProviders(<CloakPreview paused />);
    expect(await tank()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
