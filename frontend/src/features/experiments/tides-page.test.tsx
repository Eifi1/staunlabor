/**
 * Ebb and flow's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the earth, the water at the place, the
 * month's ranges and the trick's drawing, every equation explained; the page's
 * sky, 46 cm and the next high water in 3 h 10 min; spring tide 78 cm, high
 * water now, neap tide 29 cm; the moon alone, 54 cm and high water every
 * 12 h 25 min; both at their nearest, 93 cm; the check cases' "Set it up"; and
 * the preview.
 *
 * The twin starts paused here (the test asks for reduced motion), so the clock
 * stands at the place's noon and the tests read what a press leaves.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TidesPage, TidesPreview } from "./tides-page";

const P = E.tides;
const S = P.play.status;
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: the tide as it stands and when the water is high next. */
const status = () =>
  screen.getAllByRole("status").find((element) => / cm /.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: P.view_scene });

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

describe("ebb and flow", () => {
  it("draws the earth, the water at the place, the month and the trick, every equation explained", async () => {
    renderWithProviders(<TidesPage />);
    await scene();
    expect(screen.getByRole("img", { name: P.view_height })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_month })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(`${fill(S.between, { phase: "60", range: "46" })} ${fill(S.next, { when: "3 h 10 min" })}`);
    expect(screen.getByText(P.model.tide_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.model.range_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
  });

  it("lines the moon up with the sun for 78 cm, high water now, and across it for 29 cm", async () => {
    renderWithProviders(<TidesPage />);
    await scene();
    press(P.play.spring);
    await waitFor(() => expect(status()).toBe(`${fill(S.spring, { range: "78" })} ${S.now}`));
    press(P.play.neap);
    await waitFor(() =>
      expect(status()).toBe(`${fill(S.neap, { range: "29" })} ${fill(S.next, { when: "6 h 25 min" })}`),
    );
  });

  it("with the moon alone the water rises 54 cm, high water every 12 h 25 min", async () => {
    renderWithProviders(<TidesPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.play.moon })));
    await waitFor(() =>
      expect(status()).toBe(`${fill(S.moon, { range: "54" })} ${fill(S.next, { when: "4 h 08 min" })}`),
    );
    // In the tile under the figures and over the curve, between its first two high waters.
    expect(screen.getAllByText("12 h 25 min")).toHaveLength(2);
  });

  it("with the moon and the sun at their nearest a spring tide is 93 cm", async () => {
    renderWithProviders(<TidesPage />);
    await scene();
    press(P.play.spring);
    setSlider(P.play.moon_km, "356.35293");
    setSlider(P.play.sun_km, "147.1");
    await waitFor(() => expect(status()).toBe(`${fill(S.spring, { range: "93" })} ${S.now}`));
  });

  it("sets up the nearest spring tide and the moon alone", async () => {
    renderWithProviders(<TidesPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toBe(`${fill(S.spring, { range: "93" })} ${S.now}`));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() =>
      expect(status()).toBe(`${fill(S.moon, { range: "54" })} ${fill(S.next, { when: "4 h 08 min" })}`),
    );
  });

  it("previews the turning earth, no controls", async () => {
    renderWithProviders(<TidesPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
