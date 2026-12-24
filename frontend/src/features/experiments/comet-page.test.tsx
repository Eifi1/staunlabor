/**
 * The comet's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the three views, every equation explained; the gas tail behind on the way in, aside at the nearest
 * point and ahead on the way out; smaller grains and slower wind; the other comet; the check cases'
 * "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CometPage, CometPreview } from "./comet-page";
import { useTried } from "./tried";

const C = E.comet;
const S = C.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (text: string) => waitFor(() => expect(status()).toContain(text));
const tails = () => screen.findByRole("img", { name: C.view_tails });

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

describe("the tail that flies ahead", () => {
  it("draws the tails, the chart and the grain, every equation explained, the gas tail ahead on day 30", async () => {
    renderWithProviders(<CometPage />);
    expect(await tails()).toBeInTheDocument();
    for (const name of [C.view_chart, C.view_grain]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(fill(S.ahead, { angle: "61", ion: "5.6", dust: "80" }));
    expect(screen.getByText(fill(C.scene.after, { days: "30" }))).toBeInTheDocument();
  });

  it("has the gas tail behind on the way in and aside at the point nearest the sun", async () => {
    renderWithProviders(<CometPage />);
    await tails();
    setSlider(C.play.day, "-60");
    await says(fill(S.behind, { angle: "141", ion: "3.2", dust: "15" }));
    expect(screen.getByText(fill(C.scene.before, { days: "60" }))).toBeInTheDocument();
    setSlider(C.play.day, "0");
    await says(fill(S.aside, { angle: "98", ion: "7.8", dust: "63" }));
    expect(screen.getByText(C.scene.nearest)).toBeInTheDocument();
  });

  it("hangs the gas tail back further in a slow wind, and follows the other comet", async () => {
    renderWithProviders(<CometPage />);
    await tails();
    setSlider(C.play.day, "0");
    setSlider(C.play.wind, "80");
    await says(fill(S.behind, { angle: "124", ion: "34.3", dust: "63" }));
    setSlider(C.play.wind, "400");
    act(() => fireEvent.click(screen.getByRole("button", { name: C.play.erasmus })));
    await says(fill(S.aside, { angle: "99", ion: "9.5", dust: "76" }));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<CometPage />);
    await tails();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(C.play.wind)).toMatch(/^91\.9/));
    await says(fill(S.behind, { angle: "113", ion: "39.8", dust: "92" }));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(C.play.grain)).toMatch(/^1\.0/));
    expect(screen.getByText(fill(C.scene.after, { days: "60" }))).toBeInTheDocument();
  });

  it("previews the comet, no controls", async () => {
    renderWithProviders(<CometPreview paused />);
    expect(await tails()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
