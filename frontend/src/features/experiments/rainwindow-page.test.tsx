/**
 * The page of the drop on the pane against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation
 * explained; the drop that only just stays and the one that is just too large; the run, alone and among the small drops; the one
 * that creeps and the one faster than was measured; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RainwindowPage, RainwindowPreview } from "./rainwindow-page";
import { useTried } from "./tried";

const R = E.rainwindow;
const S = R.play.status;
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const says = (...parts: string[]) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(
      plain(parts.join(" ")),
    ),
  );
const scene = () => screen.findByRole("img", { name: R.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

const STAYS = fill(S.stays, { weight: "41.01", hold: "44.32" });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});
afterEach(() => vi.useRealTimers());

describe("the drop on the pane", () => {
  it("opens with a drop that only just stays, the drawings there and every equation explained", async () => {
    renderWithProviders(<RainwindowPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [R.view_forces, R.view_run]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(STAYS);
    expect(screen.queryByRole("slider", { name: R.play.at })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start" })).toBeDisabled();
  });

  it("lets a drop run that is just too large, and shows the moment the reader picks", async () => {
    renderWithProviders(<RainwindowPage />);
    await scene();
    press(R.play.enough);
    expect(screen.getByRole("slider", { name: R.play.drop })).toHaveValue("2.08");
    await says(fill(S.runs, { weight: "46.13", hold: "46.09" }), S.slow);
    const top = screen.getByTestId("drop").getAttribute("cy");
    setSlider(R.play.at, "9");
    expect(Number(screen.getByTestId("drop").getAttribute("cy"))).toBeGreaterThan(Number(top));
  });

  it("says how fast it gets, with the small drops and without", async () => {
    renderWithProviders(<RainwindowPage />);
    await scene();
    setSlider(R.play.drop, "2.5");
    const forces = fill(S.runs, { weight: "80.10", hold: "55.40" });
    await says(forces, fill(S.foot, { s: "2.60", speed: "12.2", mm: "3.9" }));
    setSlider(R.play.crowd, "0");
    await says(forces, fill(S.foot_alone, { s: "7.00", speed: "2.1" }));
  });

  it("owns up to a speed nobody measured", async () => {
    renderWithProviders(<RainwindowPage />);
    await scene();
    pick(R.play.surfaces.teflon);
    setSlider(R.play.drop, "5");
    await waitFor(() =>
      expect(
        screen.getAllByRole("status").some((element) => plain(element.textContent).endsWith(plain(S.too_fast))),
      ).toBe(true),
    );
  });

  it("runs down to the pane's foot", async () => {
    renderWithProviders(<RainwindowPage />);
    await scene();
    pick(R.play.surfaces.teflon);
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    press("Start");
    // Frame by frame, each drawn before the next: one jump of four seconds would be drawn once only.
    for (let k = 0; k < 250; k += 1) act(() => void vi.advanceTimersByTime(16));
    const drop = Number(screen.getByTestId("drop").getAttribute("cy"));
    // 15 cm at one and a half units a millimetre, from 45 on.
    expect(drop).toBeCloseTo(270, 5);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<RainwindowPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(screen.getByRole("slider", { name: R.play.drop })).toHaveValue("3.86");
    expect(screen.getByRole("slider", { name: R.play.tilt })).toHaveValue("10");
    act(() => fireEvent.click(buttons[5]));
    expect(screen.getByRole("slider", { name: R.play.drop })).toHaveValue("2.5");
    act(() => fireEvent.click(buttons[2]));
    await says(STAYS);
  });

  it("previews the run, no controls", async () => {
    renderWithProviders(<RainwindowPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("small")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
