/**
 * The page "Half a tennis court in the chest" against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`): its drawings, every equation explained; the tube divided once,
 * by the clock and to the end; the ends cut into alveoli; a true sentence for a tree that fits no lung
 * and for one whose air never stands still; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LungPage, LungPreview } from "./lung-page";
import { useTried } from "./tried";

const M = E.lung;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (...lines: string[]) => waitFor(() => expect(statuses()).toContain(lines.join(" ")), { timeout: 60_000 });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });
/** The figure tile with this label. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
const smooth = (depth: string, ends: string, area: string, share: string) =>
  fill(S.smooth, { depth, ends, area, share });
const FULL_SMOOTH = smooth("23", "8,388,608", "15.7", "6.0");
const FROM_17 = fill(S.spreads, { turn: "17" });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("half a tennis court in the chest", () => {
  it("begins after five divisions, draws its three views and explains every equation", async () => {
    renderWithProviders(<LungPage />);
    await scene();
    for (const name of [M.view_chart, M.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(smooth("5", "32", "0.25", "0.09"), S.carried);
    expect(tile(M.play.cost)).toContain("0.0");
  });

  it("divides once, to the end and starts again at one division", async () => {
    renderWithProviders(<LungPage />);
    await scene();
    press(M.play.divide);
    await says(smooth("6", "64", "0.31", "0.12"), S.carried);
    press(M.play.all);
    await says(FULL_SMOOTH, FROM_17);
    expect(screen.getByText(fill(M.scene.drawn, { drawn: "9", depth: "23" }))).toBeInTheDocument();
    expect(tile(M.play.speed)).toContain(fill(M.play.speed_note, { table: "0.22" }));
    expect(screen.getByRole("button", { name: M.play.divide })).toBeDisabled();
    press("Start again");
    await says(smooth("1", "2", "0.10", "0.04"), S.carried);
  });

  it("cuts the ends into alveoli: the same air, almost four times the wall", async () => {
    renderWithProviders(<LungPage />);
    await scene();
    press(M.play.all);
    choose(M.play.ends_alveoli);
    await says(fill(S.alveoli, { depth: "23", ends: "8,388,608", each: "57", area: "60.4", share: "23" }), FROM_17);
    expect(tile(M.play.piece)).toContain("0.20");
  });

  it("says when the tubes fit no lung, and what a harder breath changes", async () => {
    renderWithProviders(<LungPage />);
    await scene();
    press(M.play.all);
    act(() => setSlider(M.play.shrink, 0.85));
    const tooWide = fill(S.too_wide, { tubes: "8.3", sacs: "2.0", lung: "4.3" });
    await says(FULL_SMOOTH, tooWide, fill(S.spreads, { turn: "15" }));
    act(() => setSlider(M.play.shrink, 0.794));
    act(() => setSlider(M.play.flow, 1000));
    await says(FULL_SMOOTH, fill(S.spreads, { turn: "20" }));
    act(() => setSlider(M.play.shrink, 0.65));
    await says(FULL_SMOOTH, S.carried);
    // The narrowest tube is a thousandth of a millimetre wide, not nought.
    expect(tile(M.play.last)).toContain("0.0009");
  });

  it("divides by itself once it runs", { timeout: 180_000 }, async () => {
    renderWithProviders(<LungPage />);
    await scene();
    press("Run");
    await says(smooth("6", "64", "0.31", "0.12"), S.carried);
    press("Pause");
  });

  it("sets up a check's tree at a press", async () => {
    Element.prototype.scrollIntoView = vi.fn();
    renderWithProviders(<LungPage />);
    await scene();
    const cards = screen.getAllByRole("button", { name: "Set it up" });
    expect(cards).toHaveLength(6);
    act(() => fireEvent.click(cards[3]));
    await says(fill(S.alveoli, { depth: "23", ends: "8,388,608", each: "57", area: "60.4", share: "23" }), FROM_17);
    act(() => fireEvent.click(cards[4]));
    await waitFor(() => expect(sliderText(M.play.shrink)).toContain("0.85"));
  });

  it("previews the dividing tube", async () => {
    renderWithProviders(<LungPreview paused />);
    await scene();
  });
});
