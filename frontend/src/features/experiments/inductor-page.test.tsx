/**
 * Current from the Earth's field: the page against a mocked engine whose
 * answer is the real engine's (`src/test/experiments.ts`): the coil on its
 * upright axle with every equation explained, the three axles and the answer
 * held back until each is tried, the axle along the field that stills the
 * needle, the crank turned faster from the keyboard, the needle's own period
 * moving the best speed, a check case's "Set it up", and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { InductorPage, InductorPreview } from "./inductor-page";
import { useTried } from "./tried";

const W = E.inductor;

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const verdict = W.play.verdict
  .replace("{{eastWest}}", "48.4")
  .replace("{{total}}", "48.4")
  .replace("{{northSouth}}", "43.4")
  .replace("{{upright}}", "21.5");

describe("current from the Earth's field", () => {
  it("draws the coil on its upright axle, cutting the field's level 21.5 µT, every equation explained", async () => {
    renderWithProviders(<InductorPage />);
    expect(await screen.findByRole("img", { name: W.view })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: W.play.axle_vertical })).toBeChecked();
    expect(screen.getByText(W.play.status_vertical.replace("{{b}}", "21.5"))).toBeInTheDocument();
    expect(sliderText(W.play.speed)).toMatch(/^1\.00\b/);
    // The field across the axle, the highest voltage at a turn a second, the needle's swing (in the
    // play and, a turn a second being the needle's own rate, as the widest swing too).
    for (const value of ["21.5", "31.8"]) expect(screen.getByText(value)).toBeInTheDocument();
    expect(screen.getAllByText("38")).toHaveLength(2);
    expect(screen.getByRole("slider", { name: W.play.crank })).toBeInTheDocument();
    // Six in what happens, one in how it is computed, one in the trick, one for each of the five checks.
    expect(legends()).toHaveLength(13);
  });

  it("holds the answer back until the north–south and the east–west axles have been tried too", async () => {
    renderWithProviders(<InductorPage />);
    await screen.findByRole("img", { name: W.view });
    expect(screen.queryByText(verdict)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: W.play.axle_north_south }));
    expect(await screen.findByText(W.play.status_north_south.replace("{{b}}", "43.4"))).toBeInTheDocument();
    expect(screen.getByText("64.3")).toBeInTheDocument();
    expect(screen.queryByText(verdict)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: W.play.axle_east_west }));
    expect(await screen.findByText(W.play.status_east_west.replace("{{b}}", "48.4"))).toBeInTheDocument();
    expect(screen.getByText("71.7")).toBeInTheDocument();
    expect(screen.getAllByText("85")).toHaveLength(2);
    expect(await screen.findByText(verdict)).toBeInTheDocument();
  });

  it("stills the needle with the axle along the field, 3.7° east of north and dipping 63.6°", async () => {
    renderWithProviders(<InductorPage />);
    await screen.findByRole("img", { name: W.view });
    fireEvent.click(screen.getByRole("radio", { name: W.play.axle_field }));
    expect(await screen.findByText(W.play.status_field)).toBeInTheDocument();
    expect(sliderText(W.play.azimuth)).toMatch(/^3\.7\b/);
    expect(sliderText(W.play.dip)).toMatch(/^63\.6\b/);
    expect(screen.getAllByText("0.0").length).toBeGreaterThan(0);
  });

  it("tilts the axle by hand to an axle of its own and says how much of the field crosses it", async () => {
    renderWithProviders(<InductorPage />);
    await screen.findByRole("img", { name: W.view });
    setSlider(W.play.dip, "0");
    await waitFor(() => expect(sliderText(W.play.dip)).toMatch(/^0\.0\b/));
    // Level and pointing north: the north–south axle.
    expect(screen.getByRole("radio", { name: W.play.axle_north_south })).toBeChecked();
    setSlider(W.play.azimuth, "45");
    const own = W.play.status_own.replace("{{total}}", "48.4");
    expect(await screen.findByText((text) => text.startsWith(own.split("{{b}}")[0]))).toBeInTheDocument();
  });

  it("turns the crank faster from the keyboard, a quarter turn a second a press", async () => {
    renderWithProviders(<InductorPage />);
    await screen.findByRole("img", { name: W.view });
    const crank = screen.getByRole("slider", { name: W.play.crank });
    fireEvent.keyDown(crank, { key: "ArrowRight" });
    await waitFor(() => expect(sliderText(W.play.speed)).toMatch(/^1\.25\b/));
    fireEvent.keyDown(crank, { key: "ArrowLeft", shiftKey: true });
    await waitFor(() => expect(sliderText(W.play.speed)).toMatch(/^0\.25\b/));
    expect(crank).toHaveAttribute("aria-valuetext", W.play.crank_at.replace("{{speed}}", "0.25"));
  });

  it("moves the best speed with the needle's own period: twice a second for half a second", async () => {
    renderWithProviders(<InductorPage />);
    await screen.findByRole("img", { name: W.view });
    expect(screen.getByText("1.00")).toBeInTheDocument();
    setSlider(W.change.period, "0.5");
    await waitFor(() => expect(sliderText(W.change.period)).toMatch(/^0\.5\b/));
    expect(screen.getByText("2.00")).toBeInTheDocument();
  });

  it("sets the dip's case up: the axle along the field, a turn a second", async () => {
    renderWithProviders(<InductorPage />);
    await screen.findByRole("img", { name: W.view });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(W.play.dip)).toMatch(/^63\.6\b/));
    expect(screen.getByRole("radio", { name: W.play.axle_field })).toBeChecked();
    expect(screen.getByText(W.play.status_field)).toBeInTheDocument();
  });

  it("draws the preview, the coil turning east–west, with no controls", async () => {
    renderWithProviders(<InductorPreview paused />);
    expect(await screen.findByRole("img", { name: W.view })).toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
