/**
 * The page "Among giants" against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings and every equation explained; a disc set and measured, the next try and the mean of two; the four figures,
 * each with its own tries; the curves over the distance, where small circles change sides; the check cases' "Set it
 * up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EbbinghausPage, EbbinghausPreview } from "./ebbinghaus-page";

const M = E.ebbinghaus;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The two cards' own lines: the visitor's first, then the curves'. */
const statuses = () => [...document.querySelectorAll("p[role=status]")].map((line) => line.textContent ?? "");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (group: string, name: string) =>
  act(() => fireEvent.click(within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name })));
const shown = () => screen.findByRole("img", { name: M.view.set_small });

/** Sets the bare disc and measures. */
async function set(size: number) {
  setSlider(M.run.size, size);
  await waitFor(() => expect(sliderText(M.run.size)).toMatch(new RegExp(`^${size}\\b`)));
  press(M.run.tell);
}

beforeEach(() => {
  mockExperiments();
});

describe("among giants", () => {
  it("draws the figure, the curves and every equation explained", async () => {
    renderWithProviders(<EbbinghausPage />);
    const mine = await shown();
    expect(statuses()).toEqual([M.run.status.set, fill(M.play.status.small_larger, { gap: "0.25", error: "10.3" })]);
    // No number under the visitor's discs before he has measured.
    expect(within(mine).queryByText("100.0 %")).not.toBeInTheDocument();
    expect(within(mine).getByTestId("circles-small").children).toHaveLength(8);
    expect(within(screen.getByRole("img", { name: M.view.said_small })).getByText("110.3 %")).toBeInTheDocument();
    const chart = screen.getByRole("img", { name: M.view.chart });
    expect(within(chart).getAllByTestId("people-small")).toHaveLength(6);
    expect(within(chart).getAllByTestId("people-large")).toHaveLength(6);
    expect(within(chart).queryByTestId("mine")).not.toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
  });

  it("tells how large the disc looked once measured, and the mean of two tries", async () => {
    renderWithProviders(<EbbinghausPage />);
    await shown();
    expect(screen.getByRole("button", { name: M.run.next })).toBeDisabled();
    expect(screen.getByRole("button", { name: M.run.clear })).toBeDisabled();
    const twelve = fill(M.run.status.twelve_larger, { others: "10.0" });
    // The first round: a disc of 100.
    await set(110);
    expect(statuses()[0]).toBe(`${fill(M.run.status.larger, { error: "10.0" })} ${twelve}`);
    expect(within(screen.getByRole("img", { name: M.view.set_small })).getByText("110.0 %")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: M.run.tell })).toBeDisabled();
    // The second: 92, set to 101. The two errors lie 0.217 per cent apart: ± 12.706 · 0.217/2.
    press(M.run.next);
    expect(statuses()[0]).toBe(M.run.status.set);
    await set(101);
    const mean = `${fill(M.run.status.mean_larger, { n: "2", mean: "9.9", band: "1.4" })} ${M.run.status.directed}`;
    expect(statuses()[0]).toBe(`${fill(M.run.status.larger, { error: "9.8" })} ${mean} ${twelve}`);
    expect(screen.getAllByTestId("try")).toHaveLength(2);
    expect(screen.getAllByTestId("mine")).toHaveLength(1);
    press(M.run.clear);
    expect(screen.queryByTestId("try")).not.toBeInTheDocument();
    expect(screen.queryByTestId("mine")).not.toBeInTheDocument();
    expect(statuses()[0]).toBe(M.run.status.set);
  });

  it("keeps the tries of each figure apart", async () => {
    renderWithProviders(<EbbinghausPage />);
    await shown();
    await set(100);
    const near = fill(M.run.status.twelve_larger, { others: "10.0" });
    expect(statuses()[0]).toBe(`${M.run.status.same} ${near}`);
    pick(M.run.place, M.run.place_far);
    expect(statuses()[0]).toBe(M.run.status.set);
    pick(M.run.ring, M.run.ring_large);
    expect(screen.getByRole("img", { name: M.view.set_large })).toBeInTheDocument();
    // The large circles far away begin with the seventh round: a disc of 106.
    await set(90);
    const far = fill(M.run.status.twelve_smaller, { others: "17.6" });
    expect(statuses()[0]).toBe(`${fill(M.run.status.smaller, { error: "15.1" })} ${far}`);
    expect(within(screen.getByTestId("tries-small_near")).getAllByTestId("try")).toHaveLength(1);
    expect(within(screen.getByTestId("tries-large_far")).getAllByTestId("try")).toHaveLength(1);
    expect(within(screen.getByTestId("tries-small_far")).queryByTestId("try")).not.toBeInTheDocument();
    expect(screen.getAllByTestId("mine")).toHaveLength(2);
  });

  it("turns the small circles' effect round with the distance, and never the large ones'", async () => {
    renderWithProviders(<EbbinghausPage />);
    await shown();
    setSlider(M.play.gap, 4);
    await waitFor(() => expect(statuses()[1]).toBe(fill(M.play.status.small_smaller, { gap: "4.00", error: "3.4" })));
    setSlider(M.play.gap, 1.97);
    await waitFor(() => expect(statuses()[1]).toBe(fill(M.play.status.small_same, { gap: "1.97" })));
    pick(M.play.ring, M.play.ring_large);
    setSlider(M.play.gap, 0.25);
    await waitFor(() => expect(statuses()[1]).toBe(fill(M.play.status.large_smaller, { gap: "0.25", error: "10.6" })));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<EbbinghausPage />);
    await shown();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(statuses()[1]).toBe(fill(M.play.status.large_smaller, { gap: "4.00", error: "16.3" })));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(statuses()[1]).toBe(fill(M.play.status.small_larger, { gap: "1.25", error: "2.2" })));
  });

  it("previews one disc twice, equally large, no controls", async () => {
    renderWithProviders(<EbbinghausPreview paused />);
    const view = await screen.findByRole("img", { name: M.view.pair });
    const [left, right] = within(view).getAllByTestId("disc");
    expect(left.getAttribute("r")).toBe(right.getAttribute("r"));
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
