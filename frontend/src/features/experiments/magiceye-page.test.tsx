/**
 * The pattern's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; where the lines of sight put background and figure, with the gaze behind the
 * page and crossed, and with a repeat as wide as the eyes; the slid copy; the visitor's own drawing by keyboard; the
 * check cases' "Set it up"; the preview. jsdom draws no canvas: what is on it is the port's, held in
 * `simulate.test.ts`.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MagiceyePage, MagiceyePreview } from "./magiceye-page";

const X = E.magiceye;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const pattern = () => screen.findByRole("img", { name: X.view_pattern });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const START = fill(P.status.behind, { back: "50.0", figure: "33.3", rise: "16.7" });

beforeEach(() => {
  mockExperiments();
});

describe("the picture in the pattern", () => {
  it("draws the pattern, the lines of sight and the chart, every equation explained", async () => {
    renderWithProviders(<MagiceyePage />);
    await pattern();
    expect(screen.getByRole("img", { name: X.view_gaze })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(screen.getByText(START)).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: P.slide })).toBeDisabled();
  });

  it("sinks the figure in with crossed eyes", async () => {
    renderWithProviders(<MagiceyePage />);
    await pattern();
    pick(P.gaze_crossed);
    const line = fill(P.status.crossed, { back: "16.7", figure: "14.3", rise: "2.4" });
    expect(await screen.findByText(line)).toBeInTheDocument();
  });

  it("finds no depth where the pattern repeats as wide as the eyes stand apart", async () => {
    renderWithProviders(<MagiceyePage />);
    await pattern();
    setSlider(P.eyes, "55");
    setSlider(P.repeat, "55");
    expect(await screen.findByText(P.status.wide)).toBeInTheDocument();
  });

  it("shows the figure on the slid copy, and nothing where no repeat is that wide", async () => {
    renderWithProviders(<MagiceyePage />);
    await pattern();
    pick(P.mode_copy);
    expect(await screen.findByRole("img", { name: X.view_copy })).toBeInTheDocument();
    expect(screen.getByText(fill(P.status.copy, { dots: "64", same: "100", other: "25" }))).toBeInTheDocument();
    setSlider(P.slide, "72");
    expect(await screen.findByText(fill(P.status.copy_none, { dots: "72", other: "25" }))).toBeInTheDocument();
  });

  it("takes the visitor's own drawing, by keyboard too", async () => {
    renderWithProviders(<MagiceyePage />);
    await pattern();
    pick(P.shape_own);
    const field = await screen.findByRole("group", { name: X.view_drawing });
    act(() => fireEvent.click(screen.getByRole("button", { name: P.clear })));
    expect(await screen.findByText(fill(P.status.flat_behind, { back: "50.0" }))).toBeInTheDocument();
    act(() => field.focus());
    fireEvent.keyDown(field, { key: "ArrowRight" });
    fireEvent.keyDown(field, { key: "Enter" });
    const half = fill(P.status.behind, { back: "50.0", figure: "40.9", rise: "9.1" });
    expect(await screen.findByText(half)).toBeInTheDocument();
    fireEvent.keyDown(field, { key: " " });
    expect(await screen.findByText(START)).toBeInTheDocument();
  });

  it("sets up the twice as far page and the slid copy", async () => {
    renderWithProviders(<MagiceyePage />);
    await pattern();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(P.distance)).toMatch(/^100\b/));
    const far = fill(P.status.behind, { back: "100.0", figure: "66.7", rise: "33.3" });
    expect(screen.getByText(far)).toBeInTheDocument();
    act(() => fireEvent.click(buttons[5]));
    expect(await screen.findByRole("img", { name: X.view_copy })).toBeInTheDocument();
    await waitFor(() => expect(sliderText(P.slide)).toMatch(/^64\b/));
  });

  it("previews the slid copy, no controls", async () => {
    renderWithProviders(<MagiceyePreview paused />);
    expect(await screen.findByRole("img", { name: X.view_copy })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
