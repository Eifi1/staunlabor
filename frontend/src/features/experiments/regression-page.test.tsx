/**
 * The page "After the best comes the middling" against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; the first test alone, then the
 * second with the best fallen and the worst risen; blame that harms and still seems to help; the lot; all
 * skill; new people; the check cases' "Set it up"; the preview.
 *
 * The second test is read for a reader who asked for reduced motion, for whom the lines are there at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RegressionPage, RegressionPreview } from "./regression-page";

const R = E.regression;
const S = R.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line above the controls. */
const status = () => document.querySelector("p[role=status]")?.textContent ?? "";
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const crowd = () => screen.findByRole("img", { name: R.view_crowd });
const FIRST = fill(S.first, { n: "10", best: "68.0", worst: "36.0" });
const second = (worst: string, up: string) => fill(S.second, { n: "10", best: "\u22128.7", down: "9", worst, up });

beforeEach(() => {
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

describe("after the best comes the middling", () => {
  it("draws the first test, the way back and Galton's table, every equation explained", async () => {
    renderWithProviders(<RegressionPage />);
    await crowd();
    for (const name of [R.view_back, R.view_galton]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: R.view_change })).not.toBeInTheDocument();
    expect(screen.getAllByTestId("galton")).toHaveLength(9);
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(FIRST);
  });

  it("lets the best fall and the worst rise in the second test, with words that did nothing", async () => {
    renderWithProviders(<RegressionPage />);
    await crowd();
    press(R.play.test);
    await waitFor(() => expect(status()).toBe(`${second("+7.4", "8")} ${S.nothing}`));
    expect(screen.getAllByTestId("change")).toHaveLength(2);
    expect(screen.getByRole("button", { name: R.play.test })).toBeDisabled();
    press(R.play.new);
    await waitFor(() => expect(status()).toBe(fill(S.first, { n: "10", best: "63.6", worst: "33.1" })));
  });

  it("shows blame that harms still followed by better scores", async () => {
    renderWithProviders(<RegressionPage />);
    await crowd();
    press(R.play.test);
    setSlider(R.play.blame, "-3");
    const words = fill(S.words, { praise: "0.0", blame: "\u22123.0" });
    await waitFor(() => expect(status()).toContain(words));
    expect(status()).toContain("+4.4");
  });

  it("speaks to half of them by lot and says what chance alone does", async () => {
    renderWithProviders(<RegressionPage />);
    await crowd();
    press(R.play.test);
    pick(R.play.spoken_half);
    await waitFor(() => expect(screen.getAllByTestId("change")).toHaveLength(4));
    expect(status()).toContain("5.6");
    expect(screen.getByText(R.play.legend_left)).toBeInTheDocument();
  });

  it("changes nothing where all is skill", async () => {
    renderWithProviders(<RegressionPage />);
    await crowd();
    press(R.play.test);
    setSlider(R.play.skill, "100");
    const still = fill(S.second, { n: "10", best: "0.0", down: "0", worst: "0.0", up: "0" });
    await waitFor(() => expect(status()).toBe(`${still} ${S.nothing}`));
  });

  it("sets up the fifty of a thousand, both tests taken", async () => {
    renderWithProviders(<RegressionPage />);
    await crowd();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    const fifty = fill(S.second, { n: "50", best: "\u221211.4", down: "46", worst: "+11.0", up: "45" });
    await waitFor(() => expect(status()).toBe(`${fifty} ${S.nothing}`));
  });

  it("previews crowd after crowd, no controls", async () => {
    renderWithProviders(<RegressionPreview paused />);
    expect(await crowd()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
