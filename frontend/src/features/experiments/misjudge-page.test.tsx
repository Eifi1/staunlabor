/**
 * The page "Equal by eye" against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; a length set, the ruler
 * laid on, the next try and the mean of two; the four figures, each with its own tries; the model
 * with its wings folded over and upright; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MisjudgePage, MisjudgePreview } from "./misjudge-page";

const M = E.misjudge;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The two cards' own lines: the visitor's first, then the model's. */
const statuses = () => [...document.querySelectorAll("p[role=status]")].map((line) => line.textContent ?? "");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const shown = () => screen.findByRole("img", { name: M.view.arrows });

/** Sets the length and lays the ruler on. */
async function set(length: number) {
  setSlider(M.run.length, length);
  await waitFor(() => expect(sliderText(M.run.length)).toMatch(new RegExp(`^${length}\\b`)));
  press(M.run.tell);
}

const modelSays = (way: "longer" | "shorter", error: string, range: Record<string, string>) =>
  `${fill(M.play.status[way], { error })} ${fill(M.play.status.clear, range)}`;
const start = modelSays("longer", "9.8", { n: "5", low: "+4.8", high: "+14.7" });

beforeEach(() => {
  mockExperiments();
});

describe("equal by eye", () => {
  it("draws the figure, the bare ruler and the model, every equation explained", async () => {
    renderWithProviders(<MisjudgePage />);
    await shown();
    expect(statuses()).toEqual([M.run.status.set_arrows, start]);
    expect(screen.getByRole("img", { name: M.view.ruler })).toBeInTheDocument();
    expect(screen.queryByTestId("bar-match")).not.toBeInTheDocument();
    expect(screen.queryByTestId("try")).not.toBeInTheDocument();
    expect(within(screen.getByRole("img", { name: M.view.model })).getByText("109.8 %")).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
  });

  it("tells the error once the ruler is on, and the mean of two tries", async () => {
    renderWithProviders(<MisjudgePage />);
    await shown();
    expect(screen.getByRole("button", { name: M.run.next })).toBeDisabled();
    expect(screen.getByRole("button", { name: M.run.clear })).toBeDisabled();
    // The first round: 170 to match.
    await set(187);
    expect(statuses()[0]).toBe(`${fill(M.run.status.long, { error: "10.0" })} ${M.run.status.again}`);
    expect(within(screen.getByTestId("bar-match")).getByText(fill(M.ruler.match, { n: "170" }))).toBeInTheDocument();
    expect(within(screen.getByTestId("bar-other")).getByText(fill(M.ruler.other, { n: "187" }))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: M.run.tell })).toBeDisabled();
    // The second: 150. The two errors, 10 and 8 per cent, scatter by √2: ± 12.706 · √2/√2.
    press(M.run.next);
    expect(statuses()[0]).toBe(M.run.status.set_arrows);
    expect(screen.queryByTestId("bar-match")).not.toBeInTheDocument();
    await set(162);
    const mean = fill(M.run.status.open, { n: "2", mean: "+9.0", band: "12.7" });
    expect(statuses()[0]).toBe(`${fill(M.run.status.long, { error: "8.0" })} ${mean}`);
    expect(screen.getAllByTestId("try")).toHaveLength(2);
    press(M.run.clear);
    expect(screen.queryByTestId("try")).not.toBeInTheDocument();
    expect(statuses()[0]).toBe(M.run.status.set_arrows);
  });

  it("keeps the tries of each figure apart", async () => {
    renderWithProviders(<MisjudgePage />);
    await shown();
    await set(170);
    expect(statuses()[0]).toBe(`${M.run.status.exact} ${M.run.status.again}`);
    pick(M.run.pick_plain);
    expect(screen.getByRole("img", { name: M.view.plain })).toBeInTheDocument();
    pick(M.run.pick_circles);
    expect(screen.getByRole("img", { name: M.view.circles })).toBeInTheDocument();
    expect(statuses()[0]).toBe(M.run.status.set_circles);
    pick(M.run.pick_rails);
    expect(screen.getByRole("img", { name: M.view.rails })).toBeInTheDocument();
    // The rails begin with the fifth round: 175 to match.
    await set(140);
    expect(statuses()[0]).toBe(`${fill(M.run.status.short, { error: "20.0" })} ${M.run.status.again}`);
    expect(within(screen.getByTestId("tries-rails")).getAllByTestId("try")).toHaveLength(1);
    expect(within(screen.getByTestId("tries-arrows")).getAllByTestId("try")).toHaveLength(1);
    expect(within(screen.getByTestId("tries-plain")).queryByTestId("try")).not.toBeInTheDocument();
  });

  it("turns the model's error round with the wings, and has none with upright ones", async () => {
    renderWithProviders(<MisjudgePage />);
    await shown();
    expect(screen.getAllByTestId("end")).toHaveLength(3);
    setSlider(M.play.angle, 270);
    await waitFor(() =>
      expect(statuses()[1]).toBe(modelSays("shorter", "9.8", { n: "5", low: "−14.7", high: "−4.8" })),
    );
    setSlider(M.play.angle, 180);
    await waitFor(() => expect(statuses()[1]).toBe(M.play.status.none));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<MisjudgePage />);
    await shown();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(statuses()[1]).toContain(fill(M.play.status.longer, { error: "13.5" })));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() =>
      expect(statuses()[1]).toBe(modelSays("longer", "9.8", { n: "10", low: "+6.9", high: "+12.6" })),
    );
  });

  it("previews two equal lengths, no controls", async () => {
    renderWithProviders(<MisjudgePreview paused />);
    const view = await screen.findByRole("img", { name: M.view.model });
    expect(within(view).getAllByText("100.0 %")).toHaveLength(2);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
