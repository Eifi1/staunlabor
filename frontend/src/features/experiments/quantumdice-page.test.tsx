/**
 * The page of the dice nobody can know, its start the real engine's (`src/test/experiments.ts`): the source, the seeds
 * and the charts, every equation explained; the machine finding the seed and winning every bet; the photon's bits, which
 * no seed fits; π, whose hundred digits pass and whose two hundred fail; the uneven mirror; the check cases' "Set it
 * up"; the preview.
 *
 * The run itself is not waited for: reduced motion keeps it still and the slider sets the bits.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { QuantumdicePage, QuantumdicePreview } from "./quantumdice-page";

const T = E.quantumdice;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: how the search and the bets go. */
const status = () => screen.getAllByRole("status").find((element) => /seed/.test(element.textContent ?? ""));
const says = (...lines: string[]) => waitFor(() => expect(status()).toHaveTextContent(lines.join(" ")));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });
/** A figure tile's text, found by its label. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";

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

describe("the dice nobody can know", () => {
  it("draws the source, the seeds, the pairs and the times, and explains every equation", async () => {
    renderWithProviders(<QuantumdicePage />);
    await scene();
    for (const name of [T.view_bets, T.view_pairs, T.view_times])
      expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    await says(fill(S.start, { seeds: "65,536" }));
    expect(screen.getByTestId("left")).toHaveTextContent("65,536");
    for (const line of [T.model.answer, T.model.pi, T.computed.left_out, T.sweet.trick, T.sweet.debian])
      expect(screen.getByText(line, { exact: false })).toBeInTheDocument();
    for (const time of ["65.5 µs", "4.3 s", "585 years", "1.1 · 10²² years"])
      expect(screen.getByText(time)).toBeInTheDocument();
  });

  it("finds the secret seed and wins every bet from then on", async () => {
    renderWithProviders(<QuantumdicePage />);
    await scene();
    setSlider(T.play.bits, "8");
    await says(fill(S.many, { n: "8", left: "273" }));
    expect(tile(T.figures.won)).toContain(fill(T.figures.from, { n: "34" }));
    setSlider(T.play.bits, "18");
    await says(fill(S.one, { n: "18", seed: "1,905" }));
    setSlider(T.play.bits, "200");
    await says(fill(S.one, { n: "200", seed: "1,905" }), fill(S.won, { from: "34", won: "167", counted: "167" }));
    expect(tile(T.figures.won)).toContain("100.0");
    expect(screen.getByRole("button", { name: T.play.one })).toBeDisabled();
  });

  it("begins the search anew for another seed, and keeps the seed within its length", async () => {
    renderWithProviders(<QuantumdicePage />);
    await scene();
    setSlider(T.play.bits, "50");
    setSlider(T.play.seed_bits, "8");
    await says(fill(S.start, { seeds: "256" }));
    expect(sliderText(T.play.seed)).toMatch(/^256/);
    press(T.play.one);
    expect(sliderText(T.play.bits)).toMatch(/^1\b/);
  });

  it("finds no seed for the photon and wins about half", async () => {
    renderWithProviders(<QuantumdicePage />);
    await scene();
    choose(T.play.sources.photon);
    expect(screen.queryByRole("slider", { name: T.play.seed })).not.toBeInTheDocument();
    setSlider(T.play.bits, "200");
    await says(fill(S.none, { n: "200" }), fill(S.won, { from: "34", won: "80", counted: "167" }));
    expect(tile(T.figures.won)).toContain("47.9");
    press(T.play.other_photons);
    await says(fill(S.start, { seeds: "65,536" }));
  });

  it("passes the first hundred digits of π as random and fails two hundred", async () => {
    renderWithProviders(<QuantumdicePage />);
    await scene();
    choose(T.play.sources.pi);
    setSlider(T.play.bits, "100");
    await waitFor(() => expect(tile(T.figures.frequency)).toContain("0.110"));
    expect(tile(T.figures.runs)).toContain("0.501");
    expect(tile(T.figures.frequency)).toContain(fill(T.figures.passed, { level: "0.01" }));
    setSlider(T.play.bits, "200");
    await waitFor(() => expect(tile(T.figures.frequency)).toContain(fill(T.figures.failed, { level: "0.01" })));
  });

  it("makes the uneven mirror's bits even by taking them in pairs", async () => {
    renderWithProviders(<QuantumdicePage />);
    await scene();
    expect(tile(T.bent.raw)).toContain("69.5");
    expect(tile(T.bent.raw)).toContain(fill(T.bent.failed, { level: "0.01" }));
    expect(tile(T.bent.clean)).toContain("49.3");
    expect(tile(T.bent.clean)).toContain(fill(T.bent.passed, { level: "0.01" }));
    expect(tile(T.bent.kept)).toContain("410");
    expect(screen.getAllByTestId(/^(kept|dropped)$/)).toHaveLength(16);
    setSlider(T.bent.through, "50");
    await waitFor(() => expect(tile(T.bent.kept)).toContain("505"));
  });

  it("sets up π's case and the photon's", async () => {
    renderWithProviders(<QuantumdicePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(T.play.bits)).toMatch(/^100\b/));
    expect(tile(T.figures.frequency)).toContain("0.110");
    act(() => fireEvent.click(buttons[5]));
    await says(fill(S.none, { n: "200" }));
  });

  it("previews the machine at work, no controls", async () => {
    renderWithProviders(<QuantumdicePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
