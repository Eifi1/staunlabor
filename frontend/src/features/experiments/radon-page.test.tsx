/**
 * The cellar's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the house, the course and the trick drawn, every
 * equation explained; the radon climbing to 437 Bq/m³; an hour's airing and back
 * over the reference value half a day on; the sealed cellar after a month, all
 * stations alike; nothing coming in, nothing going out; the check cases' "Set it
 * up"; the official page's address; the preview.
 *
 * The days themselves are not waited for: the buttons and the check cases carry
 * the time on, and a reader who asked for reduced motion gets the airing at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RadonPage, RadonPreview } from "./radon-page";

const T = E.radon;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: the level now and where it is going. */
const status = () => screen.getAllByRole("status").find((element) => /Bq\/m³/.test(element.textContent ?? ""));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(status()).toHaveTextContent(fill(line, values)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });
const bar = (station: string) => Number(screen.getByTestId(`bar-${station}`).getAttribute("width"));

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

describe("the gas in the cellar", () => {
  it("draws the house, the course and the trick, every equation explained, outdoor air in the cellar", async () => {
    renderWithProviders(<RadonPage />);
    await scene();
    expect(screen.getByRole("img", { name: T.view_course })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(S.rising, { days: "0.0", radon: "10.0", final: "437" });
    expect(bar("Po-218")).toBeLessThan(1);
    for (const line of [T.model.reference, T.computed.houses, T.sweet.airing, T.sweet.hour]) {
      expect(screen.getByText(line)).toBeInTheDocument();
    }
    expect(screen.getByRole("link", { name: "bag.admin.ch/radon" })).toHaveAttribute(
      "href",
      "https://www.bag.admin.ch/en/radon-4",
    );
  });

  it("fills in a month, and an hour's airing is made up for soon after", async () => {
    renderWithProviders(<RadonPage />);
    await scene();
    press(T.play.month);
    await says(S.settled, { days: "30.0", radon: "437" });
    press(T.play.open);
    await says(S.rising, { days: "30.0", radon: "14.6", final: "437" });
    expect(screen.getByTestId("window-shut")).toBeInTheDocument();
    press(T.play.month);
    await says(S.settled, { days: "60.0", radon: "437" });
  });

  it("falls when more air is exchanged, and climbs for weeks when none is", async () => {
    renderWithProviders(<RadonPage />);
    await scene();
    press(T.play.month);
    // The right end of the logarithmic track: five air changes an hour.
    setSlider(T.play.air, "1");
    await says(S.falling, { days: "30.0", radon: "437", final: "19.2" });
    press(T.play.month);
    await says(S.settled, { days: "60.0", radon: "19.2" });
    expect(bar("Bi-214")).toBeLessThan(0.5 * bar("Rn-222"));
    setSlider(T.play.air, "0");
    press(T.play.month);
    await says(S.settled, { days: "90.0", radon: "6,063" });
    expect(bar("Bi-214")).toBeCloseTo(bar("Rn-222"), 1);
  });

  it("only decays where nothing comes in and nothing goes out", async () => {
    renderWithProviders(<RadonPage />);
    await scene();
    press(T.play.month);
    setSlider(T.play.air, "0");
    setSlider(T.play.inflow, "0");
    await says(S.only_decay, { days: "30.0", radon: "437" });
    press(T.play.month);
    await says(S.only_decay, { days: "60.0", radon: "1.9" });
  });

  it("sets up the check cases, the time run through", async () => {
    renderWithProviders(<RadonPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await says(S.settled, { days: "0.5", radon: "381" });
    act(() => fireEvent.click(buttons[5]));
    await says(S.rising, { days: "0.1", radon: "146", final: "6,089" });
    act(() => fireEvent.click(buttons[3]));
    await says(S.only_decay, { days: "3.8", radon: "5.0" });
  });

  it("previews the house, no controls", async () => {
    renderWithProviders(<RadonPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
