/**
 * The page on the crystal with two clocks against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the drawings, every equation explained; the damaged
 * crystal at first; clocks that agree, that agree and are wrong, and a loss just now; the two
 * measured crystals; growing old from birth; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ZirconPage, ZirconPreview } from "./zircon-page";

const X = E.zircon;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const told = (...lines: string[]) => screen.findByText(lines.join(" "));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const clocks = () => screen.findByRole("img", { name: X.view_clocks });
const chart = () => screen.getByRole("img", { name: X.view_chart });
const count = (view: HTMLElement, part: string) => view.querySelectorAll(`[data-part="${part}"]`).length;
const set = (label: string, value: number) => act(() => void setSlider(label, value));

beforeEach(() => mockExperiments());

describe("a clock made of two clocks", () => {
  it("draws the clocks, the curve and the meteorites, every equation explained, the clocks apart at first", async () => {
    renderWithProviders(<ZirconPage />);
    const view = await clocks();
    expect(chart()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_meteorites })).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    const apart = fill(P.status.apart, { first: "2,077", second: "2,429" });
    expect(await told(apart, fill(P.status.line, { older: "3,000", younger: "1,000" }))).toBeInTheDocument();
    // Lead is gone from both halves, and the rock's five grains stand in the chart.
    expect(count(view, "gone-238")).toBeGreaterThan(0);
    expect(count(view, "gone-235")).toBeGreaterThan(0);
    expect(count(chart(), "grain")).toBe(5);
  });

  it("says when both clocks are right, when both are wrong, and when the loss is fresh", async () => {
    renderWithProviders(<ZirconPage />);
    await clocks();
    set(P.lost, 0);
    expect(await told(fill(P.status.agree, { n: "3,000" }))).toBeInTheDocument();
    set(P.lost, 100);
    expect(await told(fill(P.status.fooled, { n: "1,000", age: "3,000" }))).toBeInTheDocument();
    set(P.lost, 50);
    set(P.loss, 0);
    const apart = fill(P.status.apart, { first: "1,673", second: "2,348" });
    expect(await told(apart, fill(P.status.line_now, { older: "3,000" }))).toBeInTheDocument();
  });

  it("keeps the loss within the crystal's life when that gets shorter", async () => {
    renderWithProviders(<ZirconPage />);
    await clocks();
    set(P.age, 500);
    await waitFor(() => expect(sliderText(P.loss)).toMatch(/^500\b/));
    expect(await told(fill(P.status.agree, { n: "500" }))).toBeInTheDocument();
  });

  it("shows the two measured crystals spot by spot, without sliders", async () => {
    renderWithProviders(<ZirconPage />);
    await clocks();
    choose(P.crystals.jackhills);
    const spot = { n: "1", first: "4,412", second: "4,392", lead: "4,382", mean: "4,374" };
    expect(await told(fill(P.status.jackhills, spot))).toBeInTheDocument();
    expect(screen.queryByRole("slider")).toBeNull();
    expect(count(chart(), "grain")).toBe(3);
    choose(P.crystals.vermont);
    choose("2");
    const portion = { n: "2", first: "1,019", second: "1,095", older: "1,240" };
    expect(await told(fill(P.status.vermont, portion))).toBeInTheDocument();
    expect(screen.getByText(P.future)).toBeInTheDocument();
    expect(count(chart(), "grain")).toBe(4);
    choose(P.crystals.own);
    expect(sliderText(P.age)).toMatch(/^3.?000\b/);
  });

  it("starts at the crystal's birth and lets it grow old", async () => {
    renderWithProviders(<ZirconPage />);
    const view = await clocks();
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start again" })));
    await waitFor(() => expect(count(view, "gone-238") + count(chart(), "grain")).toBe(0));
    act(() => fireEvent.click(screen.getByRole("button", { name: /pause/i })));
    // A slider looks at the crystal as it is today.
    set(P.lost, 40);
    expect(await screen.findByText(fill(P.moment, { n: "3,000" }))).toBeInTheDocument();
  });

  it("sets a check case up: a measured spot, and a crystal of the reader's own", async () => {
    renderWithProviders(<ZirconPage />);
    await clocks();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(screen.getByRole("radio", { name: P.crystals.vermont })).toBeChecked());
    expect(screen.getByRole("radio", { name: "2" })).toBeChecked();
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(P.age)).toMatch(/^704\b/));
    expect(await told(fill(P.status.agree, { n: "704" }))).toBeInTheDocument();
  });

  it("previews the crystal growing old, without a control", async () => {
    renderWithProviders(<ZirconPreview paused />);
    expect(await clocks()).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
