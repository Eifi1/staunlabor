/**
 * The page of the string on the globe against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the string on the map's line at first, 1106 km too long; pulled tight, 9595 km; other towns,
 * the same one twice; a way on which the bend saves nothing; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the finger is at its new place at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ShortestflightPage, ShortestflightPreview } from "./shortestflight-page";

const X = E.shortestflight;
const S = X.play.status;
const plain = (text: string | null) => (text ?? "").replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
const status = () =>
  plain(
    screen
      .getAllByRole("status")
      .map((element) => element.textContent)
      .join(" "),
  );
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (label: string, value: string) =>
  act(() => fireEvent.change(screen.getByRole("combobox", { name: label }), { target: { value } }));
const picture = () => screen.findByRole("img", { name: X.view_flight });
const T = X.towns;
const TOKYO = { start: T.zurich, goal: T.tokyo };

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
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

describe("to Tokyo by way of Greenland?", () => {
  it("draws the string and the chart, every equation explained, the string on the map's line at first", async () => {
    renderWithProviders(<ShortestflightPage />);
    await picture();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Three in the mathematical background, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.slack, { ...TOKYO, km: "10,700", more: "1,106" }));
    expect(status()).toContain(fill(S.line, { extra: "1,393" }));
    expect(screen.getByRole("button", { name: X.play.to_line })).toBeDisabled();
  });

  it("pulls the string tight, 9595 km, and lays it back on the map's line", async () => {
    renderWithProviders(<ShortestflightPage />);
    await picture();
    press(X.play.tighten);
    await waitFor(() => expect(status()).toContain(fill(S.tight, { ...TOKYO, km: "9,595" })));
    expect(sliderText(X.play.finger)).toMatch(/^65\.7/);
    expect(screen.getByRole("button", { name: X.play.tighten })).toBeDisabled();
    press(X.play.to_line);
    await waitFor(() => expect(sliderText(X.play.finger)).toMatch(/^41\.9/));
  });

  it("lengthens the string again beyond the tight place", async () => {
    renderWithProviders(<ShortestflightPage />);
    await picture();
    setSlider(X.play.finger, "80");
    await waitFor(() => expect(status()).toContain(fill(S.slack, { ...TOKYO, km: "10,013", more: "418" })));
  });

  it("flies between other towns, and changes the two when one is chosen twice", async () => {
    renderWithProviders(<ShortestflightPage />);
    await picture();
    choose(X.play.goal, "zurich");
    await waitFor(() => expect(status()).toContain(`${T.tokyo}–${T.zurich}`));
    expect(screen.getByRole("combobox", { name: X.play.start })).toHaveValue("tokyo");
    // Almost due south the two lines are one, and the string is tight at once.
    choose(X.play.goal, "sydney");
    await waitFor(() => expect(status()).toContain(S.line_same));
    expect(status()).toContain(fill(S.tight, { start: T.tokyo, goal: T.sydney, km: "7,832" }));
  });

  it("sets up the check cases, also between places that are none of its towns", async () => {
    renderWithProviders(<ShortestflightPage />);
    await picture();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toContain(fill(S.slack, { start: "A", goal: "B", km: "4,906", more: "302" })));
    expect(screen.getByRole("combobox", { name: X.play.start })).toHaveValue("a");
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toContain(`${T.valparaiso}–${T.shanghai}`));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toContain(fill(S.slack, { ...TOKYO, km: "9,663", more: "68" })));
  });

  it("previews the string, no controls", async () => {
    renderWithProviders(<ShortestflightPreview paused />);
    await picture();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
