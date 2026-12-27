/**
 * The page "The crack that moves on" against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): its
 * drawings, every equation explained; an entry forged; the blocks mended one by one, by the reader and by the forger on faked frames;
 * no zeros asked for; the race's sentences; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BlockchainPage, BlockchainPreview } from "./blockchain-page";
import { useTried } from "./tried";

const X = E.blockchain;
const P = X.play;
const S = P.status;
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The page's own line: the kit's tiles have `status` regions of their own, empty ones. */
const says = (line: string) =>
  expect(screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""))).toContain(plain(line));
const race = () => plain(screen.getByTestId("race").textContent ?? "");
const chain = () => screen.findByRole("img", { name: X.view_chain });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const forge = (entry: string) => act(() => fireEvent.click(screen.getByRole("radio", { name: entry })));
const FRAME_MS = 16;
/** Plays the frames of `ms`, each in an `act` of its own: the page draws between two frames, as in a browser. */
const frames = async (ms: number) => {
  for (let done = 0; done < ms; done += FRAME_MS) {
    await act(async () => {
      vi.advanceTimersByTime(FRAME_MS);
    });
  }
};

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("the chain of blocks", () => {
  it("begins whole, draws its views and explains every equation", async () => {
    renderWithProviders(<BlockchainPage />);
    await chain();
    expect(screen.getByRole("img", { name: X.view_race })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(S.whole);
    expect(screen.getAllByTestId("link")).toHaveLength(4);
    expect(screen.queryByTestId("crack")).not.toBeInTheDocument();
    expect(screen.getByTestId("same-end")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.step })).toBeDisabled();
    expect(sliderText(P.bits)).toMatch(/^8\b/);
  });

  it("has one crack, which moves on with every block mended, and another end once it is gone", async () => {
    renderWithProviders(<BlockchainPage />);
    await chain();
    forge("2");
    says(fill(S.idle, { block: "2" }));
    expect(screen.getAllByTestId("crack")).toHaveLength(1);
    press(P.step);
    says(fill(S.crack, { block: "3", old: "2" }));
    press(P.step);
    says(fill(S.crack, { block: "4", old: "3" }));
    press(P.step);
    says(fill(S.crack, { block: "5", old: "4" }));
    expect(screen.getAllByTestId("crack")).toHaveLength(1);
    press(P.step);
    says(fill(S.forged, { tries: "735" }));
    expect(screen.queryByTestId("crack")).not.toBeInTheDocument();
    expect(screen.getByTestId("other-end")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.step })).toBeDisabled();
    forge(P.none);
    says(S.whole);
  });

  it("lets the forger do it by himself, beginning with the second entry", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<BlockchainPage />);
    await chain();
    press("Start");
    await frames(400);
    expect(screen.getAllByRole("status").some((line) => /block 2 anew/.test(line.textContent ?? ""))).toBe(true);
    await frames(6000);
    says(fill(S.forged, { tries: "735" }));
  }, 180_000);

  it("speaks of no mended crack when the last entry is forged and no zeros are asked for", async () => {
    renderWithProviders(<BlockchainPage />);
    await chain();
    act(() => void setSlider(P.bits, 0));
    forge("5");
    says(S.last);
    expect(screen.queryByTestId("crack")).not.toBeInTheDocument();
    expect(screen.getByTestId("other-end")).toBeInTheDocument();
    press(P.step);
    says(S.last);
  });

  it("says the forger's chance in the race, small, sure and level", async () => {
    renderWithProviders(<BlockchainPage />);
    await chain();
    expect(race()).toBe(fill(P.race.chance, { share: "10", blocks: "6", chance: "0.059" }));
    expect(screen.getByTestId("now")).toBeInTheDocument();
    act(() => void setSlider(P.behind, 30));
    expect(race()).toBe(fill(P.race.below, { share: "10", blocks: "30", chance: "0.0001" }));
    expect(screen.getByTestId("below")).toBeInTheDocument();
    act(() => void setSlider(P.share, 50));
    expect(race()).toBe(fill(P.race.sure, { share: "50" }));
    act(() => void setSlider(P.behind, 0));
    expect(race()).toBe(plain(P.race.level));
  });

  it("sets up the check cases", async () => {
    Element.prototype.scrollIntoView = vi.fn();
    renderWithProviders(<BlockchainPage />);
    await chain();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    says(fill(S.idle, { block: "2" }));
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(P.share)).toMatch(/^30\b/);
    expect(sliderText(P.behind)).toMatch(/^10\b/);
  });

  it("previews the chain, no controls", async () => {
    renderWithProviders(<BlockchainPreview paused />);
    expect(await chain()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
