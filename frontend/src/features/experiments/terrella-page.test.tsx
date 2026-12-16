/**
 * The terrella's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the globe from the side, the poles from
 * above and below, the latitudes and the trick's chart, every equation
 * explained; the stream flying in until electrons strike, never below Störmer's
 * latitude; a stronger magnet pushing the limit towards the poles; a check
 * case's "Set it up" tilting the magnet; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TerrellaPage, TerrellaPreview } from "./terrella-page";
import { useTried } from "./tried";

const T = E.terrella;
const side = () => screen.findByRole("img", { name: /^The globe from the side/ });
/** The play's line under the controls. */
const status = () => screen.getAllByRole("status").find((s) => s.textContent?.includes("electrons"))?.textContent ?? "";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the terrella", () => {
  it("draws the globe from the side, the poles, the latitudes and the trick, every equation explained", async () => {
    renderWithProviders(<TerrellaPage />);
    expect(await side()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.play.pole_view })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /strikes by their magnetic latitude/ })).toBeInTheDocument();
    // Four in the background, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(11);
    expect(sliderText(T.play.field)).toMatch(/^34\.0\b/);
    expect(sliderText(T.play.energy)).toMatch(/^1\.00\b/);
    expect(sliderText(T.play.tilt)).toMatch(/^0\b/);
    // Störmer's length and limit at the start: 20.0 cm, 42.3°.
    expect(screen.getByText("20.0")).toBeInTheDocument();
    expect(screen.getByText("42.3")).toBeInTheDocument();
    expect(screen.getByText(T.model.rings)).toBeInTheDocument();
    expect(screen.getByText(T.sweet.numbers)).toBeInTheDocument();
  });

  it("sends the stream until electrons strike, none nearer the equator than Störmer's latitude", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<TerrellaPage />);
    await side();
    await act(async () => {
      vi.advanceTimersByTime(6000);
    });
    const line = status();
    expect(line).toMatch(
      /of \d[\d ,]* electrons have struck the globe, none nearer the equator than \d+\.\d° latitude/,
    );
    const lowest = Number(/than (\d+\.\d)°/.exec(line)![1]);
    expect(lowest).toBeGreaterThanOrEqual(42.3);
    expect(await side()).toHaveAccessibleName(expect.not.stringMatching(/; 0 strikes$/));
  });

  it("a stronger magnet pushes Störmer's limit towards the poles", async () => {
    renderWithProviders(<TerrellaPage />);
    await side();
    setSlider(T.play.field, "60");
    await waitFor(() => expect(sliderText(T.play.field)).toMatch(/^60\.0\b/));
    // 60 mT at 1 keV: Störmer's length 26.5 cm, the limit at 50.8°.
    expect(screen.getByText("26.5")).toBeInTheDocument();
    expect(screen.getByText("50.8")).toBeInTheDocument();
  });

  it("sets up the dipole's case: the magnet tilted 30° towards the electrons", async () => {
    renderWithProviders(<TerrellaPage />);
    await side();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(T.play.tilt)).toMatch(/^30\b/));
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(T.play.tilt)).toMatch(/^0\b/));
  });

  it("previews the globe and the stream, no controls", async () => {
    renderWithProviders(<TerrellaPreview paused />);
    expect(await side()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
