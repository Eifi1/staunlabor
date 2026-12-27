/**
 * The turning ring's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the ball let go, 65 cm behind the feet; the same place at another turning, nearer
 * in a larger ring; the Earth's weight at a button; the ball that floats; from outside; a check case's "Set it up"; the
 * preview.
 *
 * Read for a reader who asked for reduced motion, so nothing moves until the ball is let go; what is read does not wait
 * for the flight.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SpinhabitatPage, SpinhabitatPreview } from "./spinhabitat-page";

const X = E.spinhabitat;
const P = X.play;
/** The words with their values, the no-break spaces as plain ones: so the search by text reads the page's. */
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)
    .replaceAll("\u00a0", " ");
/** Types a value into a slider's field: on a logarithmic track the slider's own place is no value. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_inside });

beforeEach(() => {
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

describe("the ring that gives weight by turning", () => {
  it("draws the ring and both charts, every equation explained, the ball 65 cm behind the feet", async () => {
    renderWithProviders(<SpinhabitatPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_turns })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_offset })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    const behind = fill(P.status.behind, { s: "0.62", d: "65 cm" });
    expect(screen.getByText(`${behind} ${P.status.none}`)).toBeInTheDocument();
    expect(screen.getByText(fill(P.head_note, { percent: "17.5" }))).toBeInTheDocument();
  });

  it("lands the ball at the same place however fast the ring turns, and nearer in a larger ring", async () => {
    renderWithProviders(<SpinhabitatPage />);
    await scene();
    type(P.rpm, "1/min", "3");
    const slow = fill(P.status.behind, { s: "1.97", d: "65 cm" });
    expect(await screen.findByText(`${slow} ${P.status.all}`)).toBeInTheDocument();
    type(P.radius, "m", "56");
    type(P.rpm, "1/min", "4");
    const large = fill(P.status.behind, { s: "0.56", d: "24 cm" });
    expect(await screen.findByText(`${large} ${fill(P.status.some, { k: "4" })}`)).toBeInTheDocument();
  });

  it("sets the turning that gives the Earth's weight", async () => {
    renderWithProviders(<SpinhabitatPage />);
    await scene();
    type(P.radius, "m", "224");
    press(P.one_g);
    expect(sliderText(P.rpm)).toMatch(/^2\.00/);
  });

  it("lets the ball float when it is thrown back as fast as the hand goes round, seen from outside", async () => {
    renderWithProviders(<SpinhabitatPage />);
    await scene();
    expect(screen.getByRole("slider", { name: P.speed })).toBeDisabled();
    press(P.float);
    expect(await screen.findByText(`${P.status.never} ${P.status.none}`)).toBeInTheDocument();
    expect(sliderText(P.speed)).toMatch(/^8\.46/);
    expect(screen.getByText(X.drawing.never)).toBeInTheDocument();
    pick(P.outside);
    expect(await screen.findByRole("img", { name: X.view_outside })).toBeInTheDocument();
    // Almost as fast: it drifts, and the page does not say that it stands still.
    type(P.radius, "m", "400");
    type(P.rpm, "1/min", "0.5");
    type(P.height, "m", "5");
    type(P.speed, "m/s", "20.5");
    expect(await screen.findByText(fill(`${P.status.drifts} ${P.status.all}`))).toBeInTheDocument();
    expect(screen.getByText(fill(X.drawing.drifts))).toBeInTheDocument();
    // Too large a ring for its turning: no throw of the page is as fast as the hand.
    type(P.rpm, "1/min", "9.5");
    type(P.radius, "m", "100");
    expect(screen.getByRole("button", { name: P.float })).toBeDisabled();
  });

  it("sets a check case up: thrown against the spin, 4.06 m behind", async () => {
    renderWithProviders(<SpinhabitatPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    const behind = fill(P.status.behind, { s: "0.97", d: "4.06 m" });
    expect(await screen.findByText(`${behind} ${P.status.none}`)).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: P.throws.against })).toBeChecked();
  });

  it("previews the falling ball, no controls", async () => {
    renderWithProviders(<SpinhabitatPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
