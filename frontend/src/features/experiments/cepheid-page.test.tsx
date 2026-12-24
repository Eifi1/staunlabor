/**
 * The page of the star that tells how far it is, against a mocked engine whose
 * answer is the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained; the span that ends on no crest, on the next one and on
 * the one after; Hubble's star in Andromeda with and without dust and taken
 * for the second kind; the two stars of the Milky Way; the check cases' "Set
 * it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so that no frame runs.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CepheidPage, CepheidPreview } from "./cepheid-page";
import { useTried } from "./tried";

const C = E.cepheid;
const P = C.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: C.view_scene }, { timeout: 60_000 });
const mly = (n: string) => `${n} ${P.mly}`;
const NEXT = `${fill(P.status.first, { days: "31.4", suns: "10,800", way: mly("2.79") })} ${P.status.no_dust}`;

beforeEach(() => {
  useTried.getState().forget();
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

describe("the star that tells how far it is", () => {
  it("draws the star, the scale, the law and Leavitt's stars, every equation explained", async () => {
    renderWithProviders(<CepheidPage />);
    await scene();
    for (const name of [C.view_way, C.view_law, C.view_leavitt]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(P.status.off, { days: "20.0" }));
    expect(sliderText(P.read)).toMatch(/^20\.0\b/);
  });

  it("tells the distance once the span reaches the next crest, and not at two rounds", async () => {
    renderWithProviders(<CepheidPage />);
    await scene();
    setSlider(P.read, "62.8");
    await waitFor(() => expect(status()).toContain(fill(P.status.two, { days: "62.8" })));
    press(P.fit);
    await waitFor(() => expect(status()).toContain(NEXT));
    expect(screen.getByRole("button", { name: P.fit })).toBeDisabled();
  });

  it("brings the star nearer with dust on the way, and halves the distance for the second kind", async () => {
    renderWithProviders(<CepheidPage />);
    await scene();
    press(P.fit);
    setSlider(P.dust, "0.25");
    await waitFor(() =>
      expect(status()).toContain(fill(P.status.first, { days: "31.4", suns: "10,800", way: mly("2.48") })),
    );
    setSlider(P.dust, "0");
    pick(P.kinds.second);
    await waitFor(() => expect(status().join(" ")).toContain(mly("1.4")));
  });

  it("chooses δ Cephei with its span unfitted, 867 light-years once it fits", async () => {
    renderWithProviders(<CepheidPage />);
    await scene();
    // A choice that can be empty is made of buttons, not of radios.
    press(P.stars.delta);
    await waitFor(() => expect(status()).toContain(fill(P.status.off, { days: "3.40" })));
    press(P.fit);
    await waitFor(() =>
      expect(status()).toContain(fill(P.status.first, { days: "5.37", suns: "1,950", way: `867 ${P.ly}` })),
    );
    expect(screen.getByText(fill(P.parallax_note, { error: "37" }))).toBeInTheDocument();
  });

  it("is no star of the sky any more once its brightness is set by hand", async () => {
    renderWithProviders(<CepheidPage />);
    await scene();
    expect(screen.getByText(P.other)).toBeInTheDocument();
    setSlider(P.seen, "15");
    await waitFor(() => expect(screen.queryByText(P.other)).not.toBeInTheDocument());
    expect(screen.getByText(P.stars.own)).toBeInTheDocument();
  });

  it("sets up Hubble's distance of 1929 and the second kind", async () => {
    renderWithProviders(<CepheidPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status().join(" ")).toContain(`898,000 ${P.ly}`));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status().join(" ")).toContain(mly("1.4")));
  });

  it("previews the pulsating star, no controls", async () => {
    renderWithProviders(<CepheidPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
