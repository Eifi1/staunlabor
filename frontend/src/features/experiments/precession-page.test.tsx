/**
 * The page of the pole star that will not stay against a mocked engine whose
 * answer is the real engine's (`src/test/experiments.ts`): the scene and the
 * chart of the stars' turns, every equation explained; Polaris at first, the clock
 * standing; Thuban's year and Vega's by their buttons; no bulge, no turning; the
 * sun alone; the check cases' "Set it up"; time running; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PrecessionPage, PrecessionPreview } from "./precession-page";

const P = E.precession;
const S = P.play.status;
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const said = (line: string, values?: Record<string, string>) =>
  waitFor(() => expect(screen.getByText(fill(line, values))).toBeInTheDocument());
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: P.view_scene });
const NOW = { when: "2000", deg: "0.7", star: P.stars.polaris };

beforeEach(() => {
  mockExperiments();
});

describe("the pole star that will not stay", () => {
  it("draws the scene and the stars' turns, every equation explained, the year 2000 at first", async () => {
    renderWithProviders(<PrecessionPage />);
    const view = await scene();
    for (const star of Object.values<string>(P.stars)) expect(view).toHaveTextContent(star);
    // Two pulls on the bulge.
    expect(view.querySelectorAll("[marker-end]")).toHaveLength(2);
    // Seven rows with bars, four of them twice; Deneb and Kochab never come within 5° and have rings alone.
    const turns = screen.getByRole("img", { name: fill(P.view_turns, { deg: "5" }) });
    expect(turns.querySelectorAll("rect")).toHaveLength(11);
    expect(turns.querySelectorAll("circle")).toHaveLength(14);
    // Three in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await said(S.marks, NOW);
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(P.computed.holds)).toBeInTheDocument();
  });

  it("goes to Thuban's year and to Vega's", async () => {
    renderWithProviders(<PrecessionPage />);
    const view = await scene();
    press(P.stars.thuban);
    await said(S.marks, { when: fill(P.play.bc, { year: "2790" }), deg: "0.2", star: P.stars.thuban });
    press(P.stars.vega);
    await said(S.open, { when: "13,700", deg: "4.8", star: P.stars.vega });
    expect(view).toHaveTextContent("13,700");
  });

  it("stands still without a bulge, in any year", async () => {
    renderWithProviders(<PrecessionPage />);
    const view = await scene();
    setSlider(P.play.bulge, "0");
    setSlider(P.play.year, "13700");
    await said(S.still, { when: "13,700", deg: "0.7" });
    expect(view.querySelectorAll("[marker-end]")).toHaveLength(0);
    expect(screen.getByText(P.play.period_never)).toBeInTheDocument();
  });

  it("turns more slowly by the sun alone", async () => {
    renderWithProviders(<PrecessionPage />);
    await scene();
    expect(screen.getByText("25,600")).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.play.pulls.sun })));
    await waitFor(() => expect(screen.getByText("81,300")).toBeInTheDocument());
  });

  it("sets up the check case of the moon alone, and of Thuban", async () => {
    renderWithProviders(<PrecessionPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(screen.getByRole("radio", { name: P.play.pulls.moon })).toBeChecked());
    act(() => fireEvent.click(buttons[4]));
    await said(S.marks, { when: fill(P.play.bc, { year: "2790" }), deg: "0.2", star: P.stars.thuban });
    expect(screen.getByRole("radio", { name: P.play.pulls.both })).toBeChecked();
  });

  it("lets the years run once asked", { timeout: 180_000 }, async () => {
    renderWithProviders(<PrecessionPage />);
    await scene();
    press("Run");
    await waitFor(() => expect(screen.queryByText(fill(S.marks, NOW))).toBeNull(), { timeout: 60_000 });
  });

  it("previews the axis going round, no controls", async () => {
    renderWithProviders(<PrecessionPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
