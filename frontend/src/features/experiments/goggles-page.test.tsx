/**
 * The prism goggles' page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the scene, the chart and the trick,
 * every equation explained; the ring seen 60 cm aside before the first throw;
 * the page's seeded throws, 61 cm off at first, through the ring from the 15th;
 * with the goggles off 53 cm to the other side; plain glasses; "Start over",
 * a new thrower; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, for whom a throw lands at
 * once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GogglesPage, GogglesPreview } from "./goggles-page";
import { useTried } from "./tried";

const G = E.goggles;
const S = G.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the controls: where the ring is seen, or where the last ball went. */
const status = () =>
  screen.getAllByRole("status").find((element) => /^(Throw \d|No throw yet)/.test(element.textContent ?? ""))
    ?.textContent;
const thrown = (line: string, n: number, x: number, hits: number) =>
  `${fill(line, { n: String(n), x: String(x) })} ${fill(S.hits, { hits: String(hits), n: String(n) })}`;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: G.view_scene });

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

describe("throwing through prism goggles", () => {
  it("draws the scene, the chart and the trick, every equation explained, the ring seen 60 cm aside", async () => {
    renderWithProviders(<GogglesPage />);
    await scene();
    expect(screen.getByRole("img", { name: G.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: G.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(fill(S.none_on, { shift: "60" }));
    expect(screen.getByText(G.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(G.model.closed_numbers)).toBeInTheDocument();
  });

  it("throws 23 cm off at the 10th throw, and through the ring at the 15th", async () => {
    renderWithProviders(<GogglesPage />);
    await scene();
    press(G.play.throw10);
    await waitFor(() => expect(status()).toBe(thrown(S.right, 10, 23, 0)));
    for (let k = 0; k < 5; k++) press(G.play.throw);
    await waitFor(() => expect(status()).toBe(thrown(S.through, 15, 9, 1)));
  });

  it("with the goggles off after 30 throws misses 53 cm to the other side", async () => {
    renderWithProviders(<GogglesPage />);
    await scene();
    press(G.play.throw10);
    press(G.play.throw10);
    press(G.play.throw10);
    pick(G.play.off);
    await waitFor(() => expect(status()).toContain(fill(S.hits, { hits: "15", n: "30" })));
    press(G.play.throw);
    await waitFor(() => expect(status()).toBe(thrown(S.left, 31, 53, 15)));
  });

  it("without the goggles or with plain glasses sees the ring where it hangs", async () => {
    renderWithProviders(<GogglesPage />);
    await scene();
    setSlider(G.play.dioptres, "0");
    await waitFor(() => expect(status()).toBe(S.plain));
    setSlider(G.play.dioptres, "30");
    pick(G.play.off);
    await waitFor(() => expect(status()).toBe(S.none_off));
  });

  it("starts over with a new thrower's scatter", async () => {
    renderWithProviders(<GogglesPage />);
    await scene();
    press(G.play.throw);
    await waitFor(() => expect(status()).toBe(thrown(S.right, 1, 61, 0)));
    press(G.play.again);
    await waitFor(() => expect(status()).toBe(fill(S.none_on, { shift: "60" })));
    press(G.play.throw);
    await waitFor(() => expect(status()).toBe(thrown(S.right, 1, 69, 0)));
  });

  it("sets up Spang's first throw and his 120 throws with the goggles and 30 without", async () => {
    renderWithProviders(<GogglesPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toBe(thrown(S.right, 1, 58, 0)));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toBe(thrown(S.through, 150, 6, 115)));
    expect(screen.getByRole("radio", { name: G.play.off })).toBeChecked();
  });

  it("previews the throws, no controls", async () => {
    renderWithProviders(<GogglesPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
