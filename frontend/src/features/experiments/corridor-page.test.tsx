/**
 * The page "The giant at the end of the corridor" against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; the far figure set, the answer, the
 * next try and the mean of two; each ground with its own tries; the rule with the visitor's own mean and at
 * its ends; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CorridorPage, CorridorPreview } from "./corridor-page";

const C = E.corridor;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The two cards' own lines: the visitor's first, then the rule's. */
const statuses = () => [...document.querySelectorAll("p[role=status]")].map((line) => line.textContent ?? "");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const shown = () => screen.findByRole("img", { name: C.view.whole });

/** Sets the far figure and asks for the answer. */
async function set(tall: number) {
  setSlider(C.run.tall, tall);
  await waitFor(() => expect(sliderText(C.run.tall)).toMatch(new RegExp(`^${tall}\\b`)));
  press(C.run.tell);
}

const between = (height: string, larger: string) => fill(C.play.status.between, { height, larger });

beforeEach(() => {
  mockExperiments();
});

describe("the giant at the end of the corridor", () => {
  it("draws the corridor and the rule, every equation explained", async () => {
    renderWithProviders(<CorridorPage />);
    const view = await shown();
    expect(statuses()).toEqual([C.run.status.set, between("2.70", "16.6")]);
    expect(within(view).getByTestId("furnishing")).toBeInTheDocument();
    expect(within(view).queryByTestId("same")).not.toBeInTheDocument();
    const model = screen.getByRole("img", { name: C.view.model });
    expect(model.textContent?.replaceAll("\u00a0", " ")).toBe("0.90 m2.70 m");
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
  });

  it("tells how much larger the far one looked, and the mean of two tries", async () => {
    renderWithProviders(<CorridorPage />);
    const view = await shown();
    expect(screen.getByRole("button", { name: C.run.next })).toBeDisabled();
    expect(screen.getByRole("button", { name: C.play.own })).toBeDisabled();
    // The first round's near figure is 66 tall: 55 is a sixth less, and 66/55 is 1.2.
    await set(55);
    expect(statuses()[0]).toBe(`${fill(C.run.status.small, { set: "16.7", larger: "20.0" })} ${C.run.status.again}`);
    expect(within(view).getByTestId("same")).toBeInTheDocument();
    // The second's is 72: 64 is a ninth less, and 72/64 is 1.125.
    press(C.run.next);
    expect(statuses()[0]).toBe(C.run.status.set);
    expect(within(view).queryByTestId("same")).not.toBeInTheDocument();
    await set(64);
    expect(statuses()[0]).toContain(fill(C.run.status.small, { set: "11.1", larger: "12.5" }));
    expect(statuses()[0]).toContain(fill(C.run.status.chance, { n: "2", mean: "+16.3", band: "47.6" }));
    expect(screen.getAllByTestId("try")).toHaveLength(2);
    // ln 1.1625 / ln 3 is 0.137; once the tries are cleared there is none to take.
    setSlider(C.play.index, 50);
    await waitFor(() => expect(statuses()[1]).toBe(between("2.70", "73.2")));
    press(C.play.own);
    await waitFor(() => expect(statuses()[1]).toBe(between("2.70", "16.6")));
    press(C.run.clear);
    expect(screen.queryByTestId("try")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: C.play.own })).toBeDisabled();
  });

  it("takes the corridor away step by step and keeps each ground's tries apart", async () => {
    renderWithProviders(<CorridorPage />);
    await shown();
    pick(C.run.pick_edges);
    const edges = screen.getByRole("img", { name: C.view.edges });
    expect(within(edges).getByTestId("edges")).toBeInTheDocument();
    expect(within(edges).queryByTestId("furnishing")).not.toBeInTheDocument();
    pick(C.run.pick_none);
    expect(within(screen.getByRole("img", { name: C.view.none })).queryByTestId("corridor")).not.toBeInTheDocument();
    // It begins with the seventh round, whose near figure is 74 tall.
    await set(74);
    expect(statuses()[0]).toBe(`${C.run.status.exact} ${C.run.status.again}`);
    press(C.run.next);
    // The eighth's is 60: a quarter more makes an equal one look a fifth smaller.
    await set(75);
    expect(statuses()[0]).toContain(fill(C.run.status.tall, { set: "25.0", larger: "20.0" }));
    expect(within(screen.getByTestId("tries-none")).getAllByTestId("try")).toHaveLength(2);
    expect(within(screen.getByTestId("tries-whole")).queryByTestId("try")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: C.play.own })).toBeDisabled();
  });

  it("tells the rule's ends apart", async () => {
    renderWithProviders(<CorridorPage />);
    await shown();
    setSlider(C.play.index, 0);
    await waitFor(() => expect(statuses()[1]).toBe(fill(C.play.status.flat, { height: "2.70" })));
    setSlider(C.play.index, 100);
    await waitFor(() => expect(statuses()[1]).toBe(fill(C.play.status.real, { height: "2.70", larger: "200.0" })));
    setSlider(C.play.far, 3);
    await waitFor(() => expect(statuses()[1]).toBe(C.play.status.beside));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<CorridorPage />);
    await shown();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(statuses()[1]).toBe(between("2.70", "73.2")));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(statuses()[1]).toBe(fill(C.play.status.flat, { height: "2.70" })));
  });

  it("previews the whole corridor, no controls", async () => {
    renderWithProviders(<CorridorPreview paused />);
    const view = await screen.findByRole("img", { name: C.view.whole });
    expect(within(view).getByTestId("corridor")).toHaveAttribute("opacity", "0.6");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
