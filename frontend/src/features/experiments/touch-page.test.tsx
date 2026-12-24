/**
 * The page of the finger in the field against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; the glove, the threshold,
 * the drop, two fingers and their ghosts told in the status line; a finger moved by the keyboard and
 * by a tap; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TouchPage, TouchPreview } from "./touch-page";

const T = E.touch;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's own line: the check cases have a status of their own. */
const status = () => document.querySelector("p[role=status]") as HTMLElement;
const says = (line: string) => waitFor(() => expect(status()).toHaveTextContent(line));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const panel = () => screen.findByRole("group", { name: T.view_panel });
const finger = (n: string) => screen.getByRole("slider", { name: fill(T.scene.finger, { n }) });

beforeEach(() => {
  mockExperiments();
});

describe("the finger in the field", () => {
  it("draws the glass, the readings and the side view, every equation explained", async () => {
    renderWithProviders(<TouchPage />);
    await panel();
    expect(screen.getByRole("img", { name: T.view_profile })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_trick })).toBeInTheDocument();
    // Three field lines end in the bare finger, one in the gloved one.
    expect(screen.getAllByTestId("caught")).toHaveLength(4);
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(S.one, { mm: "0.4" }));
  });

  it("does not feel a gloved finger until the threshold is lowered", async () => {
    renderWithProviders(<TouchPage />);
    await panel();
    press(T.play.glove_on);
    await says(fill(S.under, { share: "39.2", threshold: "50" }));
    expect(screen.queryByTestId("found")).not.toBeInTheDocument();
    setSlider(T.play.threshold, "25");
    await waitFor(() => expect(screen.getByTestId("found")).toBeInTheDocument());
    press(T.play.glove_on);
    await says(fill(S.one, { mm: "0.4" }));
  });

  it("shows a drop's crossings risen and finds no finger there", async () => {
    renderWithProviders(<TouchPage />);
    await panel();
    setSlider(T.play.noise, "0");
    await waitFor(() => expect(screen.queryAllByTestId("risen")).toHaveLength(0));
    press(T.play.drop_on);
    await says(S.drop);
    expect(screen.getAllByTestId("risen").length).toBeGreaterThan(0);
    expect(screen.queryByTestId("ghost")).not.toBeInTheDocument();
    pick(T.play.reads.lines);
    await says(S.drop_lines);
  });

  it("finds two fingers from the crossings, and two ghosts from rows and columns alone", async () => {
    renderWithProviders(<TouchPage />);
    await panel();
    pick("2");
    await waitFor(() => expect(screen.getAllByTestId("found")).toHaveLength(2));
    pick(T.play.reads.lines);
    await says(fill(S.ghosts, { n: "2" }));
    expect(screen.getAllByTestId("ghost")).toHaveLength(2);
    expect(screen.getAllByTestId("bar")).toHaveLength(21);
  });

  it("moves a finger by the arrow keys and keeps it a mesh off the edge", async () => {
    renderWithProviders(<TouchPage />);
    await panel();
    expect(finger("1")).toHaveAttribute("aria-valuenow", "21");
    act(() => void fireEvent.keyDown(finger("1"), { key: "ArrowRight" }));
    expect(finger("1")).toHaveAttribute("aria-valuenow", "21.5");
    for (let k = 0; k < 5; k += 1) act(() => void fireEvent.keyDown(finger("1"), { key: "ArrowLeft", shiftKey: true }));
    expect(finger("1")).toHaveAttribute("aria-valuenow", "5");
    setSlider(T.play.pitch, "10");
    await waitFor(() => expect(finger("1")).toHaveAttribute("aria-valuenow", "10"));
  });

  it("measures again with other noise", async () => {
    renderWithProviders(<TouchPage />);
    await panel();
    const radii = () => screen.getAllByTestId("taken").map((dot) => dot.getAttribute("r"));
    const before = radii();
    press(T.play.again);
    await waitFor(() => expect(radii()).not.toEqual(before));
  });

  it("sets up a check case's finger and its two fingers", async () => {
    renderWithProviders(<TouchPage />);
    await panel();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => void fireEvent.click(buttons[4]));
    await says(fill(S.one, { mm: "0.1" }));
    expect(finger("1")).toHaveAttribute("aria-valuenow", "23.5");
    act(() => void fireEvent.click(buttons[5]));
    await says(fill(S.ghosts, { n: "2" }));
    expect(finger("2")).toHaveAttribute("aria-valuenow", "22.5");
  });

  it("previews two fingers, no controls", async () => {
    renderWithProviders(<TouchPreview paused />);
    expect(await screen.findByRole("img", { name: T.view_panel })).toBeInTheDocument();
    expect(screen.getAllByTestId("found")).toHaveLength(2);
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
