/**
 * The page of the thin shield against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the column, the profiles and the trick drawn, every equation
 * explained; the balance told with what the chlorine takes; more chlorine, a low sun and oxygen
 * alone tell another; the shield begun from nothing; the check cases' "Set it up"; the preview.
 *
 * The twenty days a shield takes to grow are the engine's tests' matter, not waited for here.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { OzonePage, OzonePreview } from "./ozone-page";

const O = E.ozone;
const S = O.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's own line: the check cases have a status of their own. */
const status = () => document.querySelector("p[role=status]") as HTMLElement;
const says = (line: string) => waitFor(() => expect(status()).toHaveTextContent(line));
const balance = (mm: string, uvb: string) => fill(S.balance, { mm, uvb });
const chlorine = (high: string, all: string) => fill(S.chlorine, { high, all });
const press = (name: string | RegExp) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: O.view_scene });
/** How high the pressed ozone stands, in the drawing's units. */
const pressed = () => Number(screen.getByTestId("pressed").getAttribute("height"));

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

describe("the thin shield", () => {
  it("draws the column, the profiles and the trick, every equation explained", async () => {
    renderWithProviders(<OzonePage />);
    await scene();
    expect(screen.getByRole("img", { name: O.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: O.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(`${balance("2.5", "6.2")} ${chlorine("29", "0.6")}`);
    expect(screen.getByText(O.sweet.back)).toBeInTheDocument();
  });

  it("loses more at 40 km to more chlorine and says nothing of it where there is none", async () => {
    renderWithProviders(<OzonePage />);
    await scene();
    setSlider(O.play.chlorine, "20");
    await says(chlorine("74", "2.9"));
    setSlider(O.play.chlorine, "0");
    await waitFor(() => expect(status().textContent).toBe(balance("2.6", "6.1")));
  });

  it("lets hardly any 300 nm through under a low sun", async () => {
    renderWithProviders(<OzonePage />);
    await scene();
    setSlider(O.play.sun, "10");
    await says(balance("2.5", "< 0.1"));
  });

  it("piles up more from oxygen alone, without chlorine, and brings the chlorine back with the other air", async () => {
    renderWithProviders(<OzonePage />);
    await scene();
    setSlider(O.play.chlorine, "20");
    await says(chlorine("74", "2.9"));
    const real = pressed();
    pick(O.play.airs.oxygen);
    await waitFor(() => expect(pressed()).toBeGreaterThan(2.5 * real));
    await waitFor(() => expect(status().textContent).toBe(balance("6.6", "0.1")));
    pick(O.play.airs.real);
    await says(chlorine("74", "2.9"));
  });

  it("begins again without ozone and goes back to the balance", async () => {
    renderWithProviders(<OzonePage />);
    await scene();
    press(/start again/i);
    await waitFor(() => expect(status()).not.toHaveTextContent(/In balance/));
    press(O.play.balance);
    await says(balance("2.5", "6.2"));
  });

  it("sets up a check case's sky in its balance", async () => {
    renderWithProviders(<OzonePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(balance("2.5", "9.0"));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status().textContent).toBe(balance("6.6", "0.1")));
    expect(screen.getByRole("radio", { name: O.play.airs.oxygen })).toBeChecked();
  });

  it("previews the shield, no controls", async () => {
    renderWithProviders(<OzonePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(pressed()).toBeGreaterThan(0);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
