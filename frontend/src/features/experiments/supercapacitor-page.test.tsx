/**
 * The page of the capacitor that is full in seconds against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the views, every equation explained; a filling and an emptying told to the end; a load that
 * is too much for the battery; the check cases' "Set it up"; the run; and the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion, for whom a start shows the end at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SupercapacitorPage, SupercapacitorPreview } from "./supercapacitor-page";
import { useTried } from "./tried";

const G = E.supercapacitor;
const STATUS = G.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const start = () => act(() => fireEvent.click(screen.getByRole("button", { name: "Start" })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** The power's track is logarithmic, so the test types the watts into its field. */
const typePower = (watts: string) => {
  const field = screen.getByRole("textbox", { name: `${G.play.power} (W)` });
  fireEvent.change(field, { target: { value: watts } });
  fireEvent.blur(field);
};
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

describe("full in seconds, empty in minutes", () => {
  it("draws both stores, what they give and the trick's layer, every equation explained", async () => {
    renderWithProviders(<SupercapacitorPage />);
    await scene();
    for (const name of [G.view_chart, G.view_layer]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Two in the background, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    await says(STATUS.fill_ready);
    expect(screen.getByTestId("clock")).toHaveTextContent(/^0\.0\s*s$/);
  });

  it("fills the capacitor in seconds and the battery in minutes", async () => {
    renderWithProviders(<SupercapacitorPage />);
    await scene();
    start();
    await says(fill(STATUS.fill_done, { cap: "9.2\u00a0s", battery: "20\u00a0min", times: "45" }));
    expect(screen.getByTestId("clock")).toHaveTextContent(/^20\s*min$/);
  });

  it("empties the capacitor first too", async () => {
    renderWithProviders(<SupercapacitorPage />);
    await scene();
    pick(G.play.task_drain);
    await says(STATUS.drain_ready);
    typePower("100");
    start();
    await says(fill(STATUS.drain_done, { cap: "81\u00a0s", battery: "61\u00a0min", times: "45" }));
  });

  it("says that a load may be too much for the battery", async () => {
    renderWithProviders(<SupercapacitorPage />);
    await scene();
    expect(screen.getByTestId("gives-battery")).toBeInTheDocument();
    pick(G.play.task_drain);
    typePower("2000");
    start();
    await says(fill(STATUS.drain_refused, { power: "2,000", most: "1,042", cap: "3.0\u00a0s" }));
    expect(screen.queryByTestId("gives-battery")).not.toBeInTheDocument();
  });

  it("sets up the emptying in small steps and the battery at its limit", async () => {
    renderWithProviders(<SupercapacitorPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await says(fill(STATUS.drain_done, { cap: "7.0\u00a0s", battery: "5.1\u00a0min", times: "43" }));
    expect(sliderText(G.play.power)).toMatch(/^1,?000/);
    act(() => fireEvent.click(buttons[5]));
    await says(fill(STATUS.fill_done, { cap: "9.2\u00a0s", battery: "20\u00a0min", times: "45" }));
  });

  it("runs where motion is welcome", async () => {
    reduceMotion(false);
    renderWithProviders(<SupercapacitorPage />);
    await scene();
    start();
    await says(STATUS.fill_first);
    await waitFor(() => expect(screen.getByTestId("clock").textContent).not.toMatch(/^0\.0/), { timeout: 60_000 });
  }, 180_000);

  it("previews both filling, no controls", async () => {
    renderWithProviders(<SupercapacitorPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
