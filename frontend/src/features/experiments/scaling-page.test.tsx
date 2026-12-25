/**
 * Why the elephant has thick legs against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the animal, Kleiber's table and
 * the trick's load, every equation explained; the elephant built like the
 * mouse, its bones carrying 55.9 times the load and breaking; with the
 * measured bones 26.8 times, upright 2.45 times with a safety of 1.22 left, as
 * thick as needed the mouse's own; "Until it breaks" at 0.567 kg, the mouse
 * itself; the elephant's 1599 W and 23.9 beats a minute; the upright case set
 * up at 300 kg; and the preview. Every number is the port's (held to the
 * engine by `simulate.test.ts`).
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ScalingPage, ScalingPreview } from "./scaling-page";
import { useTried } from "./tried";

const S = E.scaling;
const P = S.play;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
/** The status under the controls. */
const status = () =>
  screen
    .getAllByRole("status")
    .find((s) => Object.values<string>(P.status).some((line) => s.textContent?.startsWith(line.slice(0, 12))))
    ?.textContent;
const drawing = () => screen.findByRole("img", { name: S.view_animal });
/** A figure tile's text, found by its label. */
const tile = (label: string) =>
  screen
    .getAllByText(label)
    .map((el) => el.closest(".\\@container"))
    .find(Boolean)?.textContent ?? "";
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("why the elephant has thick legs", () => {
  it("draws the animal, Kleiber's table and the trick, every equation explained, the elephant's bones breaking", async () => {
    renderWithProviders(<ScalingPage />);
    await drawing();
    expect(screen.getByRole("img", { name: S.view_fire })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: S.view_trick })).toBeInTheDocument();
    // Nine in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(17);
    expect(status()).toBe(fill(P.status.breaks, { s: "55.9", s0: "3.0" }));
    expect(tile(P.figures.stress)).toContain("55.92");
    expect(tile(P.figures.power)).toContain("1,599");
    expect(tile(P.figures.pulse)).toContain("24");
    expect(tile(P.figures.beat)).toContain("1.09");
    expect(screen.getByText(fill(S.chart.caption, { slope: "0.756" }))).toBeInTheDocument();
  });

  it("measured bones carry 26.8 times the load, upright 2.45 times, as thick as needed the mouse's own", async () => {
    renderWithProviders(<ScalingPage />);
    await drawing();
    pick(P.builds.bones);
    await waitFor(() => expect(status()).toBe(fill(P.status.breaks, { s: "26.8", s0: "3.0" })));
    expect(tile(P.figures.bone)).toContain("80.7");
    pick(P.builds.upright);
    await waitFor(() => expect(status()).toBe(fill(P.status.holds, { s: "2.45", left: "1.22" })));
    expect(tile(P.figures.breaking)).toContain("7,686");
    pick(P.builds.needed);
    await waitFor(() => expect(status()).toBe(fill(P.status.needed, { s: "1.00", left: "3.00" })));
    expect(tile(P.figures.bone)).toContain("418.2");
  });

  it("breaks the mouse built like the mouse just past 0.567 kg, and shows the mouse itself", async () => {
    renderWithProviders(<ScalingPage />);
    await drawing();
    expect(tile(P.figures.breaking)).toContain("0.567");
    press(P.to_break);
    await waitFor(() => expect(status()).toBe(fill(P.status.breaks, { s: "3.00", s0: "3.0" })));
    press(P.mouse);
    await waitFor(() => expect(status()).toBe(fill(P.status.mouse, { s0: "3.0" })));
    expect(tile(P.figures.pulse)).toContain("489");
    press(P.elephant);
    await waitFor(() => expect(status()).toBe(fill(P.status.breaks, { s: "55.9", s0: "3.0" })));
  });

  it("sets up the upright case: 300 kg, 1.24 times the mouse's load", async () => {
    renderWithProviders(<ScalingPage />);
    await drawing();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toBe(fill(P.status.holds, { s: "1.24", left: "2.42" })));
    expect(screen.getByRole("radio", { name: P.builds.upright })).toBeChecked();
  });

  it("previews the mouse growing to the elephant, no controls", async () => {
    renderWithProviders(<ScalingPreview paused />);
    expect(await screen.findByRole("img", { name: S.view_animal })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
