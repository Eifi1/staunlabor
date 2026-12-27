/**
 * The heavy wall's page against the engine's defaults (`src/test/experiments.ts`): the scene and both charts, every equation
 * explained; the wall made twice as heavy; the slit that sets the limit; two leaves, better and worse than one; the tone of which
 * nothing is left; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HeavywallPage, HeavywallPreview } from "./heavywall-page";

const W = E.heavywall;
const S = W.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The line on what gets through: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (...parts: string[]) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((e) => plain(e.textContent))).toContain(parts.map(plain).join(" ")),
  );
const scene = () => screen.findByRole("img", { name: W.view_scene });
const twoLeaves = () => act(() => fireEvent.click(screen.getByRole("radio", { name: W.play.leaves_2 })));
/** The end of a logarithmic slider is sure, a value on its track is not: the number is typed beside it. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};

beforeEach(() => {
  mockExperiments();
  // Whoever wants no motion: what is read here does not wait for a frame.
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

describe("the heavy wall", () => {
  it("draws the scene and both charts, every equation explained, and leaves 21 of 80 decibels", async () => {
    renderWithProviders(<HeavywallPage />);
    await scene();
    expect(screen.getByRole("img", { name: W.view_pitch })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: W.view_mass })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getAllByTestId("leaf")).toHaveLength(1);
    expect(screen.queryByTestId("slit")).not.toBeInTheDocument();
    await says(fill(S.left, { behind: "21.1", loss: "58.9" }));
  });

  it("takes six decibels more when twice as heavy, and stops at the heaviest", async () => {
    renderWithProviders(<HeavywallPage />);
    await scene();
    const twice = screen.getByRole("button", { name: W.play.twice });
    act(() => fireEvent.click(twice));
    await says(fill(S.left, { behind: "15.1", loss: "64.9" }));
    act(() => fireEvent.click(twice));
    await says(fill(S.left, { behind: "9.1", loss: "70.9" }));
    expect(twice).toBeDisabled();
  });

  it("lets a slit of a millimetre decide", async () => {
    renderWithProviders(<HeavywallPage />);
    await scene();
    setSlider(W.play.slit, "1");
    await says(fill(S.left, { behind: "46.0", loss: "34.0" }), fill(S.slit, { wall: "58.9" }));
    expect(screen.getByTestId("slit")).toBeInTheDocument();
    twoLeaves();
    await says(fill(S.left, { behind: "46.0", loss: "34.0" }), S.slit_most);
  });

  it("tells when two leaves are better than one, and when worse", async () => {
    renderWithProviders(<HeavywallPage />);
    await scene();
    twoLeaves();
    expect(screen.getAllByTestId("leaf")).toHaveLength(2);
    await says(S.silent, fill(S.better, { single: "58.9" }));
    type(W.play.mass, "kg/m²", "20");
    await says(fill(S.left, { behind: "12.8", loss: "67.2" }), fill(S.better, { single: "37.7" }));
    type(W.play.gap, "mm", "10");
    type(W.play.tone, "Hz", "250");
    await says(fill(S.left, { behind: "63.8", loss: "16.2" }), fill(S.worse, { single: "31.6" }));
    type(W.play.tone, "Hz", "50");
    await waitFor(() =>
      expect(
        screen
          .getAllByRole("status")
          .map((e) => plain(e.textContent))
          .join(),
      ).toContain(plain(S.same)),
    );
  });

  it("sets up a case", async () => {
    renderWithProviders(<HeavywallPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await says(fill(S.left, { behind: "40.4", loss: "39.6" }), fill(S.slit, { wall: "49.7" }));
  });

  it("previews the wall with a slit, no controls", async () => {
    renderWithProviders(<HeavywallPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("slit")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
