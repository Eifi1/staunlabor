/**
 * The page of the turning field against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the views, every equation explained; the wheel that settles a little behind
 * its field; two wires swapped; a load it carries but cannot start; one too heavy; one coil, which needs a
 * push; the check cases' "Set it up"; the run; and the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion, for whom every change shows at
 * once what becomes of it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RotorPage, RotorPreview } from "./rotor-page";
import { useTried } from "./tried";

const G = E.rotor;
const STATUS = G.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const click = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: G.view_scene });
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));

function reduceMotion(reduced: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  reduceMotion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the field that turns", () => {
  it("draws the motor, its torque and the trick's three motors, every equation explained", async () => {
    renderWithProviders(<RotorPage />);
    await scene();
    for (const name of [G.view_torque, G.view_kinds]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(fill(STATUS.run, { n: "2,986", less: "14" }));
    for (const coil of ["coil-1", "coil-2", "coil-3"]) expect(screen.getByTestId(coil)).toBeInTheDocument();
  });

  it("turns the other way once two wires are swapped", async () => {
    renderWithProviders(<RotorPage />);
    await scene();
    expect(screen.getByText(/2,986\/min ↻/)).toBeInTheDocument();
    pick(G.play.wires_swapped);
    await waitFor(() => expect(screen.getByText(/2,986\/min ↺/)).toBeInTheDocument());
    await says(fill(STATUS.run, { n: "2,986", less: "14" }));
  });

  it("carries a load it could not start, until it is too heavy; then it stands", async () => {
    renderWithProviders(<RotorPage />);
    await scene();
    setSlider(G.play.load, "65.9");
    await says(fill(STATUS.run_only, { n: "2,900", less: "100" }));
    setSlider(G.play.load, "140");
    await says(fill(STATUS.heavy, { most: "131.8" }));
    expect(screen.getAllByText(G.play.too_heavy).length).toBeGreaterThan(0);
    setSlider(G.play.load, "65.9");
    await says(fill(STATUS.stays, { start: "32.2" }));
    setSlider(G.play.load, "0");
    await says(STATUS.free);
  });

  it("with one coil only hums until it is pushed hard enough", async () => {
    renderWithProviders(<RotorPage />);
    await scene();
    setSlider(G.play.load, "140");
    await says(fill(STATUS.heavy, { most: "131.8" }));
    pick(G.play.one);
    await says(fill(STATUS.one_heavy, { most: "12.7" }));
    setSlider(G.play.load, "0");
    await says(STATUS.hums);
    click(G.play.push);
    await says(fill(STATUS.run_only, { n: "2,977", less: "23" }));
    expect(screen.getByText(G.scene.swings)).toBeInTheDocument();
    expect(screen.queryByTestId("coil-2")).not.toBeInTheDocument();
  });

  it("adds up the pushes a loaded single coil needs, for reduced motion too", async () => {
    renderWithProviders(<RotorPage />);
    await scene();
    setSlider(G.play.load, "140");
    await says(fill(STATUS.heavy, { most: "131.8" }));
    pick(G.play.one);
    setSlider(G.play.load, "10");
    await says(STATUS.hums);
    click(G.play.push);
    await says(STATUS.slower);
    click(G.play.push);
    await says(STATUS.slower);
    click(G.play.push);
    await says(fill(STATUS.run_only, { n: "2,810", less: "190" }));
  });

  it("sets up the exercise's motor under its rated load, and the single coil", async () => {
    renderWithProviders(<RotorPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(fill(STATUS.run_only, { n: "2,900", less: "100" }));
    act(() => fireEvent.click(buttons[2]));
    await says(fill(STATUS.stays, { start: "32.2" }));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(G.play.most)).toMatch(/^182.6/));
    act(() => fireEvent.click(buttons[4]));
    expect(await screen.findByText(G.scene.swings)).toBeInTheDocument();
    expect(sliderText(G.play.load)).toMatch(/^12/);
  });

  it("runs up by itself where motion is welcome", async () => {
    reduceMotion(false);
    renderWithProviders(<RotorPage />);
    await scene();
    const wheel = () => screen.getByTestId("wheel").getAttribute("transform");
    const first = wheel();
    await waitFor(() => expect(wheel()).not.toBe(first), { timeout: 60_000 });
    await says(STATUS.faster);
  }, 180_000);

  it("previews the motor, no controls", async () => {
    renderWithProviders(<RotorPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
