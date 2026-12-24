/**
 * The page of the walk down to the valley in fog against a mocked engine whose
 * answer is the real engine's (`src/test/experiments.ts`): the map, the chart
 * and the trick's drawing, every equation explained; one step at a time; the
 * walk run to the valley's floor; the hills' shallow hollow, and with momentum
 * the deep one; the line found from nothing; the check cases' "Set it up"; and
 * the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DescentPage, DescentPreview } from "./descent-page";
import { useTried } from "./tried";

const D = E.descent;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** Whether a status line on the page reads exactly this. */
const says = (line: string) => screen.getAllByRole("status").some((element) => element.textContent === line);
/** Whether one begins with this, up to its first figure after `n`. */
const begins = (line: string) => screen.getAllByRole("status").some((element) => element.textContent?.startsWith(line));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const map = () => screen.findByRole("img", { name: D.view_map });
const run = () => press("Run");

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("down to the valley in fog", () => {
  it("draws the map, the chart and the trick, every equation explained, and waits at the start", async () => {
    renderWithProviders(<DescentPage />);
    await map();
    expect(screen.getByRole("img", { name: D.view_height })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: D.view_trick })).toBeInTheDocument();
    // Four in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(says(fill(D.play.status.start, { height: "26.1", slope: "20.3" }))).toBe(true);
    expect(sliderText(D.play.step)).toMatch(/^0\.05/);
    expect(screen.getByText(D.model.limit_numbers)).toBeInTheDocument();
    expect(screen.getByText(D.sweet.hollow)).toBeInTheDocument();
  });

  it("goes one step at a time, across the valley first", async () => {
    renderWithProviders(<DescentPage />);
    await map();
    press(D.play.one_step);
    // x = −3.5 · 0.95 and y = 2 · 0.5.
    await waitFor(() =>
      expect(says(fill(D.play.status.walking, { n: "1", height: "10.5", slope: "10.5" }))).toBe(true),
    );
  });

  it("ends in the shallow hollow without momentum and in the deep one with it", async () => {
    renderWithProviders(<DescentPage />);
    await map();
    pick(D.play.lands.hills);
    run();
    await waitFor(() => expect(says(fill(D.play.status.shallow, { n: "95" }))).toBe(true), { timeout: 60_000 });
    setSlider(D.play.momentum, "0.9");
    run();
    await waitFor(() => expect(says(fill(D.play.status.deep, { n: "183" }))).toBe(true), { timeout: 60_000 });
  }, 180_000);

  it("shows the fifteen points on the line's land, and knows nothing at the start", async () => {
    renderWithProviders(<DescentPage />);
    await map();
    pick(D.play.lands.line);
    expect(await screen.findByRole("img", { name: D.view_data })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: D.view_height })).not.toBeInTheDocument();
    expect(begins(fill(D.play.status.start_line, { mass: "0.00", more: "0.00" }).split("{{")[0])).toBe(true);
    // The valley's stretch is the valley's alone.
    expect(screen.queryByText(D.play.stretch)).not.toBeInTheDocument();
  });

  it("sets up the quick walk to the line, which arrives after five steps", async () => {
    renderWithProviders(<DescentPage />);
    await map();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await screen.findByRole("img", { name: D.view_data });
    for (let k = 0; k < 5; k++) press(D.play.one_step);
    await waitFor(() =>
      expect(says(fill(D.play.status.line, { n: "5", mass: "62.04", more: "6.13", height: "0.250" }))).toBe(true),
    );
    expect(screen.getByRole("button", { name: D.play.one_step })).toBeDisabled();
  });

  it("previews the walk in the hills, no controls", async () => {
    renderWithProviders(<DescentPreview paused />);
    expect(await map()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
