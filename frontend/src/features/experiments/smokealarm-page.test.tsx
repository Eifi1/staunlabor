/**
 * The page of the two smoke alarms, its start the real engine's (`src/test/experiments.ts`): both chambers, the chart and
 * the droplet divided, every equation explained; each alarm as the only one, both, and both at once; the two fires'
 * buttons and starting again; the check cases' "Set it up"; the preview.
 *
 * Motion is turned down; the page waits for its Run button all the same, so the sliders set the smoke.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SmokealarmPage, SmokealarmPreview } from "./smokealarm-page";

const X = E.smokealarm;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders among the page's status regions. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(status()).toContain(fill(line, values)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** The smoke's track is logarithmic, so its mass is typed into the number beside it. */
const smokeOf = (mass: string) => {
  const field = screen.getByRole("textbox", { name: `${X.play.mass} (mg/m³)` });
  act(() => {
    fireEvent.change(field, { target: { value: mass } });
    fireEvent.blur(field);
  });
};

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

describe("two alarms in the same smoke", () => {
  it("draws both chambers, the chart and the divided droplet, every equation explained, and is silent at first", async () => {
    renderWithProviders(<SmokealarmPage />);
    await scene();
    for (const name of [X.view_chart, X.share.view]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.none, { left: "99.5", share: "0.211" });
  });

  it("wakes the ion alarm first in the smoke of flames, then both", async () => {
    renderWithProviders(<SmokealarmPage />);
    await scene();
    press(X.play.preset.flames);
    smokeOf("10");
    await says(S.ion_only, { left: "62.8", light: "47.4" });
    smokeOf("100");
    await says(S.both_ion, { ion: "5.48", light: "47.4" });
  });

  it("wakes the light alarm first in the smoke of embers, and starts again", async () => {
    renderWithProviders(<SmokealarmPage />);
    await scene();
    press(X.play.preset.embers);
    smokeOf("10");
    await says(S.light_only, { ion: "137", left: "98.1" });
    smokeOf("500");
    await says(S.both_light, { light: "0.598", ion: "137" });
    press("Start again");
    await waitFor(() => expect(sliderText(X.play.mass)).toMatch(/^0\.1/));
  });

  it("moves the draw when the ion alarm is made more sensitive", async () => {
    renderWithProviders(<SmokealarmPage />);
    await scene();
    expect(screen.getByText("0.30")).toBeInTheDocument();
    setSlider(X.play.drop, "5");
    await waitFor(() => expect(screen.getByText("0.41")).toBeInTheDocument());
  });

  it("sets up Hosemann's case and the smoke the light alarm just sounds in", async () => {
    renderWithProviders(<SmokealarmPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(S.ion_only, { left: "61.8", light: "47.4" });
    act(() => fireEvent.click(buttons[5]));
    await says(S.light_only, { ion: "12.3", left: "77.1" });
  });

  it("previews the smoke in both chambers, no controls", async () => {
    renderWithProviders(<SmokealarmPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
