/**
 * The page of the wire that gives itself up against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the views, every equation explained; the wire that melts, the one that holds while the
 * cable rests too warm, the one too thick, whose cable ends first; what the tiles say; the check cases' "Set it up";
 * the run; and the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion, for whom the switch shows at once how it
 * ends.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FusePage, FusePreview } from "./fuse-page";
import { useTried } from "./tried";

const G = E.fuse;
const STATUS = G.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const click = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: G.view_scene });
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));
const melted = () => screen.getByTestId("wire").getAttribute("data-melted");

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

describe("the wire that gives itself up", () => {
  it("draws wire and cable and how long each stands a current, every equation explained", async () => {
    renderWithProviders(<FusePage />);
    await scene();
    for (const name of [G.view_times, G.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(STATUS.off);
    expect(melted()).toBe("false");
  });

  it("melts the wire after a second, the cable hardly warm", async () => {
    renderWithProviders(<FusePage />);
    await scene();
    click(G.play.switch_on);
    await says(fill(STATUS.wire, { time: "1\u00a0s", cable: "28" }));
    expect(melted()).toBe("true");
    // Another current is a new trial.
    setSlider(G.play.wire, "0.6");
    await says(STATUS.off);
    expect(melted()).toBe("false");
  });

  it("lets the cable rest too warm where the wire just holds", async () => {
    renderWithProviders(<FusePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    // The first case sets 29 A, a little over what the wire bears.
    act(() => fireEvent.click(buttons[0]));
    await says(fill(STATUS.wire, { time: "18\u00a0s", cable: "49" }));
    // The fifth: a wire too thick, 33 A, and the cable slowly at its end.
    act(() => fireEvent.click(buttons[4]));
    await says(fill(STATUS.cable, { time: "2.6\u00a0min", wire: "113" }));
    expect(melted()).toBe("false");
    expect(screen.getByText(G.play.never)).toBeInTheDocument();
    // The thicker cable bears it, and rests above 70 °C.
    pick(G.play.cable_25);
    click(G.play.switch_on);
    await says(fill(STATUS.rests_hot, { wire: "113", cable: "96" }));
  });

  it("warms step by step where motion is welcome", async () => {
    reduceMotion(false);
    renderWithProviders(<FusePage />);
    await scene();
    expect(screen.queryByTestId("now")).not.toBeInTheDocument();
    click(G.play.switch_on);
    await says(fill(STATUS.warms, { amps: "60" }));
    await waitFor(() => expect(screen.getByTestId("now")).toBeInTheDocument(), { timeout: 60_000 });
  }, 180_000);

  it("previews the wire, no controls", async () => {
    renderWithProviders(<FusePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
