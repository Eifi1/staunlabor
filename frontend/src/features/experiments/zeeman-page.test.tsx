/**
 * The page of the magnet on the sun against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; how many lines stand there by angle and filter; the ruler; the infrared line and the one
 * that feels no field; an unknown spot, measured and told; a check case's "Set it up"; and the preview. `Math.random` is held,
 * so the unknown spot is known.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ZeemanPage, ZeemanPreview } from "./zeeman-page";

const X = E.zeeman;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const spectrum = () => screen.findByRole("img", { name: X.view_spectrum });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** A tile, its label, value and unit in one line; empty while the page holds it back. */
const tile = (label: string) => screen.queryByText(label)?.closest(".\\@container")?.textContent ?? "";
const open = async () => {
  renderWithProviders(<ZeemanPage />);
  await spectrum();
};

beforeEach(() => {
  mockExperiments();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("the magnet on the sun", () => {
  it("opens on Hale's field with three lines, three drawings, every equation explained", async () => {
    await open();
    for (const name of [X.view_chart, X.view_levels]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(P.status.seen_3);
    expect(status()).toContain(fill(P.status.apart, { field: "0.290", apart: "26.9" }));
  });

  it("shows two lines along the field, and one of them behind a filter", async () => {
    await open();
    setSlider(P.angle, 0);
    expect(status()).toContain(P.status.seen_2);
    pick(P.filters.one);
    expect(status()).toContain(P.status.seen_1);
  });

  it("reads the field with the ruler", async () => {
    await open();
    expect(tile(P.reads_tile)).not.toContain("0.272");
    setSlider(P.ruler, 25.2);
    expect(tile(P.reads_tile)).toMatch(/0\.272\s*T$/);
  });

  it("has no field outside the spot", async () => {
    await open();
    setSlider(P.across, 1.2);
    expect(status()).toContain(P.status.free);
  });

  it("parts the infrared line further, and one line not at all", async () => {
    await open();
    pick(P.lines.fe15648);
    expect(status()).toContain(fill(P.status.apart, { field: "0.290", apart: "198.9" }));
    pick(P.lines.fe5434);
    expect(status()).toContain(P.status.deaf);
    expect(screen.getAllByText(P.deaf_note).length).toBeGreaterThan(0);
  });

  it("keeps an unknown spot's field to itself until it is told", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    await open();
    expect(screen.getByRole("button", { name: P.tell })).toBeDisabled();
    press(P.unknown);
    expect(status()).toContain(P.status.hidden);
    expect(screen.getByText(P.field_hidden)).toBeInTheDocument();
    for (const label of [P.here_tile, P.apart_tile, P.jump_tile]) expect(tile(label)).toBe("");
    setSlider(P.ruler, 31);
    press(P.tell);
    expect(tile(P.here_tile)).toContain("0.340");
    // 31.0 of 31.5 pm: 0.334 T for 0.340.
    expect(status()).toContain(fill(P.status.told, { field: "0.340", reads: "0.334", off: "2" }));
  });

  it("sets Hale's pair of a check case up, the ruler too", async () => {
    await open();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    expect(tile(P.reads_tile)).not.toContain("0.272");
    act(() => fireEvent.click(buttons[1]));
    expect(tile(P.reads_tile)).toMatch(/0\.272\s*T$/);
    expect(status()).toContain(P.status.seen_2);
  });

  it("previews the spot and its spectrum, no controls", async () => {
    renderWithProviders(<ZeemanPreview paused />);
    expect(await spectrum()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
