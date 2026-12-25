/**
 * The page of the magnet that turns against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; one reversal, one more at the right moment and one
 * at the wrong; the reversals in time and beside it, with circling alone; Berlin's band; a check case's "Set it up"; and
 * the preview.
 *
 * Read for a reader who asked for reduced motion, the frames faked where the swing's own time counts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EinsteindehaasPage, EinsteindehaasPreview } from "./einsteindehaas-page";

const X = E.einsteindehaas;
const S = X.play.status;
/** The words with their values, a length's unit held to it as the page writes it. */
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce(
    (text, [key, value]) => text.replaceAll(`{{${key}}}`, value.replace(" ", "\u00a0")),
    line,
  );
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const pass = (ms: number) =>
  act(async () => {
    vi.advanceTimersByTime(ms);
  });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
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
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the magnet that turns", () => {
  it("starts with the rod at rest, its north pole up, every equation explained", async () => {
    renderWithProviders(<EinsteindehaasPage />);
    expect(await scene()).toBeInTheDocument();
    for (const label of [X.view_trace, X.view_beat, X.view_trick]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(S.rest);
    expect(screen.getByText(X.scene.rest)).toBeInTheDocument();
  });

  it("turns a little at one reversal, and swings wider after a second half a swing later", async () => {
    renderWithProviders(<EinsteindehaasPage />);
    await scene();
    press(X.play.reverse);
    expect(status()).toContain(fill(S.first, { once: "9.8 mm" }));
    expect(status()).toContain(S.north_down);
    await pass(2000);
    press(X.play.reverse);
    expect(status()).toContain(fill(S.more, { n: "2", band: "3.6 cm" }));
    expect(status()).toContain(S.north_up);
  });

  it("is braked by a second reversal a whole swing later", async () => {
    renderWithProviders(<EinsteindehaasPage />);
    await scene();
    press(X.play.reverse);
    await pass(4000);
    press(X.play.reverse);
    expect(status()).toContain(S.less.split("{{band}}")[0].replace("{{n}}", "2"));
  });

  it("reversed in time tells how wide the band becomes, with circling alone and beside the beat", async () => {
    renderWithProviders(<EinsteindehaasPage />);
    await scene();
    pick(X.play.in_time);
    expect(status()).toContain(S.in_time);
    expect(status()).toContain("10.9\u00a0cm");
    pick(X.play.bearers.orbit);
    expect(status()).toContain("20.8\u00a0cm");
    pick(X.play.bearers.iron);
    setSlider(X.play.beat, "90");
    expect(status()).toContain(S.beside);
    expect(status()).toContain("5.6\u00a0cm");
    await pass(100);
    pick(X.play.by_hand);
    expect(status()).toContain(S.fades);
  });

  it("shows a band where the rod swings too fast for the eye, as in Berlin", async () => {
    renderWithProviders(<EinsteindehaasPage />);
    await scene();
    press(X.play.berlin);
    expect(sliderText(X.play.diameter)).toMatch(/^1\.7/);
    expect(status()).toContain(fill(S.fast, { rate: "99", settled: "1.0 cm" }));
  });

  it("sets up a check case, reversed ten times and stopped there", async () => {
    renderWithProviders(<EinsteindehaasPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toContain(fill(S.grows, { n: "10", band: "9.4 cm", settled: "10.9 cm" })));
  });

  it("previews the rod in full swing, no controls", async () => {
    renderWithProviders(<EinsteindehaasPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByText(X.scene.rest)).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
