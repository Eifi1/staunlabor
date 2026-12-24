/**
 * The shaking moon's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the four views, every equation explained; the mean face at the
 * start, the moon turned to one side later, six years by the button; the circle upright, whose face
 * stands still; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LibrationPage, LibrationPreview } from "./libration-page";
import { useTried } from "./tried";

const L = E.libration;
const S = L.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (...lines: string[]) => waitFor(() => expect(status()).toContain(lines.join(" ")));
const scene = () => screen.findByRole("img", { name: L.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  // Nothing moves by itself: what is read here does not wait for a frame.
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

describe("the moon that shakes its head", () => {
  it("draws the moon, its map, the chart and the empty focus, every equation explained, the mean face at the start", async () => {
    renderWithProviders(<LibrationPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [L.view_map, L.view_chart, L.view_focus]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(S.day, { n: "0" }), S.level, fill(S.seen, { percent: "50.6" }));
    expect(screen.getByText(fill(L.focus.gone, { deg: "96.3" }))).toBeInTheDocument();
  });

  it("turns the moon to one side and shows Mare Orientale's middle after three years", async () => {
    renderWithProviders(<LibrationPage />);
    await scene();
    expect(screen.getByText(L.play.orientale_out)).toBeInTheDocument();
    setSlider(L.play.days, "1096");
    await says(
      fill(S.day, { n: "1,096" }),
      fill(S.west, { deg: "5.2" }),
      fill(S.south, { deg: "6.7" }),
      fill(S.seen, { percent: "58.5" }),
    );
    expect(screen.getByText(L.play.orientale_in)).toBeInTheDocument();
  });

  it("has 58.6 % seen after six years and 41.4 % never", async () => {
    renderWithProviders(<LibrationPage />);
    await scene();
    press(L.play.six_years);
    await waitFor(() => expect(sliderText(L.play.days)).toMatch(/^2,?191\.5/));
    expect(screen.getByText(fill(L.scene.seen, { percent: "58.6" }))).toBeInTheDocument();
    expect(screen.getByText("41.4 %")).toBeInTheDocument();
  });

  it("stands still on a circle, upright, with the earth alone pulling", async () => {
    renderWithProviders(<LibrationPage />);
    await scene();
    setSlider(L.play.eccentricity, "0");
    setSlider(L.play.tilt, "0");
    act(() => fireEvent.click(screen.getByRole("radio", { name: L.play.pull_earth })));
    press(L.play.six_years);
    await says(fill(S.day, { n: "2,191" }), S.level, fill(S.seen, { percent: "50.6" }));
  });

  it("sets up the check cases, six years gone", async () => {
    renderWithProviders(<LibrationPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(screen.getByRole("radio", { name: L.play.pull_earth })).toBeChecked());
    expect(sliderText(L.play.tilt)).toMatch(/^0\.000/);
    expect(screen.getByText(fill(L.scene.seen, { percent: "54.1" }))).toBeInTheDocument();
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(screen.getByRole("radio", { name: L.play.pull_both })).toBeChecked());
    expect(screen.getByText(fill(L.scene.seen, { percent: "58.6" }))).toBeInTheDocument();
  });

  it("previews the moon in its third year, no controls", async () => {
    renderWithProviders(<LibrationPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText(fill(L.scene.day, { n: "1,078" }))).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
