/**
 * The pinhole's page against the engine's defaults (`src/test/experiments.ts`): the three drawings, every equation explained; the
 * screen taken from the hole's shape to the Sun's and back; the Moon before the Sun; the best hole; a hole too fine for any picture;
 * the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the screen goes straight to its place, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PinholePage, PinholePreview } from "./pinhole-page";
import { useTried } from "./tried";

const P = E.pinhole;
const L = P.play.status;
/** A line with its values and plain spaces, as the page's text is compared here. */
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)
    .replaceAll("\u00a0", " ");
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => element.textContent?.replaceAll("\u00a0", " "))).toContain(
      fill(line, values),
    ),
  );
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const spot = () => screen.findByRole("img", { name: P.view_spot });

beforeEach(() => {
  useTried.getState().forget();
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

describe("the spot of light that is a Sun", () => {
  it("draws the spot, the widths and the discs, every equation explained, the hole's shape on the screen", async () => {
    renderWithProviders(<PinholePage />);
    expect(await spot()).toBeInTheDocument();
    for (const name of [P.view_widths, P.view_discs]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    await says(L.hole, { hole: "10.0 mm", sun: "4.7 mm" });
    expect(screen.queryByTestId("moon")).not.toBeInTheDocument();
  });

  it("turns the triangle into the Sun ten metres away, and back", async () => {
    renderWithProviders(<PinholePage />);
    await spot();
    press(P.play.further);
    await says(L.sun, { sun: "93.0 mm", blur: "10.1 mm" });
    press(P.play.nearer);
    await says(L.hole, { hole: "10.0 mm", sun: "4.7 mm" });
  });

  it("puts the Moon before the Sun, and its picture on its head", async () => {
    renderWithProviders(<PinholePage />);
    await spot();
    press(P.play.further);
    press(P.play.moon_on);
    await says(L.eclipsed, { sun: "93.0 mm", blur: "10.1 mm" });
    expect(screen.getByTestId("moon")).toBeInTheDocument();
    setSlider(P.play.covered, "95");
    await says(L.faint, { sun: "93.0 mm", finest: "4.7 mm", blur: "10.1 mm" });
    press(P.play.moon_off);
    await says(L.sun, { sun: "93.0 mm", blur: "10.1 mm" });
  });

  it("finds the best hole for the distance", async () => {
    renderWithProviders(<PinholePage />);
    await spot();
    press(P.play.further);
    press(P.play.best);
    await waitFor(() => expect(sliderText(P.play.hole)).toContain("3.66"));
    expect(screen.getByRole("button", { name: P.play.best })).toBeDisabled();
  });

  it("has no picture left behind a hole of a tenth of a millimetre", async () => {
    renderWithProviders(<PinholePage />);
    await spot();
    const field = screen.getByRole("textbox", { name: `${P.play.hole} (mm)` });
    fireEvent.change(field, { target: { value: "0.1" } });
    fireEvent.blur(field);
    await says(L.washed, { spread: "6.7 mm", sun: "4.7 mm" });
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<PinholePage />);
    await spot();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(L.sun, { sun: "55.8 cm", blur: "15.9 mm" });
    act(() => fireEvent.click(buttons[4]));
    await says(L.mixed, { hole: "10.0 mm", sun: "10.0 mm" });
  });

  it("previews the spot, no controls", async () => {
    renderWithProviders(<PinholePreview paused />);
    expect(await spot()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
