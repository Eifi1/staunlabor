/**
 * The page of the pop in the ear, on the real engine's defaults (`src/test/experiments.ts`): the drawings and every equation explained;
 * the car eight minutes up, just past a pop, and back in the valley; a swallow by hand and one every minute; a check case's "Set it
 * up"; and the preview.
 *
 * The motion is turned down in every test, so no clock runs by itself and the car stands at eight minutes.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EarpopPage, EarpopPreview } from "./earpop-page";

const X = E.earpop;
const P = X.play;
const S = P.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
/** The page's lines; the kit's tiles have empty `status` regions of their own. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""));
const says = (text: string, values: Record<string, string> = {}) =>
  plain(Object.entries(values).reduce((line, [key, value]) => line.replaceAll(`{{${key}}}`, value), text));
/** Types into a slider's field; its name carries the unit. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_ear });
const drawn = (element: HTMLElement) => plain(element.textContent ?? "");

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

describe("the pop in the ear", () => {
  it("draws the ear and its charts, every equation explained, eight minutes up", async () => {
    renderWithProviders(<EarpopPage />);
    const drawing = await scene();
    expect(drawn(drawing)).toContain("outside air: 771 hPa");
    expect(drawn(drawing)).toContain("in the middle ear: 794 hPa");
    for (const name of [X.view_difference, X.view_one_way]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(lines()).toContain(says(S.out, { difference: "22.7", grams: "13.6" }));
  });

  it("pops on the way up, and lacks 101 hPa back in the valley", async () => {
    renderWithProviders(<EarpopPage />);
    const drawing = await scene();
    type(P.clock, "min", "2.3");
    expect(lines()).toContain(says(S.pop, { height: "1,608", difference: "9.9" }));
    expect(drawn(drawing)).toContain(X.drawn.pop);
    type(P.clock, "min", "20");
    expect(lines()).toContain(says(S.in, { difference: "101.4", grams: "60.8" }));
    expect(drawn(drawing)).not.toContain(X.drawn.pop);
    type(P.clock, "min", "0");
    expect(lines()).toContain(says(S.start, { outside: "861" }));
  });

  it("evens the pressure out with a swallow", async () => {
    renderWithProviders(<EarpopPage />);
    const drawing = await scene();
    press(P.swallow_now);
    expect(lines()).toContain(says(S.even));
    expect(drawn(drawing)).toContain(X.drawn.pop);
    // Another ride forgets it.
    type(P.opening, "hPa", "40");
    expect(lines()).toContain(says(S.out, { difference: "28.5", grams: "17.1" }));
    pick(P.every_minute);
    expect(lines()).toContain(says(S.even));
    expect(screen.getByText(P.never_pops)).toBeInTheDocument();
  });

  it("sets up a check case's ride at its moment", async () => {
    renderWithProviders(<EarpopPage />);
    const drawing = await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[1]));
    expect(drawn(drawing)).toContain("outside air: 813 hPa");
    act(() => fireEvent.click(cases[4]));
    expect(lines()).toContain(says(S.in, { difference: "101.4", grams: "60.8" }));
  });

  it("shows only the ear in the preview", async () => {
    renderWithProviders(<EarpopPreview paused />);
    expect(drawn(await scene())).toContain("outside air: 861 hPa");
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
