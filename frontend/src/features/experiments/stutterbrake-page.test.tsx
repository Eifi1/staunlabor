/**
 * The page of braking without a skid against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation
 * explained; both cars braked to their end; no steering, no swerve; the check cases' "Set it up"; and the preview.
 *
 * But for the run itself the page is read for a reader who asked for reduced motion, for whom the cars wait.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StutterbrakePage, StutterbrakePreview } from "./stutterbrake-page";
import { useTried } from "./tried";

const P = E.stutterbrake;
const S = P.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text), {
    timeout: 60_000,
  });
const scene = () => screen.findByRole("img", { name: P.view_scene });
const setUp = async (which: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[which]));
};
/** What becomes of the page's own two cars. */
const START = [
  fill(S.locked.hits, { kmh: "37.7", side: "0.7" }),
  fill(S.antilock.passes, { kmh: "39.2", side: "2.5" }),
].join(" ");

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

describe("braking without a skid", () => {
  it("draws both roads and both charts, every equation explained, the cars waiting", async () => {
    renderWithProviders(<StutterbrakePage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [P.view_wheels, P.view_shares]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(S.drive);
  });

  it(
    "drives the locked car into the obstacle and the antilock's past it; a change sends both back",
    { timeout: 180_000 },
    async () => {
      reduceMotion(false);
      renderWithProviders(<StutterbrakePage />);
      await scene();
      await says(START);
      expect(screen.getByText(P.scene.hit.replace("{{v}}", "38").replaceAll("\u00a0", " "))).toBeInTheDocument();
      setSlider(P.play.ahead, 60);
      await says(S.drive);
    },
  );

  it("sets up the page's own drive, straight braking and gravel", async () => {
    renderWithProviders(<StutterbrakePage />);
    await scene();
    await setUp(3);
    await says(START);
    await setUp(0);
    await waitFor(() => expect(sliderText(P.play.steer)).toMatch(/^0/));
    await says(
      `${fill(S.locked.hits, { kmh: "37.5", side: "0.0" })} ${fill(S.antilock.hits, { kmh: "36.3", side: "0.0" })}`,
    );
    await setUp(2);
    await waitFor(() => expect(screen.getByRole("radio", { name: P.play.roads.gravel })).toBeChecked());
    await says(
      `${fill(S.locked.hits, { kmh: "41.0", side: "0.0" })} ${fill(S.antilock.hits, { kmh: "49.2", side: "0.0" })}`,
    );
  });

  it("previews both cars, no controls", async () => {
    renderWithProviders(<StutterbrakePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
