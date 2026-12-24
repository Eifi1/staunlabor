/**
 * The dam's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the lake's length that
 * changes nothing; the wall that slides, tips or opens at its heel; just thick enough and
 * Grande Dixence; the film and its way out; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DamPage, DamPreview } from "./dam-page";

const D = E.dam;
const P = D.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: D.view_scene });
const STANDS = fill(P.status.stands, { push: "5,000" });

beforeEach(() => mockExperiments());

describe("the wall that feels only the depth", () => {
  it("draws the wall, the chart and the two lakes, every equation explained, and stands at first", async () => {
    renderWithProviders(<DamPage />);
    await scene();
    for (const name of [D.view_chart, D.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(await screen.findByText(STANDS)).toBeInTheDocument();
  });

  it("pushes no less with a lake of ten metres", async () => {
    renderWithProviders(<DamPage />);
    await scene();
    // A logarithmic track: the value typed into its box, as a reader does.
    const box = screen.getByRole("textbox", { name: `${P.lake} (m)` });
    act(() => fireEvent.change(box, { target: { value: "10" } }));
    act(() => fireEvent.blur(box));
    expect(sliderText(P.lake)).toMatch(/^10\b/);
    expect(await screen.findByText(STANDS)).toBeInTheDocument();
  });

  it("slides once no drain helps, tips when slim, and may open at its heel before that", async () => {
    renderWithProviders(<DamPage />);
    await scene();
    setSlider(P.uplift, 100);
    expect(await screen.findByText(fill(P.status.slides, { depth: "96", needed: "84.9" }))).toBeInTheDocument();
    setSlider(P.uplift, 50);
    setSlider(P.base, 66);
    expect(await screen.findByText(fill(P.status.opens, { needed: "67.4" }))).toBeInTheDocument();
    setSlider(P.base, 20);
    expect(await screen.findByText(fill(P.status.tips, { depth: "62", needed: "67.4" }))).toBeInTheDocument();
    setSlider(P.depth, 0);
    expect(await screen.findByText(P.status.empty)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.fill })).toBeDisabled();
  });

  it("makes the wall just thick enough, and as Grande Dixence", async () => {
    renderWithProviders(<DamPage />);
    await scene();
    setSlider(P.base, 20);
    press(P.enough);
    expect(sliderText(P.base)).toMatch(/^68\b/);
    expect(await screen.findByText(STANDS)).toBeInTheDocument();
    press(P.dixence);
    expect(sliderText(P.height)).toMatch(/^285\b/);
    expect(await screen.findByText(fill(P.status.stands, { push: "40,300" }))).toBeInTheDocument();
  });

  it("lets the lake fill, and goes to the end when asked or when the wall is changed", async () => {
    renderWithProviders(<DamPage />);
    await scene();
    press(P.fill);
    expect(await screen.findByText(P.status.filling)).toBeInTheDocument();
    press(P.skip);
    expect(await screen.findByText(STANDS)).toBeInTheDocument();
    press(P.fill);
    setSlider(P.base, 80);
    expect(await screen.findByRole("button", { name: P.fill })).toBeInTheDocument();
  });

  it("keeps the crest no wider than the foot, and a full lake at the crest", async () => {
    renderWithProviders(<DamPage />);
    await scene();
    setSlider(P.base, 5);
    expect(sliderText(P.crest)).toMatch(/^5\b/);
    setSlider(P.crest, 30);
    expect(sliderText(P.base)).toMatch(/^30\b/);
    setSlider(P.height, 40);
    expect(sliderText(P.depth)).toMatch(/^40\b/);
  });

  it("sets a check case up, its whole wall", async () => {
    renderWithProviders(<DamPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(await screen.findByText(fill(P.status.tips, { depth: "92", needed: "64.5" }))).toBeInTheDocument();
    expect(sliderText(P.friction)).toMatch(/^1\.00\b/);
  });

  it("previews the wall, without a control", async () => {
    renderWithProviders(<DamPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
