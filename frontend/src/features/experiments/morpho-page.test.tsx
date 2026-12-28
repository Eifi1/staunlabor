/**
 * The page of the blue without a dye against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the wing,
 * the stack and the chart, every equation explained; blue at first; green under methanol; the brown that shows through in oil; the slant
 * that takes the light into the ultraviolet; one layer alone; the check cases' "Set it up"; the preview. The colours themselves are held
 * to the engine by `simulate.test.ts`.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MorphoPage, MorphoPreview } from "./morpho-page";

const P = E.morpho;
const S = P.play.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The page's own line, by its text: the kit's tiles have status regions, too. */
const said = (line: string, values?: Record<string, string>) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((el) => plain(el.textContent ?? ""))).toContain(plain(fill(line, values))),
  );
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const wings = () => screen.findByRole("img", { name: P.view_wings });
/** The drop is the drawing's only circle: one on each butterfly. */
const drops = async () => (await wings()).querySelectorAll("circle");
const BLUE = { wave: "452", colour: P.play.colours.blue, share: "99" };

beforeEach(() => {
  mockExperiments();
});

describe("the blue without a dye", () => {
  it("draws the wing, the stack and the chart, every equation explained, dry and blue at first", async () => {
    renderWithProviders(<MorphoPage />);
    expect(await drops()).toHaveLength(0);
    const stack = screen.getByRole("img", { name: P.view_stack });
    expect(stack).toHaveTextContent("142");
    expect(plain(stack.textContent ?? "")).toContain(fill(P.stack.more, { more: "4" }));
    // One curve while the gaps hold air.
    expect(screen.getByRole("img", { name: P.view_chart }).querySelectorAll("polyline")).toHaveLength(1);
    // Two in the background, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await said(S.seen, BLUE);
  });

  it("turns green under a drop of methanol and blue again with air", async () => {
    renderWithProviders(<MorphoPage />);
    await wings();
    pick(P.play.fillings.methanol);
    await said(S.seen, { wave: "545", colour: P.play.colours.green, share: "63" });
    expect(await drops()).toHaveLength(2);
    expect(screen.getByRole("img", { name: P.view_chart }).querySelectorAll("polyline")).toHaveLength(2);
    pick(P.play.fillings.air);
    await said(S.seen, BLUE);
    expect(await drops()).toHaveLength(0);
  });

  it("lets the brown show through in oil, and has no colour with one layer", async () => {
    renderWithProviders(<MorphoPage />);
    await wings();
    pick(P.play.fillings.oil);
    await said(S.hardly);
    setSlider(P.play.layers, 1);
    await said(S.one);
  });

  it("sends the light into the ultraviolet at a slant", async () => {
    renderWithProviders(<MorphoPage />);
    await wings();
    setSlider(P.play.tilt, 45);
    await said(S.unseen, { wave: "351" });
  });

  it("sets up the check case with four layers", async () => {
    renderWithProviders(<MorphoPage />);
    await wings();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(P.play.layers)).toMatch(/^4/));
    await said(S.unseen, { wave: "337" });
  });

  it("previews the drop on the wing, no controls", async () => {
    renderWithProviders(<MorphoPreview paused />);
    expect(await drops()).toHaveLength(2);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
