/**
 * The lynx and the hare's page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the forest, the path and the
 * trick's drawing, every equation explained; 1900's hares growing while the
 * lynxes still fall; the cycle's 10.30 years, the lynxes 1.49 years behind;
 * twice the hares' growth doubling only the lynxes' balance; food limited, a
 * spiral; the check cases' "Set it up"; and the preview.
 *
 * The twin waits for its first run; once it runs, its clock moves, so a status
 * that names the year is matched by its words, not its figures.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PredatorPage, PredatorPreview } from "./predator-page";

const P = E.predator;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: the year, the two numbers and which grows. */
const status = () => screen.getAllByRole("status").find((element) => element.matches("p.text-primary"))?.textContent;
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: P.view_scene });
/** A status line with its year and numbers as any figures. */
const shaped = (line: string) =>
  new RegExp(`^${line.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\{\\\{\w+\\\}\\\}/g, "[\\d.]+")}$`);

beforeEach(() => {
  mockExperiments();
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

describe("the lynx and the hare", () => {
  it("draws the forest, the path and the trick, every equation explained, 1900's hares growing", async () => {
    renderWithProviders(<PredatorPage />);
    await scene();
    expect(screen.getByRole("img", { name: P.view_phase })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_trick })).toBeInTheDocument();
    // Eight in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(15);
    expect(status()).toBe(fill(P.play.status.hare_up, { year: "1900", hares: "30.0", lynxes: "4.0" }));
    expect(screen.getByText(P.model.system_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.model.means_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
    // The trick's lynxes' top in two lines, its years the second.
    expect(screen.getByText(fill(P.trick.lynx_peak, { n: "1.49" }).split(", ")[1])).toBeInTheDocument();
  });

  it("shows the page's cycle: 10.30 years, the lynxes 1.49 behind, the balance and the misses", async () => {
    renderWithProviders(<PredatorPage />);
    await scene();
    for (const figure of ["10.30", "9.27", "1.49", "14", "31.7", "19.4", "75.6", "54.8", "757.9"]) {
      expect(screen.getAllByText(figure).length, figure).toBeGreaterThan(0);
    }
  });

  it("runs into the quarter where both grow", async () => {
    renderWithProviders(<PredatorPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.start })));
    await waitFor(() => expect(status()).toMatch(shaped(P.play.status.both_up)));
  });

  it("twice the hares' growth raises only the lynxes' balance; limited food spirals in", async () => {
    renderWithProviders(<PredatorPage />);
    await scene();
    setSlider(P.play.alpha, "1.1");
    await waitFor(() => expect(screen.getAllByText("38.9").length).toBeGreaterThan(0));
    expect(screen.getAllByText("31.7").length).toBeGreaterThan(0);
    setSlider(P.play.alpha, "0.5486");
    pick(P.play.food_on);
    await waitFor(() => expect(screen.getAllByText("7.97").length).toBeGreaterThan(0));
    expect(screen.getAllByText("13.2").length).toBeGreaterThan(0);
    expect(screen.getAllByText("11.36").length).toBeGreaterThan(0);
    expect(screen.getByRole("slider", { name: P.play.capacity })).toBeInTheDocument();
  });

  it("sets up the cycle near the balance and the limited food", async () => {
    renderWithProviders(<PredatorPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    // Near the balance the cycle and the small cycle are both 9.27 years.
    await waitFor(() => expect(screen.getAllByText("9.27").length).toBeGreaterThanOrEqual(2));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(screen.getAllByText("7.97").length).toBeGreaterThan(0));
  });

  it("previews the page's forest, no controls", async () => {
    renderWithProviders(<PredatorPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
