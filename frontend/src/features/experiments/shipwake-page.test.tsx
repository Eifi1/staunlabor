/**
 * The page on the V behind the ship against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the duck's strongest waves close to the edge, the
 * speedboat's far inside; the sum stopped before the V stands; a check case's "Set it up"; the preview.
 *
 * Nothing moves until Start is pressed, so what is read waits for no frame.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ShipwakePage, ShipwakePreview } from "./shipwake-page";

const X = E.shipwake;
const P = X.play;
/** The words with their values, the no-break spaces as plain ones: so the search by text reads the page's. */
const fill = (words: string, values: Record<string, string> = {}) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), words)
    .replaceAll("\u00a0", " ");
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const water = () => screen.findByRole("img", { name: X.view_water });

beforeEach(() => {
  mockExperiments();
});

describe("the V behind the ship", () => {
  it("draws the water, the strengths and the circles, every equation explained, the duck's V close to its edge", async () => {
    renderWithProviders(<ShipwakePage />);
    await water();
    expect(screen.getByRole("img", { name: X.view_strength })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_circles })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(screen.getByText(fill(P.status.close, { deg: "17.6" }))).toBeInTheDocument();
  });

  it("draws a V as wide behind the tanker, a narrower one to the eye behind the speedboat", async () => {
    renderWithProviders(<ShipwakePage />);
    await water();
    pick(P.crafts.tanker);
    expect(await screen.findByText(fill(P.status.close, { deg: "17.6" }))).toBeInTheDocument();
    pick(P.crafts.speedboat);
    expect(await screen.findByText(fill(P.status.narrow, { deg: "6.1", wide: "12" }))).toBeInTheDocument();
  });

  it("says that a push slow for its size makes waves as strong in the middle", async () => {
    renderWithProviders(<ShipwakePage />);
    await water();
    type(P.speed, "km/h", "1.6");
    expect(await screen.findByText(fill(P.status.even, { deg: "10.2" }))).toBeInTheDocument();
  });

  it("has no V while the waves of its edge are missing", async () => {
    renderWithProviders(<ShipwakePage />);
    await water();
    type(P.upto, "°", "20");
    expect(await screen.findByText(P.status.few)).toBeInTheDocument();
    type(P.upto, "°", "45");
    expect(await screen.findByText(P.status.most)).toBeInTheDocument();
    type(P.upto, "°", "90");
    expect(await screen.findByText(fill(P.status.close, { deg: "17.6" }))).toBeInTheDocument();
  });

  it("sets a check case up: the speedboat", async () => {
    renderWithProviders(<ShipwakePage />);
    await water();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(await screen.findByText(fill(P.status.narrow, { deg: "6.1", wide: "12" }))).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: P.crafts.speedboat })).toBeChecked();
  });

  it("previews the water, no controls", async () => {
    renderWithProviders(<ShipwakePreview paused />);
    expect(await water()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
