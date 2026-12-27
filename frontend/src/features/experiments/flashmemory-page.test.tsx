/**
 * The page of the trapped electrons against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`):
 * the views, every equation explained; the cell written, left for a thousand years and erased; the wall too thin, which
 * forgets, and the cell written again after it; the check cases' "Set it up"; the run; and the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion, for whom each button shows its end at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FlashmemoryPage, FlashmemoryPreview } from "./flashmemory-page";
import { useTried } from "./tried";

const F = E.flashmemory;
const STATUS = F.play.status;
const THOUSAND = `${formatNumber(1000, 0, "en")}\u00a0${F.time.years}`;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const button = (name: string) => screen.getByRole("button", { name });
const click = (name: string) => act(() => fireEvent.click(button(name)));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: F.view_scene });
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));
const held = () => Number(screen.getByTestId("electrons").getAttribute("data-held"));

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

describe("the trapped electrons", () => {
  it("draws the cell and an electron's wait, every equation explained", async () => {
    renderWithProviders(<FlashmemoryPage />);
    await scene();
    expect(screen.getByRole("img", { name: F.view_wait })).toBeInTheDocument();
    // Three in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(STATUS.empty);
    expect(button(F.play.rest)).toBeDisabled();
    expect(button(F.play.erase)).toBeDisabled();
  });

  it("is written, keeps every electron for a thousand years, and is erased", async () => {
    renderWithProviders(<FlashmemoryPage />);
    await scene();
    click(F.play.write);
    await says(fill(STATUS.written, { time: "264\u00a0µs", most: "110", level: "3" }));
    expect(held()).toBe(110);
    click(F.play.rest);
    await says(fill(STATUS.kept, { time: THOUSAND, most: "110" }));
    click(F.play.erase);
    await says(fill(STATUS.erased, { time: "2.6\u00a0µs" }));
    expect(held()).toBe(0);
  });

  it("forgets behind a wall too thin, and can be written again", async () => {
    renderWithProviders(<FlashmemoryPage />);
    await scene();
    setSlider(F.play.wall, "4.5");
    click(F.play.write);
    await waitFor(() => expect(held()).toBe(110));
    click(F.play.rest);
    await waitFor(() => expect(held()).toBeLessThan(43));
    const left = held();
    const level = String(Math.floor((left * 3) / 110 + 0.5));
    await says(fill(STATUS.forgotten, { time: THOUSAND, held: String(left), most: "110", level, top: "3" }));
    click(F.play.write);
    await waitFor(() => expect(held()).toBe(110));
    // More bits are another cell: empty again.
    pick("4");
    await says(STATUS.empty);
  });

  it("sets up a check case and writes its cell", async () => {
    renderWithProviders(<FlashmemoryPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    // The third is the patent's island of 90 nm.
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(held()).toBe(988));
  });

  it("writes electron by electron where motion is welcome", async () => {
    reduceMotion(false);
    renderWithProviders(<FlashmemoryPage />);
    await scene();
    click(F.play.write);
    await waitFor(() => expect(screen.getByTestId("arrows")).toBeInTheDocument());
    await waitFor(() => expect(held()).toBeGreaterThan(0), { timeout: 60_000 });
  }, 180_000);

  it("previews the cell, no controls", async () => {
    renderWithProviders(<FlashmemoryPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
