/**
 * The ringing hall's page against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`): the views, every equation explained; a clap
 * played until it has died away; the people; a room from the buttons; the check
 * cases' "Set it up"; and the preview.
 *
 * But for the clap played to its end the page is read for a reader who asked for
 * reduced motion.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ReverbPage, ReverbPreview } from "./reverb-page";
import { useTried } from "./tried";

const P = E.reverb;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const hall = () => screen.findByRole("img", { name: P.view_hall });
const setUp = async (which: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[which]));
};

const EMPTY_CHURCH = fill(P.play.status.rings, { time: "12.2", hits: "395", rate: "32" });

function reduceMotion(reduced: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  reduceMotion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("how long a hall rings on", () => {
  it("draws the room and both charts, every equation explained, silent before the clap", async () => {
    renderWithProviders(<ReverbPage />);
    expect(await hall()).toHaveTextContent(P.play.before);
    for (const name of [P.view_decay, P.view_fogg]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(EMPTY_CHURCH);
  });

  it("plays a clap until it has died away, and any change silences it", { timeout: 180_000 }, async () => {
    reduceMotion(false);
    renderWithProviders(<ReverbPage />);
    await hall();
    // The living room, silent soonest: the clock stops a quarter past its 0.61 s.
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.play.room_names.living })));
    act(() => fireEvent.click(screen.getByRole("button", { name: P.play.clap })));
    expect(await hall()).not.toHaveTextContent(P.play.before);
    await waitFor(async () => expect(await hall()).toHaveTextContent("0.76 s"), { timeout: 60_000 });
    setSlider(P.play.cushions, 0);
    await waitFor(async () => expect(await hall()).toHaveTextContent(P.play.before));
  });

  it("seats 200 people in the church, who leave 5.5 of its 12.2 s", async () => {
    renderWithProviders(<ReverbPage />);
    await hall();
    setSlider(P.play.people, 200);
    const empty = fill(P.play.status.empty, { time: "12.2" });
    await waitFor(() => expect(status().join(" ")).toContain(empty));
    expect(status().join(" ")).toContain(fill(P.play.status.rings, { time: "5.5", hits: "176", rate: "32" }));
  });

  it("sets up the full Gewandhaus, where Eyring's time stands beside Sabine's", async () => {
    renderWithProviders(<ReverbPage />);
    await hall();
    await setUp(0);
    await waitFor(() => expect(sliderText(P.play.length_m)).toMatch(/^38\b/));
    const said = [
      fill(P.play.status.rings, { time: "2.3", hits: "57", rate: "24" }),
      fill(P.play.status.empty, { time: "14.2" }),
      fill(P.play.status.soft, { time: "2.0" }),
    ].join(" ");
    expect(status()).toContain(said);
  });

  it("previews the clap, no controls", async () => {
    renderWithProviders(<ReverbPreview paused />);
    expect(await hall()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
