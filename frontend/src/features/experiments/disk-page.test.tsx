/**
 * Euler's disk: the page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the disc from the side and from above,
 * the energy and the air's finite time, the lift-off at 103 Hz, the answer held
 * back until the disc lies still, the last ten seconds, a smaller disc, and the
 * check cases' "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DiskPage } from "./disk-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const D = E.disk;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);

async function sideView() {
  return screen.findByRole("img", { name: D.side_view });
}

describe("Euler's disk", () => {
  it("draws the disc from the side and from above and says why its whirr rises, every equation explained", async () => {
    renderWithProviders(<DiskPage />);
    await sideView();
    expect(screen.getByRole("img", { name: D.top_view })).toBeInTheDocument();
    // The toy from 10°: 38.5 mJ; flat after 495.9 s, a second before at 1.26° and 34.7 Hz.
    expect(screen.getByText(fill(D.sweet.energy, { energy: "38.5", tilt: "10.0" }))).toBeInTheDocument();
    expect(
      screen.getByText(fill(D.sweet.air, { stop: "495.9", second_tilt: "1.26", second_hz: "34.7" })),
    ).toBeInTheDocument();
    // Off the table 1.46 ms before the end, at 103 Hz and 0.14°, after 7332 rounds and 62 of the mark.
    expect(
      screen.getByText(
        fill(D.sweet.end, { lift: "1.46", end_hz: "103", end_tilt: "0.14", turns: "7,332", face: "62" }),
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(D.sweet.measured)).toBeInTheDocument();
    expect(screen.getByText(D.sweet.time)).toBeInTheDocument();
    // Seven in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
  });

  it("waits tilted until it is spun, and holds back the answer until asked: higher, from 12.3 to 103 Hz", async () => {
    renderWithProviders(<DiskPage />);
    await sideView();
    expect(screen.getByText(fill(D.play.ready, { tilt: "10.0" }))).toBeInTheDocument();
    const verdict = fill(D.play.verdict, { start: "12.3", end: "103", time: "495.9" });
    expect(screen.queryByText(verdict)).not.toBeInTheDocument();
    showAnswer();
    expect(screen.getByText(verdict)).toBeInTheDocument();
    expect(screen.getByText(D.play.caption)).toBeInTheDocument();
  });

  it("goes to the last ten seconds at real time when asked", async () => {
    renderWithProviders(<DiskPage />);
    await sideView();
    act(() => fireEvent.click(screen.getByRole("button", { name: D.play.last })));
    expect(await screen.findByText(fill(D.play.rolling, { left: "10.0" }))).toBeInTheDocument();
  });

  it("makes the disc smaller, the time to lie flat shorter with it", async () => {
    renderWithProviders(<DiskPage />);
    await sideView();
    setSlider(D.change.radius, "2");
    expect(sliderText(D.change.radius)).toContain("2.00");
    // The toy scaled to 2 cm, 60.7 g: flat after 141.1 s from 10°.
    expect(
      await screen.findByText(fill(D.sweet.air, { stop: "141.1", second_tilt: "1.92", second_hz: "38.5" })),
    ).toBeInTheDocument();
  });

  it("sets up the toy tilted 5° from its check case, flat after 62.0 s", async () => {
    renderWithProviders(<DiskPage />);
    await sideView();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(D.change.tilt)).toContain("5.0"));
    expect(
      await screen.findByText(fill(D.sweet.air, { stop: "62.0", second_tilt: "1.26", second_hz: "34.7" })),
    ).toBeInTheDocument();
  });
});
