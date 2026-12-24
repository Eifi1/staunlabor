/**
 * The page of the strip with one side against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the strip and its flat picture, every equation explained; the ant's one side
 * and two sides; what each cut leaves; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MobiusPage, MobiusPreview } from "./mobius-page";
import { useTried } from "./tried";

const M = E.mobius;
const S = M.play.status;
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (text: string) => waitFor(() => expect(status()).toContain(text));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const strip = () => screen.findByRole("img", { name: M.view_strip });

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

describe("the strip with one side", () => {
  it("draws the strip in space and laid flat, every equation explained, the ant at her start", async () => {
    renderWithProviders(<MobiusPage />);
    expect(await strip()).toBeInTheDocument();
    for (const name of [M.view_flat, M.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.ant);
  });

  it("brings the ant to the back after one round and home after two", async () => {
    renderWithProviders(<MobiusPage />);
    await strip();
    setSlider(M.play.way, "0.5");
    await says(S.ant_first);
    setSlider(M.play.way, "1.2");
    await says(S.ant_back);
    setSlider(M.play.way, "2");
    await says(S.one_side);
    pick("2");
    await says(S.ant);
    setSlider(M.play.way, "1");
    await says(S.two_sides);
  });

  it("cuts down the middle into one long band", async () => {
    renderWithProviders(<MobiusPage />);
    await strip();
    pick(M.play.cuts.middle);
    await says(S.scissors);
    expect(screen.getByRole("slider", { name: M.play.apart })).toBeDisabled();
    setSlider(M.play.way, "0.4");
    await says(S.cutting);
    setSlider(M.play.way, "1");
    await says(S.long);
    setSlider(M.play.apart, "60");
    await waitFor(() => expect(sliderText(M.play.apart)).toContain("60"));
    expect(screen.getByText(M.play.piece_twists)).toBeInTheDocument();
    expect(screen.queryByText(M.play.links)).not.toBeInTheDocument();
  });

  it("needs two rounds at a third, and tells what every other cut leaves", async () => {
    renderWithProviders(<MobiusPage />);
    await strip();
    pick(M.play.cuts.third);
    setSlider(M.play.way, "1.5");
    await says(S.other_edge);
    setSlider(M.play.way, "2");
    await says(S.pair);
    expect(screen.getByText(M.play.links)).toBeInTheDocument();
    for (const [twists, rounds, told] of [
      ["0", "1", S.loose_third],
      ["2", "1", S.linked_third],
      ["3", "2", S.knot_pair],
    ]) {
      pick(twists);
      setSlider(M.play.way, rounds);
      await says(told);
      // Two rings of one length: the figures are the wider one's.
      expect(screen.queryAllByText(M.play.wider)).toHaveLength(twists === "3" ? 0 : 1);
    }
    pick(M.play.cuts.middle);
    setSlider(M.play.way, "1");
    await says(S.knot);
    // How much of a knotted band's winding is twist depends on how it lies.
    expect(screen.queryByText(M.play.piece_twists)).not.toBeInTheDocument();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<MobiusPage />);
    await strip();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(S.long);
    act(() => fireEvent.click(buttons[1]));
    await says(S.pair);
    act(() => fireEvent.click(buttons[2]));
    await says(S.linked);
    expect(screen.getByText(M.play.each)).toBeInTheDocument();
    act(() => fireEvent.click(buttons[3]));
    await says(S.one_side);
  });

  it("previews the strip alone, no controls", async () => {
    renderWithProviders(<MobiusPreview paused />);
    expect(await strip()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
