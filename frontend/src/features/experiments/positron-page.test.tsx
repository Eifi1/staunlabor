/**
 * The page of two flashes and one place against a mocked engine whose answer is
 * the real engine's (`src/test/experiments.ts`): the scene, the cut and the
 * trick, every equation explained; one pair and its line at first; many pairs and
 * the place found; the ring's middle, smeared and sharpened; the clock only for
 * its own picture; hiding a source; the check cases' "Set it up"; the run; and
 * the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PositronPage, PositronPreview } from "./positron-page";

const P = E.positron;
const S = P.play.status;
/** A line of the catalogue with its values, its spaces plain, as the queries read the page. */
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line)
    .replace(/\s+/g, " ");
const said = (line: string, values?: Record<string, string>) =>
  waitFor(() => expect(screen.getByText(fill(line, values))).toBeInTheDocument());
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types the number of pairs: the input of a logarithmic track holds a position, not the value. */
const typePairs = (value: string) => {
  const box = screen.getByRole("textbox", { name: P.play.pairs });
  fireEvent.change(box, { target: { value } });
  fireEvent.blur(box);
};
const scene = () => screen.findByRole("img", { name: P.view_scene });
/** The sources' white outlines on the picture. */
const outlines = (view: HTMLElement) => view.querySelectorAll('circle[stroke="#ffffff"]');

beforeEach(() => {
  mockExperiments();
});

describe("two flashes, one place", () => {
  it("draws the scene, the cut and the trick, every equation explained, one pair at first", async () => {
    renderWithProviders(<PositronPage />);
    const view = await scene();
    expect(outlines(view)).toHaveLength(1);
    expect(view.querySelector("image")?.getAttribute("href")).toMatch(/^data:image\/bmp;base64,Qk/);
    expect(screen.getByRole("img", { name: P.view_cut })).toHaveTextContent(P.chart.wait);
    expect(screen.getByRole("img", { name: P.view_trick }).querySelectorAll("image")).toHaveLength(8);
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await said(S.one);
    expect(screen.getByText(fill(P.sweet.numbers))).toBeInTheDocument();
  });

  it("finds the spot from many pairs", async () => {
    renderWithProviders(<PositronPage />);
    await scene();
    typePairs("5");
    await said(S.few, { n: "5" });
    typePairs("20000");
    await said(S.found, { n: "20,000", mm: "2" });
    const cut = screen.getByRole("img", { name: P.view_cut });
    expect(cut.querySelectorAll("polyline")).toHaveLength(1);
    expect(cut.querySelectorAll("[data-source]")).toHaveLength(1);
  });

  it("shows the ring's empty middle once the lines are sharpened", async () => {
    renderWithProviders(<PositronPage />);
    await scene();
    choose(P.play.scenes.ring);
    typePairs("20000");
    await said(S.ring, { n: "20,000", share: "81" });
    choose(P.play.ways.sharp);
    await said(S.ring, { n: "20,000", share: "6" });
  });

  it("lets the clock count only for the picture from pieces of line", async () => {
    renderWithProviders(<PositronPage />);
    await scene();
    expect(screen.getByRole("slider", { name: P.play.clock })).toBeDisabled();
    choose(P.play.ways.timed);
    expect(screen.getByRole("slider", { name: P.play.clock })).toBeEnabled();
    await said(S.one_timed, { mm: "27" });
  });

  it("hides the source and shows it again", async () => {
    renderWithProviders(<PositronPage />);
    const view = await scene();
    press(P.play.conceal);
    expect(outlines(view)).toHaveLength(0);
    press(P.play.reveal);
    expect(outlines(view)).toHaveLength(1);
    press(P.play.dice);
    expect(outlines(view)).toHaveLength(0);
  });

  it("sets up the check case of the sharpened ring", async () => {
    renderWithProviders(<PositronPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await said(S.ring, { n: "20,000", share: "6" });
  });

  it("lets pairs come once asked", { timeout: 180_000 }, async () => {
    renderWithProviders(<PositronPage />);
    await scene();
    press("Run");
    await waitFor(() => expect(screen.queryByText(fill(S.one))).toBeNull(), { timeout: 60_000 });
  });

  it("previews the picture, no controls", async () => {
    renderWithProviders(<PositronPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
