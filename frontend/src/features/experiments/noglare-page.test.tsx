/**
 * The glasses' page against the engine's defaults (`src/test/experiments.ts`): the four drawings, every equation explained; the layer put
 * on and taken off; the ideal material, which leaves nothing at the colour followed; titanium dioxide, which mirrors; a layer half a
 * wave thick, which does nothing; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the layer is there at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { NoglarePage, NoglarePreview } from "./noglare-page";
import { useTried } from "./tried";

const P = E.noglare;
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
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const glasses = () => screen.findByRole("img", { name: P.view_glasses });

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

describe("the glasses without reflections", () => {
  it("draws the glasses, the waves and the charts, every equation explained, both lenses bare at first", async () => {
    renderWithProviders(<NoglarePage />);
    expect(await glasses()).toBeInTheDocument();
    for (const name of [P.view_waves, P.view_colours, P.view_thickness]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(L.bare, { bare: "4.26" });
    expect(screen.getByTestId("mirrored-coated").getAttribute("fill")).toBe(
      screen.getByTestId("mirrored-bare").getAttribute("fill"),
    );
    expect(screen.getByRole("button", { name: P.play.strip })).toBeDisabled();
  });

  it("puts a quarter wave on, which leaves 1.26 per cent, and takes it off again", async () => {
    renderWithProviders(<NoglarePage />);
    await glasses();
    press(P.play.grow);
    await says(L.less, { wave: "550", share: "1.26", bare: "4.26", visible: "1.30" });
    expect(screen.getByRole("button", { name: P.play.quarter })).toBeDisabled();
    press(P.play.strip);
    await says(L.bare, { bare: "4.26" });
  });

  it("cancels the green with the ideal material and mirrors with titanium dioxide", async () => {
    renderWithProviders(<NoglarePage />);
    await glasses();
    pick(P.play.ideal);
    await says(L.gone, { wave: "550", visible: "0.06" });
    pick(P.play.titania);
    await says(L.more, { wave: "550", share: "33.92", bare: "4.26", visible: "33.64" });
  });

  it("changes nothing at half a wave", async () => {
    renderWithProviders(<NoglarePage />);
    await glasses();
    const field = screen.getByRole("textbox", { name: `${P.play.thickness} (nm)` });
    fireEvent.change(field, { target: { value: "199.3" } });
    fireEvent.blur(field);
    await says(L.same, { wave: "550", bare: "4.26", visible: "4.10" });
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<NoglarePage />);
    await glasses();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(L.bare, { bare: "4.00" });
    act(() => fireEvent.click(buttons[1]));
    await says(L.less, { wave: "550", share: "1.26", bare: "4.26", visible: "1.30" });
  });

  it("previews the glasses, no controls", async () => {
    renderWithProviders(<NoglarePreview paused />);
    expect(await glasses()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
