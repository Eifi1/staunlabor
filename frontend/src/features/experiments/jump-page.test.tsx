/**
 * The jump in the sink's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the plate from the side and above and
 * the trick's chart, every equation explained; the ring at 5.49 cm at an open
 * edge 3.83 mm deep; half and twice the flow, 3.14 and 9.52 cm; a wall of 6 mm
 * drawing it in to 4.07 cm, soap letting it out to 6.65 cm; a deep wall
 * drowning the jet, a low one letting the film run; the check cases' "Set it
 * up"; and the preview.
 *
 * The twin waits for a reader who asked for reduced motion, so no frame runs.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { JumpPage, JumpPreview } from "./jump-page";

const J = E.jump;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line under the sliders: the jet, the film and the ring, or why there is none. */
const status = () =>
  screen.getAllByRole("status").find((element) => / mm/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: J.view_scene });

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

describe("the jump in the sink", () => {
  it("draws the plate and the trick, every equation explained, the ring at 5.49 cm", async () => {
    renderWithProviders(<JumpPage />);
    await scene();
    expect(screen.getByRole("img", { name: J.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(
      fill(J.play.status.jump, { u: "2.21", h1: "0.32", v1: "45.3", r: "5.49", H: "3.83", ratio: "12.0" }),
    );
    expect(screen.getByText(J.model.film_numbers)).toBeInTheDocument();
    expect(screen.getByText(J.model.balance_numbers)).toBeInTheDocument();
    expect(screen.getByText(J.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(fill(J.trick.ring, { r: "5.5" }))).toBeInTheDocument();
  });

  it("halves and doubles the flow: the ring at 3.14 and 9.52 cm", async () => {
    renderWithProviders(<JumpPage />);
    await scene();
    press(J.play.half);
    await waitFor(() => expect(status()).toMatch(/ 3\.14 cm /));
    press(J.play.double);
    press(J.play.double);
    await waitFor(() => expect(status()).toMatch(/ 9\.52 cm /));
    expect(screen.getByRole("button", { name: J.play.double })).toBeDisabled();
  });

  it("a wall of 6 mm draws the ring in to 4.07 cm, soap at an open edge lets it out to 6.65 cm", async () => {
    renderWithProviders(<JumpPage />);
    await scene();
    pick(J.play.edge_wall);
    await waitFor(() => expect(status()).toMatch(/ 4\.07 cm .* 6\.00 mm/));
    pick(J.play.edge_open);
    act(() => fireEvent.change(screen.getByRole("combobox", { name: J.play.liquid }), { target: { value: "soapy" } }));
    await waitFor(() => expect(status()).toMatch(/ 6\.65 cm .* 2\.75 mm/));
  });

  it("a deep wall drowns the jet, a low one lets the film run to the edge", async () => {
    renderWithProviders(<JumpPage />);
    await scene();
    pick(J.play.edge_wall);
    setSlider(J.play.flow, "0.5");
    setSlider(J.play.fall, "5");
    setSlider(J.play.depth, "10");
    await waitFor(() => expect(status()).toBe(fill(J.play.status.drowned, { H: "10.0" })));
    setSlider(J.play.flow, "6");
    setSlider(J.play.fall, "20");
    setSlider(J.play.depth, "1");
    await waitFor(() => expect(status()).toBe(fill(J.play.status.shallow, { H: "1.0" })));
  });

  it("sets up the wall's and the open edge's cases", async () => {
    renderWithProviders(<JumpPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toMatch(/ 4\.07 cm /));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toMatch(/ 5\.49 cm /));
  });

  it("previews the tap turned up and down, no controls", async () => {
    renderWithProviders(<JumpPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
