/**
 * The racket that turns over's page against a mocked engine whose answer is
 * the real engine's (`src/test/experiments.ts`): the body, its angular
 * velocities and the trick's sphere, every equation explained; the racket
 * thrown end over end turning over after 0.38 s, the phone after 0.45 s, the
 * book after 0.62 s; about its length 35° of wobble and never over, flat never
 * either; a box with its own sides; the check cases' "Set it up"; and the preview.
 *
 * The twin waits for a reader who asked for reduced motion, so no frame runs.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RacketPage, RacketPreview } from "./racket-page";

const R = E.racket;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line under the sliders: steady, waiting for the first turn-over, or over so often. */
const status = () =>
  screen.getAllByRole("status").find((element) => /°| s\b/.test(element.textContent ?? ""))?.textContent;
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const body = () => screen.findByRole("img", { name: R.view_body });
const waiting = (first: string) => fill(R.play.status.waiting, { first });
const steady = (tilt: string) => fill(R.play.status.steady, { tilt });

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

describe("the racket that turns over", () => {
  it("draws the body, its angular velocities and the sphere, every equation explained", async () => {
    renderWithProviders(<RacketPage />);
    await body();
    expect(screen.getByLabelText(R.view_chart)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: R.view_trick })).toBeInTheDocument();
    // Seven in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(waiting("0.38"));
    expect(screen.getByText(R.model.linear_numbers)).toBeInTheDocument();
    expect(screen.getByText(R.model.elliptic_numbers)).toBeInTheDocument();
    expect(screen.getByText(R.sweet.numbers)).toBeInTheDocument();
  });

  it("turns the phone and the book over too, later", async () => {
    renderWithProviders(<RacketPage />);
    await body();
    pick(R.play.shapes.phone);
    await waitFor(() => expect(status()).toBe(waiting("0.45")));
    pick(R.play.shapes.book);
    await waitFor(() => expect(status()).toBe(waiting("0.62")));
  });

  it("spun about its length or flat it never turns over", async () => {
    renderWithProviders(<RacketPage />);
    await body();
    pick(R.play.axes["1"]);
    await waitFor(() => expect(status()).toBe(steady("35.4")));
    expect(screen.getAllByText(R.figures.middle_only)).toHaveLength(1);
    pick(R.play.axes["3"]);
    await waitFor(() => expect(status()).toBe(steady("0.2")));
  });

  it("a box takes its own sides, kept in order", async () => {
    renderWithProviders(<RacketPage />);
    await body();
    expect(screen.queryByRole("slider", { name: R.play.length_m })).not.toBeInTheDocument();
    pick(R.play.shapes.box);
    await waitFor(() => expect(status()).toBe(waiting("0.51")));
    setSlider(R.play.length_m, "30");
    await waitFor(() => expect(status()).toBe(waiting("0.44")));
    // A width past the length is held half a centimetre under it.
    setSlider(R.play.width_m, "40");
    await waitFor(() => expect(screen.getByRole("slider", { name: R.play.width_m })).toHaveValue("29.5"));
  });

  it("sets up the book thrown nearly perfectly and the phone spun flat", async () => {
    renderWithProviders(<RacketPage />);
    await body();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toBe(waiting("2.09")));
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toBe(steady("0.0")));
  });

  it("previews the racket turning over, no controls", async () => {
    renderWithProviders(<RacketPreview paused />);
    expect(await body()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
