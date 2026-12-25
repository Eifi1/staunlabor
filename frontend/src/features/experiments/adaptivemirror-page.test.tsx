/**
 * The page of the mirror that wobbles against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; what is said of the page's mirror, of one with few
 * pushers, of a slow one and of one that no longer helps; a check case's "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AdaptivemirrorPage, AdaptivemirrorPreview } from "./adaptivemirror-page";

const X = E.adaptivemirror;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_telescope });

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

describe("the mirror that wobbles", () => {
  it("draws the telescope, the pushers' chart and the patches, every equation explained", async () => {
    renderWithProviders(<AdaptivemirrorPage />);
    await scene();
    for (const label of [X.view_pushers, X.view_patches]) expect(screen.getByLabelText(label)).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.sharp, { n: "95" }));
    expect(status()).toContain(S.fine);
    expect(sliderText(X.play.across)).toMatch(/^39\b/);
  });

  it("loses the fine with few pushers, and to the wind with a slow mirror", async () => {
    renderWithProviders(<AdaptivemirrorPage />);
    await scene();
    press(X.play.few);
    expect(sliderText(X.play.across)).toMatch(/^10\b/);
    expect(status()).toContain(fill(S.sharp, { n: "64" }));
    expect(status()).toContain(S.fine);
    press(X.play.slow);
    expect(status()).toContain(fill(S.sharp, { n: "42" }));
    expect(status()).toContain(S.lag);
    press(X.play.large);
    expect(status()).toContain(fill(S.sharp, { n: "95" }));
  });

  it("gives no number where the formula does not hold", async () => {
    renderWithProviders(<AdaptivemirrorPage />);
    await scene();
    setSlider(X.play.across, 2);
    expect(status()).toContain(fill(S.blurred, { n: "10" }));
    // For the infrared and for visible light; the query reads the locale's fixed space as a plain one.
    expect(screen.getAllByText(fill(X.play.under, { n: "10" }).replaceAll(/\s/g, " "))).toHaveLength(2);
  });

  it("sets up the slow mirror of the third example", async () => {
    renderWithProviders(<AdaptivemirrorPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(sliderText(X.play.rate_hz)).toMatch(/^200\b/);
    expect(status()).toContain(fill(S.sharp, { n: "74" }));
    expect(status()).toContain(S.lag);
  });

  it("previews the telescope, no controls", async () => {
    renderWithProviders(<AdaptivemirrorPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
