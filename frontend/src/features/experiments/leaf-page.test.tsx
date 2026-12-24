/**
 * The leaf's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the leaf and its day, the curve, the day's sum over the light
 * and the colours, every equation explained; the same dim light that starves the sun's leaf and
 * feeds the shade's; the light that is just enough; the dark corner and the full sun; a day
 * without light; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LeafPage, LeafPreview } from "./leaf-page";

const W = E.leaf;
const S = W.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: whether the leaf lives. */
const said = (line: string) =>
  screen.getAllByRole("status").some((element) => (element.textContent ?? "").trim() === line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: W.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("how much light a leaf needs", () => {
  it("draws the leaf, the curve, the day's sum and the colours, every equation explained", async () => {
    renderWithProviders(<LeafPage />);
    await scene();
    for (const name of [W.view_chart, W.view_balance]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // The colours stand in the mathematics, which are folded away until the reader opens them.
    expect(screen.getByLabelText(W.view_colours)).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(said(`${fill(S.night, { g: "1.3" })} ${fill(S.shade_would, { g: "0.5" })}`)).toBe(true);
  });

  it("feeds the shade's leaf with the light that starves the sun's", async () => {
    renderWithProviders(<LeafPage />);
    await scene();
    choose(W.kinds.shade);
    expect(said(fill(S.grows, { g: "0.5" }))).toBe(true);
    press(W.play.to_start);
    expect(said(`${fill(S.night, { g: "1.3" })} ${fill(S.shade_would, { g: "0.5" })}`)).toBe(true);
  });

  it("goes to the light that is just enough, unless no light is", async () => {
    renderWithProviders(<LeafPage />);
    await scene();
    press(W.play.to_need);
    expect(said(S.even)).toBe(true);
    setSlider(W.play.hours, 2);
    expect(screen.getByRole("button", { name: W.play.to_need })).toBeDisabled();
    setSlider(W.play.hours, 0);
    expect(said(fill(S.dark, { g: "5.5" }))).toBe(true);
  });

  it("starves by a lamp and wastes most photons in the sun", async () => {
    renderWithProviders(<LeafPage />);
    await scene();
    choose(W.play.places.lamp);
    expect(said(fill(S.day, { g: "5.4" }))).toBe(true);
    choose(W.play.places.sunlight);
    expect(said(`${fill(S.grows, { g: "25.1" })} ${fill(S.wasted, { worth: "20" })}`)).toBe(true);
  });

  it("sets up the office's nine hours", async () => {
    renderWithProviders(<LeafPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[3]));
    expect(said(fill(S.day, { g: "2.1" }))).toBe(true);
  });

  it("shows only the leaf in the preview", async () => {
    renderWithProviders(<LeafPreview />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
