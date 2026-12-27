/**
 * The page of the bell that switches itself off against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the views, every equation explained; the bell that rings, the one without inductance that
 * stands at its contact, the one that does not reach the gong and the one too weak to open the contact; the check cases'
 * "Set it up"; the run; the sound greyed out where there is none; and the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion: what it says is the run-in bell's.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DoorbellPage, DoorbellPreview } from "./doorbell-page";
import { useTried } from "./tried";

const G = E.doorbell;
const STATUS = G.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** As the library reads a text: its hard spaces as plain ones. */
const plain = (line: string) => line.replace(/\u00a0/g, " ");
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

describe("the bell that switches itself off", () => {
  it("draws the bell, its pull there and back and the trick's two bells, every equation explained", async () => {
    renderWithProviders(<DoorbellPage />);
    await scene();
    for (const name of [G.view_loop, G.view_trace]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the background, six check cases.
    expect(legends()).toHaveLength(10);
    await says(fill(STATUS.rings, { rate: "21.4" }));
    expect(screen.getByTestId("area")).toBeInTheDocument();
    expect(screen.queryByTestId("no-area")).not.toBeInTheDocument();
  });

  it("falls still at its contact without inductance, the pull the same there and back", async () => {
    renderWithProviders(<DoorbellPage />);
    await scene();
    setSlider(G.play.inductance, "0");
    await says(STATUS.stands);
    expect(screen.getByTestId("no-area")).toBeInTheDocument();
    expect(screen.queryByTestId("area")).not.toBeInTheDocument();
  });

  it("swings short of the gong with little inductance, and never opens the contact on a weak battery", async () => {
    renderWithProviders(<DoorbellPage />);
    await scene();
    setSlider(G.play.inductance, "9");
    await says(fill(STATUS.hums, { swings: "19.1", reach: "2.85", gong: "3.0" }));
    setSlider(G.play.battery, "2");
    await says(fill(STATUS.held, { reach: "0.42" }));
  });

  it("sets up the bell without inductance and the weak battery", async () => {
    renderWithProviders(<DoorbellPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(STATUS.stands);
    act(() => fireEvent.click(buttons[3]));
    await says(fill(STATUS.held, { reach: "0.42" }));
    expect(sliderText(G.play.battery)).toMatch(/^2/);
  });

  it("moves the arm where motion is welcome", async () => {
    reduceMotion(false);
    renderWithProviders(<DoorbellPage />);
    await scene();
    const arm = () => screen.getByTestId("arm").getAttribute("x2");
    const first = arm();
    await waitFor(() => expect(arm()).not.toBe(first), { timeout: 60_000 });
  }, 180_000);

  it("presses the button anew at a new setting: a weak battery is told from rest, not of an arm that swings", async () => {
    reduceMotion(false);
    renderWithProviders(<DoorbellPage />);
    await scene();
    const arm = () => screen.getByTestId("arm").getAttribute("x2");
    const rest = arm();
    await waitFor(() => expect(arm()).not.toBe(rest), { timeout: 60_000 });
    fireEvent.click(screen.getByRole("button", { name: PLAY.pause }));
    setSlider(G.play.battery, "2.3");
    await says(fill(STATUS.held, { reach: "0.55" }));
    expect(screen.getByText(plain(fill(G.scene.time, { n: "0.00" })))).toBeInTheDocument();
  }, 180_000);

  it("greys the sound out where the browser has none", async () => {
    renderWithProviders(<DoorbellPage />);
    await scene();
    expect(screen.getByRole("switch", { name: E.play.sound })).toBeDisabled();
  });

  it("previews the bell, no controls", async () => {
    renderWithProviders(<DoorbellPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
