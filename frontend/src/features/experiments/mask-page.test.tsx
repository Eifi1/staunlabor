/**
 * The hollow face's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the two views and every equation
 * explained, the answer held until the visitor walks or asks, the face turned
 * twice as far as the visitor and the raised face not at all, what
 * perspective adds as the eye steps back, the lamp, and the check cases'
 * "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MaskPage } from "./mask-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const M = E.mask;

/** A figure tile's text, found by its label: the label and the number beside it. */
function tile(label: string): string {
  let node: HTMLElement | null = screen.getByText(label);
  while (node && !/\d/.test(node.textContent ?? "")) node = node.parentElement;
  return node?.textContent ?? "";
}

const choose = (group: string, option: string) =>
  fireEvent.click(within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name: option }));

/** A status line with its angles filled in, as the page writes them. */
const status = (key: keyof typeof M.status, words: Record<string, string>) =>
  Object.entries(words).reduce((text, [name, value]) => text.replace(`{{${name}}}`, value), M.status[key]);

const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(5);
  fireEvent.click(buttons[index]);
};

describe("the hollow face", () => {
  it("shows the mask from above and the picture the visitor sees, every equation explained", async () => {
    renderWithProviders(<MaskPage />);
    expect(await screen.findByRole("img", { name: M.view_plan })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_face })).toBeInTheDocument();
    // The page's numbers, in the model's words; the trick's and the drawing's.
    expect(screen.getByText(M.model.numbers)).toBeInTheDocument();
    expect(screen.getByText(M.sweet.light)).toBeInTheDocument();
    expect(screen.getByText(M.computed.drawing)).toBeInTheDocument();
    // Five in the model, one in the computation, five check cases.
    expect(legends()).toHaveLength(11);
  });

  it("holds back what the face does until the visitor walks, then says it turns twice as far", async () => {
    renderWithProviders(<MaskPage />);
    await screen.findByRole("img", { name: M.view_plan });
    expect(screen.queryByText(M.figures.turn)).not.toBeInTheDocument();
    showAnswer();
    expect(await screen.findByText(M.status.front)).toBeInTheDocument();
    setSlider(M.play.view, "20");
    expect(await screen.findByText(status("hollow", { turn: "40", view: "20", past: "20" }))).toBeInTheDocument();
    expect(tile(M.figures.turn)).toMatch(/40\.0/);
    expect(tile(M.figures.past)).toMatch(/20\.0/);
    expect(tile(M.figures.gap)).toMatch(/3\.1/);
    expect(tile(M.figures.share)).toMatch(/1\.2/);
    expect(tile(M.figures.widest)).toMatch(/43\.4/);
  });

  it("walking itself lets the answer out, and a raised face does not turn at all", async () => {
    renderWithProviders(<MaskPage />);
    await screen.findByRole("img", { name: M.view_plan });
    setSlider(M.play.view, "-15");
    expect(await screen.findByText(status("hollow", { turn: "30", view: "15", past: "15" }))).toBeInTheDocument();
    expect(tile(M.figures.turn)).toMatch(/−30\.0|-30\.0/);
    choose(M.play.side, M.play.sides.raised);
    expect(await screen.findByText(status("raised", { view: "15" }))).toBeInTheDocument();
    expect(tile(M.figures.turn)).toMatch(/0\.0/);
    expect(tile(M.figures.past)).toMatch(/15\.0/);
  });

  it("parts the true pictures less as the eye steps back: a quarter at twice the distance", async () => {
    renderWithProviders(<MaskPage />);
    await screen.findByRole("img", { name: M.view_plan });
    setSlider(M.play.view, "20");
    setSlider(M.change.distance, "4");
    await waitFor(() => expect(sliderText(M.change.distance)).toMatch(/^4\.0\b/));
    expect(tile(M.figures.gap)).toMatch(/0\.8/);
    setSlider(M.change.distance, "1");
    await waitFor(() => expect(tile(M.figures.gap)).toMatch(/12\.5/));
  });

  it("sets up the check cases: the nose at 20°, the arc's end from 1 m, the lamp above", async () => {
    renderWithProviders(<MaskPage />);
    await screen.findByRole("img", { name: M.view_plan });
    await setUp(0);
    await waitFor(() => expect(sliderText(M.play.view)).toMatch(/^20\b/));
    expect(tile(M.figures.turn)).toMatch(/40\.0/);
    await setUp(3);
    await waitFor(() => expect(sliderText(M.play.view)).toMatch(/^35\b/));
    expect(sliderText(M.change.distance)).toMatch(/^1\.0\b/);
    expect(tile(M.figures.turn)).toMatch(/69\.9/);
    await setUp(4);
    await waitFor(() =>
      expect(
        within(screen.getByRole("radiogroup", { name: M.change.light })).getByRole("radio", {
          name: M.change.lights.above,
        }),
      ).toBeChecked(),
    );
  });
});
