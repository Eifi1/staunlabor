/**
 * The page of the creaking door against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings
 * and every equation explained; a box that jerks at the start; gliding when the belt is fast or the box oiled; its past deciding in
 * between; held briefly, it jerks on; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion: the box stands, and a change is followed eight seconds on at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CreakingdoorPage, CreakingdoorPreview } from "./creakingdoor-page";

const X = E.creakingdoor;
const S = X.play.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const filled = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
/** The page's own line and the figures' empty regions, their hard spaces made plain. */
const status = () =>
  plain(
    screen
      .getAllByRole("status")
      .map((element) => element.textContent)
      .join(" "),
  );
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const speed = (value: string) => typeIn(`${X.play.speed} (cm/s)`, value);
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as the browser of a reader who asked for reduced motion.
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

describe("the door that creaks only slowly", () => {
  it("draws the box, its pull, the map and the fault, every equation explained, jerking at the start", async () => {
    renderWithProviders(<CreakingdoorPage />);
    await scene();
    for (const name of [X.view_pull, X.view_map, X.view_fault])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(9);
    expect(status()).toContain(filled(S.jerks, { rate: "0.7", from: "7.8" }));
  });

  it("glides when the belt is fast and when it is oiled", async () => {
    renderWithProviders(<CreakingdoorPage />);
    await scene();
    pick(X.play.pull_fast);
    expect(status()).toContain(filled(S.glides, { until: "22.3" }));
    pick(X.play.pull_oiled);
    expect(status()).toContain(plain(S.oiled));
    pick(X.play.pull_stiff);
    expect(status()).toContain(filled(S.jerks, { rate: "2.6", from: "7.8" }));
  });

  it("goes on gliding when the belt is slowed down, and jerks again only when it is slow", async () => {
    renderWithProviders(<CreakingdoorPage />);
    await scene();
    pick(X.play.pull_fast);
    speed("15");
    expect(status()).toContain(filled(S.both_glides, { until: "22.3" }));
    speed("5");
    speed("4");
    speed("5");
    expect(status()).toContain(filled(S.jerks, { rate: "0.7", from: "7.8" }));
  });

  it("jerks on in between once it is held briefly", async () => {
    renderWithProviders(<CreakingdoorPage />);
    await scene();
    pick(X.play.pull_fast);
    speed("15");
    act(() => fireEvent.click(screen.getByRole("button", { name: X.play.hold })));
    // Holding starts the animation; pausing it lets the next change be followed at once.
    act(() => fireEvent.click(screen.getAllByRole("button", { name: /pause/i })[0]));
    typeIn(`${X.play.spring} (N/m)`, "70");
    expect(status()).toContain(plain(S.both_jerks.split("{{rate}}")[0]));
  });

  it("sets up the oiled box of the check cases, and none for the fault", async () => {
    renderWithProviders(<CreakingdoorPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(4);
    act(() => fireEvent.click(buttons[2]));
    expect(status()).toContain(plain(S.oiled));
  });

  it("previews the box on its belt, no controls", async () => {
    renderWithProviders(<CreakingdoorPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
