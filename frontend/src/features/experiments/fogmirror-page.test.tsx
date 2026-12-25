/**
 * The page of the fogged glass, its start the real engine's (`src/test/experiments.ts`): the glasses with their fog, the
 * chart of the air's water and both charts, every equation explained; the run by its slider from the fog over the drying
 * to the clear glass; the mirror; airing in winter and with summer's air; the check cases' "Set it up"; the preview.
 *
 * The run itself is not waited for: the slider sets the clock.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FogmirrorPage, FogmirrorPreview } from "./fogmirror-page";

const T = E.fogmirror;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: what the glass does now. */
const status = () => screen.getAllByRole("status").find((element) => /°C/.test(element.textContent ?? ""));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(status()).toHaveTextContent(fill(line, values)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });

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

describe("the glass that fogs", () => {
  it("draws the glasses fogging, the charts, and explains every equation", async () => {
    renderWithProviders(<FogmirrorPage />);
    await scene();
    for (const name of [T.view_course, T.view_life]) expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    await says(S.fogging, { t: "6.4", dew: "10.2", film: "0.90" });
    expect(screen.getByTestId("glass")).toHaveAttribute("data-film", "0.898");
    expect(screen.getByTestId("excess")).toBeInTheDocument();
    for (const line of [T.model.warms_numbers, T.computed.plate_numbers, T.sweet.trick, T.sweet.airing])
      expect(screen.getByText(line)).toBeInTheDocument();
  });

  it("dries once the glass has reached the dew point, and is clear after 4.2 minutes", async () => {
    renderWithProviders(<FogmirrorPage />);
    await scene();
    setSlider(T.play.minutes, "3");
    await waitFor(() => expect(status()).toHaveTextContent(/is drying/));
    expect(screen.queryByTestId("excess")).not.toBeInTheDocument();
    setSlider(T.play.minutes, "5");
    await waitFor(() => expect(status()).toHaveTextContent(/gone after 4\.2 minutes/));
    expect(screen.getByTestId("glass")).toHaveAttribute("data-film", "0.000");
  });

  it("keeps the glasses clear in a room that was aired in winter", async () => {
    renderWithProviders(<FogmirrorPage />);
    await scene();
    expect(screen.getByTestId("airing")).toHaveTextContent(fill(T.play.airing.dries, { room: "21", aired: "19.7" }));
    press(T.play.preset.air);
    await says(S.clear, { t: "0.0", dew: "−3.1" });
    expect(sliderText(T.play.humidity)).toMatch(/^19\.6/);
    expect(screen.getByTestId("airing")).toHaveTextContent(fill(T.play.airing.same, { room: "21", aired: "19.7" }));
    expect(screen.getByRole("button", { name: T.play.preset.air })).toBeDisabled();
  });

  it("says when airing brings more water than the room's air can hold", async () => {
    renderWithProviders(<FogmirrorPage />);
    await scene();
    setSlider(T.play.room, "15");
    setSlider(T.play.outside, "28");
    setSlider(T.play.outside_pct, "60");
    await waitFor(() =>
      expect(screen.getByTestId("airing")).toHaveTextContent(fill(T.play.airing.drips, { room: "15" })),
    );
    expect(screen.getByText(T.play.over)).toBeInTheDocument();
  });

  it("fogs the mirror at 20 °C after a shower and leaves the one at 23 °C clear", async () => {
    renderWithProviders(<FogmirrorPage />);
    await scene();
    press(T.play.preset.shower);
    await says(S.fogging, { t: "20.0", dew: "22.3", film: "0.00" });
    setSlider(T.play.surface, "23");
    await says(S.clear, { t: "23.0", dew: "22.3" });
    expect(screen.getByText(T.play.never_wet)).toBeInTheDocument();
  });

  it("sets up the dry glass's case and the last water's", async () => {
    renderWithProviders(<FogmirrorPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toHaveTextContent(/^8\.4 °C: the glass stays clear/));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toHaveTextContent(/is drying/));
  });

  it("previews the fogging glasses, no controls", async () => {
    renderWithProviders(<FogmirrorPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
