/**
 * The slanting mortar lines' page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the wall and its mortar line up
 * close, filtered, every equation explained; the model's tilt held until the
 * wall is changed or the reader asks; white mortar and stripes leaving the
 * lines straight, wide mortar turning them round; and the check cases' "Set
 * it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TilesPage } from "./tiles-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const T = E.tiles;

/** A figure tile's text, found by its label: the label and the number beside it. */
function tile(label: string): string {
  let node: HTMLElement | null = screen.getByText(label);
  while (node && !/\d/.test(node.textContent ?? "")) node = node.parentElement;
  return node?.textContent ?? "";
}

/** A status line with its tilt filled in, as the page writes it. */
const status = (key: keyof typeof T.status, tilt = "") => T.status[key].replace("{{tilt}}", tilt);

const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(5);
  fireEvent.click(buttons[index]);
};

describe("the slanting mortar lines", () => {
  it("shows the wall and its framed mortar line up close and filtered, every equation explained", async () => {
    renderWithProviders(<TilesPage />);
    expect(await screen.findByRole("img", { name: T.view_wall })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_filtered })).toBeInTheDocument();
    // The page's numbers, in the model's words; the trick's and the computation's.
    expect(screen.getByText(T.model.numbers)).toBeInTheDocument();
    expect(screen.getByText(T.sweet.offset)).toBeInTheDocument();
    expect(screen.getByText(T.computed.grid)).toBeInTheDocument();
    // Four in the model, two in the computation, five check cases.
    expect(legends()).toHaveLength(11);
    // A case held to a measurement with a wide tolerance says how far off and
    // what is allowed, without the tick (2026-12-14): wide mortar, 7.32′ against "about 10′".
    expect(await screen.findByText(/^off by 2\d % · allowed 33 %$/)).toBeInTheDocument();
  });

  it("holds back the model's tilt until asked, then says the framed line rises 1.09° in wedges of 2.19°", async () => {
    renderWithProviders(<TilesPage />);
    await screen.findByRole("img", { name: T.view_wall });
    expect(screen.queryByText(T.figures.tilt)).not.toBeInTheDocument();
    expect(screen.queryByText(T.chart.hint)).not.toBeInTheDocument();
    showAnswer();
    expect(await screen.findByText(status("rises", "1.09"))).toBeInTheDocument();
    expect(tile(T.figures.tilt)).toMatch(/1\.09/);
    expect(tile(T.figures.wedge)).toMatch(/2\.19/);
    expect(screen.getByText(T.chart.hint)).toBeInTheDocument();
    // The mortar, 4 % of a tile, on Gregory and Heard's wall.
    expect(tile(T.figures.arcmin)).toMatch(/5\.2/);
  });

  it("white mortar lets the answer out and leaves the lines all but straight", async () => {
    renderWithProviders(<TilesPage />);
    await screen.findByRole("img", { name: T.view_wall });
    setSlider(T.play.grey, "100");
    expect(await screen.findByText(status("straight"))).toBeInTheDocument();
    expect(tile(T.figures.tilt)).toMatch(/0\.01/);
  });

  it("stripes have no tilt, and wide mortar turns it round", async () => {
    renderWithProviders(<TilesPage />);
    await screen.findByRole("img", { name: T.view_wall });
    setSlider(T.play.offset, "0");
    expect(await screen.findByText(status("straight"))).toBeInTheDocument();
    expect(tile(T.figures.tilt)).toMatch(/0\.00/);
    setSlider(T.play.offset, "0.5");
    setSlider(T.change.mortar, "10");
    expect(await screen.findByText(status("falls", "2.69"))).toBeInTheDocument();
  });

  it("shows the mortar line as it is at the switch", async () => {
    renderWithProviders(<TilesPage />);
    await screen.findByRole("img", { name: T.view_wall });
    fireEvent.click(screen.getByRole("switch", { name: T.play.filtered }));
    expect(await screen.findByRole("img", { name: T.view_close })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: T.view_filtered })).not.toBeInTheDocument();
  });

  it("sets up the check cases: black mortar, and mortar 6 % of a tile wide", async () => {
    renderWithProviders(<TilesPage />);
    await screen.findByRole("img", { name: T.view_wall });
    await setUp(2);
    await waitFor(() => expect(sliderText(T.play.grey)).toMatch(/^0\b/));
    expect(screen.getByText(status("straight"))).toBeInTheDocument();
    await setUp(4);
    await waitFor(() => expect(sliderText(T.change.mortar)).toMatch(/^6\.0\b/));
    expect(screen.getByText(status("falls", "0.44"))).toBeInTheDocument();
  });
});
