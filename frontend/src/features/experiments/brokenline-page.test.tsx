/**
 * The page "The line behind the bar" against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; the far piece set, the bar
 * lifted, the next try and the mean of two; the figure without a bar with its own tries; the rule with
 * the visitor's own turn and with none; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BrokenlinePage, BrokenlinePreview } from "./brokenline-page";

const B = E.brokenline;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The two cards' own lines: the visitor's first, then the rule's. */
const statuses = () => [...document.querySelectorAll("p[role=status]")].map((line) => line.textContent ?? "");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const shown = () => screen.findByRole("img", { name: B.view.bar });

/** Sets the far piece and lifts the bar. */
async function set(height: number) {
  setSlider(B.run.height, height);
  await waitFor(() => expect(sliderText(B.run.height)).toMatch(new RegExp(`^${height}\\b`)));
  press(B.run.tell);
}

const lower = (offset: string, share: string) => fill(B.play.status.lower, { offset, share });

beforeEach(() => {
  mockExperiments();
});

describe("the line behind the bar", () => {
  it("draws the figure under its bar and the rule, every equation explained", async () => {
    renderWithProviders(<BrokenlinePage />);
    const view = await shown();
    expect(statuses()).toEqual([B.run.status.set, lower("13.1", "21.9")]);
    expect(within(view).getByTestId("bar")).toHaveAttribute("opacity", "1");
    expect(screen.queryByTestId("straight")).not.toBeInTheDocument();
    expect(within(screen.getByRole("img", { name: B.view.model })).getByText("13.1")).toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
  });

  it("tells the turn once the bar is lifted, and the mean of two tries", async () => {
    renderWithProviders(<BrokenlinePage />);
    const view = await shown();
    expect(screen.getByRole("button", { name: B.run.next })).toBeDisabled();
    expect(screen.getByRole("button", { name: B.play.own })).toBeDisabled();
    // The first round: 45° behind a bar of 60, straight at 60. arctan(60/47) is 51.9°.
    await set(47);
    expect(statuses()[0]).toBe(`${fill(B.run.status.low, { offset: "13.0", turn: "6.9" })} ${B.run.status.again}`);
    expect(within(view).getByTestId("bar")).toHaveAttribute("opacity", "0.25");
    expect(screen.getByTestId("straight")).toBeInTheDocument();
    // The second: 55° behind 80, straight at 56.0. arctan(80/60) is 53.1°.
    press(B.run.next);
    expect(statuses()[0]).toBe(B.run.status.set);
    expect(screen.queryByTestId("straight")).not.toBeInTheDocument();
    await set(60);
    expect(statuses()[0]).toContain(fill(B.run.status.high, { offset: "4.0", turn: "1.9" }));
    expect(statuses()[0]).toContain(fill(B.run.status.chance, { n: "2", mean: "+2.5", band: "55.9" }));
    expect(screen.getAllByTestId("try")).toHaveLength(2);
    // The mean goes over into the rule; once the tries are cleared there is none to take.
    press(B.play.own);
    await waitFor(() => expect(sliderText(B.play.turn)).toMatch(/^2\.5\b/));
    press(B.run.clear);
    expect(screen.queryByTestId("try")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: B.play.own })).toBeDisabled();
  });

  it("keeps the tries without a bar apart", async () => {
    renderWithProviders(<BrokenlinePage />);
    await shown();
    pick(B.run.pick_open);
    const view = screen.getByRole("img", { name: B.view.open });
    expect(within(view).queryByTestId("bar")).not.toBeInTheDocument();
    // It begins with the fourth round: 50° behind 90, straight at 75.5.
    await set(75.5);
    expect(statuses()[0]).toBe(`${B.run.status.exact} ${B.run.status.again}`);
    expect(within(screen.getByTestId("tries-open")).getAllByTestId("try")).toHaveLength(1);
    expect(within(screen.getByTestId("tries-bar")).queryByTestId("try")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: B.play.own })).toBeDisabled();
  });

  it("has nothing off without a turn, and the other way round below naught", async () => {
    renderWithProviders(<BrokenlinePage />);
    await shown();
    setSlider(B.play.turn, 0);
    await waitFor(() => expect(statuses()[1]).toBe(B.play.status.none));
    setSlider(B.play.turn, -5);
    // 60 · (cot 40° − 1).
    await waitFor(() => expect(statuses()[1]).toBe(fill(B.play.status.higher, { offset: "11.5", share: "19.2" })));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<BrokenlinePage />);
    await shown();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(statuses()[1]).toBe(lower("15.3", "21.9")));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(statuses()[1]).toBe(lower("24.3", "40.5")));
  });

  it("previews the lifted bar, no controls", async () => {
    renderWithProviders(<BrokenlinePreview paused />);
    const view = await screen.findByRole("img", { name: B.view.model });
    expect(within(view).getByTestId("expected")).toHaveAttribute("opacity", "1");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
