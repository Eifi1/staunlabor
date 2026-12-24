/**
 * The page of the narrower, the wider, against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the views, every equation explained; the spot that shrinks with the
 * slit's shadow and grows with the wave's fan; the button for the narrowest; electrons and
 * molecules; the check cases' "Set it up"; the run, which closes the slit; and the preview.
 *
 * The slit waits for the reader, so but for the run nothing moves.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { useTried } from "./tried";
import { UncertaintyPage, UncertaintyPreview } from "./uncertainty-page";

const W = E.uncertainty;
const STATUS = W.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const click = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: W.view_scene });
const choose = (traveller: string) =>
  act(() =>
    fireEvent.change(screen.getByRole("combobox", { name: W.play.traveller }), { target: { value: traveller } }),
  );
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));
/** How tall the beam is drawn where it meets the screen. */
const beamAtScreen = () => {
  const points = screen.getByTestId("beam").getAttribute("points")!.split(" ");
  const half = points.length / 2;
  return Number(points[half].split(",")[1]) - Number(points[half - 1].split(",")[1]);
};

const OPEN = fill(STATUS.shadow, { slit: "5.00 mm", half: "2.53 mm" });
const NARROWEST = fill(STATUS.best, { slit: "1.57 mm", half: "0.57 mm" });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the narrower, the wider", () => {
  it("draws the slit, the widths and the three areas, every equation explained", async () => {
    renderWithProviders(<UncertaintyPage />);
    await scene();
    for (const name of [W.view_chart, W.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(OPEN);
  });

  it("makes the spot narrower with the slit at first, then wider", async () => {
    renderWithProviders(<UncertaintyPage />);
    await scene();
    const open = beamAtScreen();
    click(W.play.best);
    await says(NARROWEST);
    const narrowest = beamAtScreen();
    expect(narrowest).toBeLessThan(open / 4);
    act(() => fireEvent.click(screen.getAllByRole("button", { name: E.checks.set_up })[4]));
    await says(fill(STATUS.fan, { slit: "0.10 mm", half: "7.03 mm" }));
    expect(beamAtScreen()).toBeGreaterThan(10 * narrowest);
  });

  it("does the same with electrons and with molecules, on their own scale", async () => {
    renderWithProviders(<UncertaintyPage />);
    await scene();
    choose("electron");
    await waitFor(() => expect(sliderText(W.play.slit)).toMatch(/^30/));
    click(W.play.best);
    await says(fill(STATUS.best, { slit: "9.75 µm", half: "3.53 µm" }));
    choose("c70");
    await waitFor(() => expect(sliderText(W.play.distance)).toMatch(/^1\.33/));
    act(() => fireEvent.click(screen.getAllByRole("button", { name: E.checks.set_up })[3]));
    await says(fill(STATUS.fan, { slit: "0.07 µm", half: "24.4 µm" }));
    expect(screen.getByText(W.play.sideways)).toBeInTheDocument();
  });

  it("gives the fan more room behind a screen further away", async () => {
    renderWithProviders(<UncertaintyPage />);
    await scene();
    act(() => fireEvent.click(screen.getAllByRole("button", { name: E.checks.set_up })[4]));
    const near = beamAtScreen();
    setSlider(W.play.distance, "3");
    await waitFor(() => expect(beamAtScreen()).toBeGreaterThan(1.4 * near));
  });

  it("sets up its check cases", async () => {
    renderWithProviders(<UncertaintyPage />);
    await scene();
    const buttons = () => screen.getAllByRole("button", { name: E.checks.set_up });
    expect(buttons()).toHaveLength(6);
    act(() => fireEvent.click(buttons()[1]));
    await says(fill(STATUS.fan, { slit: "0.60 µm", half: "45.1 µm" }));
    act(() => fireEvent.click(buttons()[5]));
    await says(NARROWEST);
  });

  it("closes the slit as it runs", async () => {
    renderWithProviders(<UncertaintyPage />);
    await scene();
    const jaw = () => Number(screen.getByTestId("jaw").getAttribute("height"));
    const before = jaw();
    click("Run");
    await waitFor(() => expect(jaw()).toBeGreaterThan(before + 2), { timeout: 60_000 });
  }, 180_000);

  it("previews the fan without a button", async () => {
    renderWithProviders(<UncertaintyPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
