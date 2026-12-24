/**
 * The rubber band's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the band, the hanging band and the
 * trick's drawing, every equation explained; slack at 20 °C; a quick stretch
 * warming it by 0.711 K, a release once cool cooling it by 0.709 K; the lamp
 * lifting 0.6 kg by 7.4 mm and lowering 0.05 kg; Joule's and the lifted
 * weight's "Set it up"; and the preview.
 *
 * The twin waits for its first action; once it runs, its clock moves at ten
 * times real time, so a status that names the band's warmth is matched by its
 * words, not its figure.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RubberPage, RubberPreview } from "./rubber-page";

const R = E.rubber;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** A status line with its changing warmth as any signed figure. */
const shaped = (line: string, values: Record<string, string> = {}) =>
  new RegExp(
    `^${fill(line, values)
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace("\\{\\{dk\\}\\}", "[+−±][\\d.]+")}$`,
  );
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent ?? "");
/** The line beside the band between the hands, and the one beside the hanging band. */
const stretchStatus = () => statuses().find((text) => /°C| K\b/.test(text) && !/weight/.test(text));
const weightStatus = () => statuses().find((text) => /weight/.test(text));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: R.view_scene });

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

describe("the rubber band that warms up", () => {
  it("draws both bands and the trick, every equation explained, slack at 20 °C", async () => {
    renderWithProviders(<RubberPage />);
    await scene();
    expect(screen.getByRole("img", { name: R.view_hang })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: R.view_trick })).toBeInTheDocument();
    // Seven in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(stretchStatus()).toBe(fill(R.play.status.rest, { t: "20.00" }));
    expect(screen.getByText(R.model.thomson_numbers)).toBeInTheDocument();
    expect(screen.getByText(R.model.weight_numbers)).toBeInTheDocument();
    expect(screen.getByText(R.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText("0.711")).toBeInTheDocument();
    expect(screen.getByText("−0.709")).toBeInTheDocument();
  });

  it("a quick stretch warms the band; held, it can only be let go, and let go it cools", async () => {
    renderWithProviders(<RubberPage />);
    await scene();
    expect(screen.getByRole("button", { name: R.play.release_now })).toBeDisabled();
    press(R.play.stretch_now);
    await waitFor(() => expect(stretchStatus()).toMatch(shaped(R.play.status.held_warm)));
    expect(screen.getByRole("button", { name: R.play.stretch_now })).toBeDisabled();
    press(R.play.release_now);
    await waitFor(() => expect(stretchStatus()).toMatch(/^(Let go quickly: −|Slack and as warm)/));
    expect(screen.getByRole("button", { name: R.play.stretch_now })).toBeEnabled();
  });

  it("a stretch of 5 % cools the band instead", async () => {
    renderWithProviders(<RubberPage />);
    await scene();
    setSlider(R.play.stretch, "1.05");
    press(R.play.stretch_now);
    await waitFor(() => expect(stretchStatus()).toMatch(shaped(R.play.status.held_cool)));
  });

  it("the lamp lifts 0.6 kg by 7.4 mm and lowers 0.05 kg by 0.32 mm", async () => {
    renderWithProviders(<RubberPage />);
    await scene();
    expect(weightStatus()).toBe(fill(R.weight.status.dark, { cm: "15.7", pct: "56" }));
    act(() => fireEvent.click(screen.getByRole("radio", { name: R.weight.lamp_on })));
    await waitFor(() =>
      expect(weightStatus()).toBe(fill(R.weight.status.lifted, { t: "60", mm: "7.4", steel: "0.048" })),
    );
    setSlider(R.weight.weight, "0.05");
    await waitFor(() => expect(weightStatus()).toBe(fill(R.weight.status.lowered, { t: "60", mm: "0.32", pct: "3" })));
  });

  it("sets up Joule's thong, stretched at once, and the lifted weight, the lamp lit", async () => {
    renderWithProviders(<RubberPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(screen.getByText("0.173")).toBeInTheDocument());
    await waitFor(() => expect(stretchStatus()).toMatch(shaped(R.play.status.held_warm)));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() =>
      expect(weightStatus()).toBe(fill(R.weight.status.lifted, { t: "60", mm: "7.4", steel: "0.048" })),
    );
  });

  it("previews the band stretched and let go, no controls", async () => {
    renderWithProviders(<RubberPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
