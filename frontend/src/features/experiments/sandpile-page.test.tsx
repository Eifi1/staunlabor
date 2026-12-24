/**
 * The page "The heap gets no steeper" against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`): its drawings, every equation explained; the heap made
 * wet, small and high, with a true sentence for each; poured by the clock up to ten metres; the
 * grid filled and slid; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SandpilePage, SandpilePreview } from "./sandpile-page";
import { useTried } from "./tried";

const M = E.sandpile;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (...lines: string[]) => waitFor(() => expect(statuses()).toContain(lines.join(" ")), { timeout: 60_000 });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const heap = () => screen.findByRole("img", { name: M.view_heap });
/** The figure tile with this label. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
/** Types a value into a slider's number box: a logarithmic track's own place is the kit's affair. */
const type = (label: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${label} (${unit})` });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const fallen = (grains: string, level: string) => fill(S.fallen, { grains, level });
const dry = (height: string, width: string) => fill(S.dry, { height, width, slope: "34.0" });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the heap that gets no steeper", () => {
  it("begins with half a metre of dry sand, draws its views and explains every equation", async () => {
    renderWithProviders(<SandpilePage />);
    await heap();
    for (const name of [M.view_slope, M.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    await says(dry("50 cm", "1.48 m"));
    expect(tile(M.play.sand)).toContain("288");
  });

  it("stands steeper when wet, as a wall when small, and as if dry when high", async () => {
    renderWithProviders(<SandpilePage />);
    await heap();
    press(M.play.wet_it);
    await says(fill(S.wet, { height: "50 cm", slope: "38.7", dry: "34.0" }));
    act(() => setSlider(M.play.grip, 50));
    type(M.play.height, "m", "10");
    await says(fill(S.hardly, { height: "10.0 m", slope: "34.0" }));
    act(() => setSlider(M.play.grip, 600));
    type(M.play.height, "m", "0.02");
    await says(fill(S.wall, { height: "2.0 cm", upright: "14 cm" }));
    expect(tile(M.play.width)).toContain(M.play.width_note);
    press(M.play.dry_it);
    await says(dry("2.0 cm", "5.9 cm"));
  });

  it("pours by itself up to ten metres and starts again from five centimetres", { timeout: 180_000 }, async () => {
    renderWithProviders(<SandpilePage />);
    await heap();
    press("Start");
    await says(fill(S.growing_dry, { slope: "34.0" }));
    await says(dry("10.0 m", "29.7 m"));
    press("Start again");
    await says(dry("5.0 cm", "15 cm"));
  });

  it("fills the grid, slides on it and counts", async () => {
    renderWithProviders(<SandpilePage />);
    await heap();
    choose(M.play.view_grid);
    await says(S.empty);
    for (const name of [M.view_grid, M.view_sizes, M.view_level]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    press(M.play.one);
    await says(fallen("1", "0.00"), S.still);
    press(M.play.fill);
    await says(fallen("2,700", "2.07"), S.full, S.still);
    press(M.play.thousand);
    await says(fallen("3,700", "2.06"), S.full, fill(S.slide, { size: "6", cells: "6", sweeps: "5", lost: "0" }));
    expect(tile(M.play.mean)).toContain("37.2");
    expect(tile(M.play.mean)).toContain(fill(M.play.mean_note, { mean: "35.9" }));
    expect(tile(M.play.largest)).toContain("2,067");
    press(M.play.thousand);
    press(M.play.thousand);
    await waitFor(() => expect(tile(M.play.tau)).toContain("1.00"));
    // Another side is another grid, and the heap beside it is as it was.
    choose("10 × 10");
    await says(S.empty);
    choose(M.play.view_heap);
    await says(dry("50 cm", "1.48 m"));
  });

  it("sets up a check's heap and its grids at a press", async () => {
    Element.prototype.scrollIntoView = vi.fn();
    renderWithProviders(<SandpilePage />);
    await heap();
    const cards = screen.getAllByRole("button", { name: "Set it up" });
    expect(cards).toHaveLength(6);
    act(() => fireEvent.click(cards[3]));
    await says(S.example, fill(S.slide, { size: "4", cells: "4", sweeps: "3", lost: "4" }));
    act(() => fireEvent.click(cards[4]));
    await says(fallen("12,700", "2.08"), S.full, S.still);
    act(() => fireEvent.click(cards[1]));
    await says(fill(S.wet, { height: "50 cm", slope: "37.6", dry: "33.0" }));
    expect(sliderText(M.play.grip)).toContain("600");
  });

  it("previews the growing heap", async () => {
    renderWithProviders(<SandpilePreview paused />);
    await heap();
  });
});
