/**
 * The wobbling table's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the scene, the gap over the turn and
 * the trick, every equation explained; the café table on its terrace with
 * leg 4 hanging 5.4 mm and all four standing after 30.7°; turned until it
 * stands; the tiles, where it never does; the long table hanging 9.1 mm; the
 * check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the table is not
 * drawn turning but stands where the turn ends at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TablePage, TablePreview } from "./table-page";
import { useTried } from "./tried";

const T = E.table;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the controls: which legs stand. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.textContent?.includes("four"))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });
const hangs = (leg: string, mm: string, legs: [string, string, string]) =>
  fill(T.play.status.hangs, { a: legs[0], b: legs[1], c: legs[2], leg, mm });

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

describe("the table that stops wobbling", () => {
  it("draws the table, the gap over the turn and the trick, every equation explained, leg 4 hanging", async () => {
    renderWithProviders(<TablePage />);
    await scene();
    expect(screen.getByRole("img", { name: T.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(`${hangs("4", "5.4", ["1", "2", "3"])} ${fill(T.play.status.next, { deg: "30.7" })}`);
    expect(sliderText(T.play.turn)).toMatch(/^0\.0\b/);
    expect(screen.getByText(T.model.numbers)).toBeInTheDocument();
    expect(screen.getByText(T.sweet.numbers)).toBeInTheDocument();
  });

  it("turned until it stands, all four legs are on the ground at 30.7°, and on to the next at 120.7°", async () => {
    renderWithProviders(<TablePage />);
    await scene();
    press("Start");
    await waitFor(() => expect(status()).toBe(fill(T.play.status.stands, { deg: "30.7" })));
    expect(sliderText(T.play.turn)).toMatch(/^30\.7\b/);
    press("Start");
    await waitFor(() => expect(status()).toBe(fill(T.play.status.stands, { deg: "120.7" })));
  });

  it("on the tiles it never stands, the leg hanging 8.0 mm; the long table's leg 3 hangs 9.1 mm", async () => {
    renderWithProviders(<TablePage />);
    await scene();
    pick(T.play.ground_tiles);
    await waitFor(() => expect(status()).toBe(`${hangs("3", "8.0", ["1", "2", "4"])} ${T.play.status.never}`));
    pick(T.play.ground_terrace);
    pick(T.play.table_long);
    await waitFor(() =>
      expect(status()).toBe(`${hangs("3", "9.1", ["1", "2", "4"])} ${fill(T.play.status.next, { deg: "71.6" })}`),
    );
  });

  it("sets up the first place it stands, the plane and the hump right under it", async () => {
    renderWithProviders(<TablePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toBe(fill(T.play.status.stands, { deg: "30.7" })));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toBe(T.play.status.everywhere));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toBe(T.play.status.everywhere));
    expect(sliderText(T.play.offset)).toMatch(/^0\b/);
  });

  it("previews the table turning, no controls", async () => {
    renderWithProviders(<TablePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
