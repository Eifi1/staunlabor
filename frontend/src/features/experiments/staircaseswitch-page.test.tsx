/**
 * The page "Two switches, one lamp" against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): its drawings, every equation explained; the switches thrown by a
 * click, a key and by someone else; plain switches in a row and side by side, whose flips may do
 * nothing; more switches and the map's names; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StaircaseswitchPage, StaircaseswitchPreview } from "./staircaseswitch-page";
import { useTried } from "./tried";

const M = E.staircaseswitch;
const P = M.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The page's own status line, among the tiles' empty ones. */
const says = (line: string) =>
  expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line);
const circuit = () => screen.findByRole("group", { name: M.view_circuit });
const lever = (k: number, side: "up" | "down") =>
  screen.getByRole("button", { name: fill(M.scene[side], { k: String(k) }) });
const press = (element: Element) => act(() => fireEvent.click(element));
const choose = (name: string) => press(screen.getByRole("radio", { name }));
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("two switches, one lamp", () => {
  it("begins dark with one switch down, draws its views and explains every equation", async () => {
    renderWithProviders(<StaircaseswitchPage />);
    await circuit();
    for (const name of [M.view_map, M.trick.view_stairs, M.trick.view_series, M.trick.view_parallel]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(fill(P.status.stairs_off, { n: "1" }));
    expect(screen.queryByTestId("glow")).toBeNull();
    expect(tile(P.contacts)).toContain("4");
  });

  it("changes the lamp at every flip: by a click, by a key and by whoever else", async () => {
    renderWithProviders(<StaircaseswitchPage />);
    await circuit();
    press(lever(2, "up"));
    says(fill(P.status.stairs_on, { n: "2" }));
    expect(screen.getByTestId("glow")).toBeInTheDocument();
    act(() => fireEvent.keyDown(lever(1, "down"), { key: "Enter" }));
    says(fill(P.status.stairs_off, { n: "1" }));
    press(screen.getByRole("button", { name: P.someone }));
    expect(screen.getByTestId("glow")).toBeInTheDocument();
    expect(tile(P.flips)).toContain("3");
    expect(tile(P.changed)).toContain("3");
    press(screen.getByRole("button", { name: "Start again" }));
    says(fill(P.status.stairs_off, { n: "1" }));
    expect(tile(P.flips)).toContain("0");
  });

  it("says when a plain switch did nothing", async () => {
    renderWithProviders(<StaircaseswitchPage />);
    await circuit();
    choose(P.wirings.series);
    says(P.status.series_off);
    // The first was the one closed: opening it leaves the lamp dark.
    press(lever(1, "down"));
    says(`${P.status.series_off} ${P.status.idle}`);
    press(lever(1, "up"));
    press(lever(2, "up"));
    says(P.status.series_on);
    expect(tile(P.flips)).toContain("3");
    expect(tile(P.changed)).toContain("1");
    choose(P.wirings.parallel);
    says(P.status.parallel_on);
    press(lever(1, "down"));
    says(`${P.status.parallel_on} ${P.status.idle}`);
    press(lever(2, "down"));
    says(P.status.parallel_off);
  });

  it("takes up to six switches and drops those that are gone", async () => {
    renderWithProviders(<StaircaseswitchPage />);
    await circuit();
    act(() => setSlider(P.count, 6));
    expect(screen.getByText(fill(M.scene.range, { from: "4", to: "6" }))).toBeInTheDocument();
    expect(tile(P.contacts)).toContain("20");
    expect(tile(P.light)).toContain("32");
    press(lever(6, "up"));
    says(fill(P.status.stairs_on, { n: "2" }));
    act(() => setSlider(P.count, 5));
    says(fill(P.status.stairs_off, { n: "1" }));
  });

  it("sets up a check's switches at a press", async () => {
    Element.prototype.scrollIntoView = vi.fn();
    renderWithProviders(<StaircaseswitchPage />);
    await circuit();
    const cards = screen.getAllByRole("button", { name: "Set it up" });
    expect(cards).toHaveLength(6);
    press(cards[2]);
    says(fill(P.status.stairs_off, { n: "3" }));
    press(cards[5]);
    says(P.status.series_off);
    expect(tile(P.share)).toContain("12.5");
    expect(lever(4, "up")).toBeInTheDocument();
  });

  it("previews the lamp lit by both switches on the same wire", async () => {
    renderWithProviders(<StaircaseswitchPreview paused />);
    await waitFor(() => expect(screen.getByRole("img", { name: M.view_circuit })).toBeInTheDocument());
    expect(screen.getByTestId("glow")).toBeInTheDocument();
  });
});
