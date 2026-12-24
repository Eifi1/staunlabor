/**
 * The quicksand's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the beach and the forces drawn, every equation explained; the man sunk to
 * just below the navel, the woman a little less deep; firm ground, plain water and a load that takes the
 * figure under; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the figure stands where it stops at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { QuicksandPage, QuicksandPreview } from "./quicksand-page";
import { useTried } from "./tried";

const Q = E.quicksand;
const S = Q.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const floats = (depth: string, share: string, part: keyof typeof S.at) =>
  says(`${fill(S.floats, { depth, share })} ${S.at[part]}`);
const beach = () => screen.findByRole("img", { name: Q.view_beach });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the quicksand", () => {
  it("draws the beach and the forces, every equation explained, the man sunk to just below the navel", async () => {
    renderWithProviders(<QuicksandPage />);
    expect(await beach()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: Q.view_forces })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await floats("1.03", "50", "lower_trunk");
  });

  it("sinks the woman to 1.00 m, by the same share", async () => {
    renderWithProviders(<QuicksandPage />);
    await beach();
    act(() => fireEvent.click(screen.getByRole("radio", { name: Q.play.people.woman })));
    await floats("1.00", "50", "lower_trunk");
  });

  it("stands on firm sand until the water presses hard enough", async () => {
    renderWithProviders(<QuicksandPage />);
    await beach();
    press(Q.play.firm);
    await says(fill(S.firm, { need: "0.99", left: "100" }));
    expect(screen.getByText(Q.scene.firm)).toBeInTheDocument();
    setSlider(Q.play.gradient, "0.5");
    await says(fill(S.firm, { need: "0.99", left: "49" }));
    press(Q.play.quick);
    await floats("1.03", "50", "lower_trunk");
  });

  it("says that a few grains carry nobody but in the model", async () => {
    renderWithProviders(<QuicksandPage />);
    await beach();
    press(Q.play.firm);
    setSlider(Q.play.solids, "5");
    await says(S.thin);
    expect(screen.getByText(Q.scene.thin)).toBeInTheDocument();
    setSlider(Q.play.solids, "40");
    await says(fill(S.firm, { need: "0.66", left: "100" }));
  });

  it("carries 72 kg on top of the man, not 73, and in plain water nothing stays above", async () => {
    renderWithProviders(<QuicksandPage />);
    await beach();
    setSlider(Q.play.load, "72");
    await floats("1.73", "99.8", "head");
    setSlider(Q.play.load, "73");
    await says(S.under);
    setSlider(Q.play.load, "0");
    press(Q.play.water);
    await says(S.under_water);
  });

  it("sets up the paper's mixture and the load at the limit", async () => {
    renderWithProviders(<QuicksandPage />);
    await beach();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await floats("1.18", "62", "middle_trunk");
    act(() => fireEvent.click(buttons[3]));
    await floats("1.71", "99", "head");
  });

  it("previews the sinking, no controls", async () => {
    renderWithProviders(<QuicksandPreview paused />);
    expect(await beach()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
