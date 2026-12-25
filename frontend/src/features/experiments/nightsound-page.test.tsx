/**
 * The page of the voices across the lake against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the lake, the chart and the trick, every equation explained; the three airs by their
 * buttons; the edge of the shadow, a climb out of it and the wind that lifts it; the call run on faked frames; the check
 * cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { NightsoundPage, NightsoundPreview } from "./nightsound-page";

const X = E.nightsound;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const lake = () => screen.findByRole("img", { name: X.view_lake });
const NIGHT = fill(S.caught, { ways: "6", gain: "6.3" });
const NOON = fill(S.shadow, { shadow: "271", climb: "29" });

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the voices across the lake", () => {
  it("draws the lake, the chart and the trick, every equation explained, six rays at the ear", async () => {
    renderWithProviders(<NightsoundPage />);
    await lake();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(NIGHT);
  });

  it("loses the voice in colder air higher up, and has two ways in even air", async () => {
    renderWithProviders(<NightsoundPage />);
    await lake();
    press(X.play.colder);
    expect(status()).toContain(NOON);
    press(X.play.even);
    expect(status()).toContain(S.even);
    press(X.play.warmer);
    expect(status()).toContain(NIGHT);
  });

  it("finds the voice again before the shadow's edge and with the wind", async () => {
    renderWithProviders(<NightsoundPage />);
    await lake();
    press(X.play.colder);
    setSlider(X.play.distance, 270);
    expect(status()).toContain(fill(S.before, { shadow: "271" }));
    setSlider(X.play.distance, 800);
    setSlider(X.play.wind, 3);
    expect(status()).toContain(S.caught.split(". ")[1].split("{{gain}}")[0]);
    // A button takes the wind away again.
    press(X.play.colder);
    expect(sliderText(X.play.wind)).toMatch(/^0/);
    expect(status()).toContain(NOON);
  });

  it("says so where the bend does not yet make the voice louder", async () => {
    renderWithProviders(<NightsoundPage />);
    await lake();
    setSlider(X.play.distance, 100);
    expect(status()).toContain(fill(S.bent, { ways: "2" }));
  });

  it("runs the call across the lake as fast as sound", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<NightsoundPage />);
    const drawing = await lake();
    const still = drawing.querySelectorAll("circle").length;
    // Frame by frame: each has to see what the last one set.
    for (let k = 0; k < 10; k++) {
      await act(async () => {
        vi.advanceTimersByTime(100);
      });
    }
    expect(drawing.querySelectorAll("circle").length).toBeGreaterThan(still);
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<NightsoundPage />);
    await lake();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(X.play.distance)).toMatch(/^500/);
    expect(status()).toContain(S.shadow.split(".")[0]);
    act(() => fireEvent.click(buttons[2]));
    expect(status()).toContain(S.even);
    act(() => fireEvent.click(buttons[4]));
    expect(status()).toContain(NOON);
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain(NIGHT);
  });

  it("previews the call, no controls", async () => {
    renderWithProviders(<NightsoundPreview paused />);
    expect(await lake()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
