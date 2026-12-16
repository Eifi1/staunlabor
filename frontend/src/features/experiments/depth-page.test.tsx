/**
 * The depth amplifier's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the scene from above and as the brain
 * builds it, every equation explained; the page starting without the mirrors,
 * the world as it is and nothing held; the button that puts the mirrors on,
 * the house a toy 26 cm tall, 4.3 m away; the church tower solid against the
 * horizon only through the mirrors; and the check cases' "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DepthPage } from "./depth-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const D = E.depth;

/** A sentence with its placeholders filled in, as the page writes it. */
function fill(sentence: string, values: Record<string, string>): string {
  return Object.entries(values).reduce((s, [key, value]) => s.replace(`{{${key}}}`, value), sentence);
}

/** A figure tile's text, found by its label: the label and the number beside
 *  it (the scale's label has a digit of its own, "1 :"). */
function tile(label: string): string {
  let node: HTMLElement | null = screen.getByText(label);
  while (node && (node.textContent ?? "").trim() === label.trim()) node = node.parentElement;
  return node?.textContent ?? "";
}

const look = (kind: keyof typeof D.kinds) =>
  fireEvent.click(
    within(screen.getByRole("radiogroup", { name: D.play.thing })).getByRole("radio", { name: D.kinds[kind] }),
  );

const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  fireEvent.click(buttons[index]);
};

describe("eyes three metres apart", () => {
  it("shows the scene from above and as the brain builds it, every equation explained", async () => {
    renderWithProviders(<DepthPage />);
    expect(await screen.findByRole("img", { name: D.view_plan })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: D.view_seen })).toBeInTheDocument();
    expect(screen.getByText(D.model.numbers)).toBeInTheDocument();
    expect(screen.getByText(D.sweet.far)).toBeInTheDocument();
    expect(screen.getByText(D.computed.left_out)).toBeInTheDocument();
    // Six in the model, six check cases.
    expect(legends()).toHaveLength(12);
  });

  it("starts without the mirrors: the world as it is, nothing held", async () => {
    renderWithProviders(<DepthPage />);
    await screen.findByRole("img", { name: D.view_plan });
    expect(screen.queryByRole("button", { name: E.frame.show })).not.toBeInTheDocument();
    expect(
      screen.getByText(fill(D.status.alone, { thing: D.the.house, distance: "200 m", height: "12 m" })),
    ).toBeInTheDocument();
    expect(screen.getByText(D.depth.alone_yes)).toBeInTheDocument();
    expect(tile(D.figures.scale)).toMatch(/1\.0/);
    expect(tile(D.figures.eyes_angle)).toMatch(/67\.0/);
    expect(tile(D.figures.eyes_reach)).toMatch(/447/);
    expect(sliderText(D.play.base)).toMatch(/^0\.065\b/);
  });

  it("puts the mirrors on with a button: the house a toy 26 cm tall, 4.3 m away", async () => {
    renderWithProviders(<DepthPage />);
    await screen.findByRole("img", { name: D.view_plan });
    fireEvent.click(screen.getByRole("button", { name: D.play.mirrors_on }));
    const model = fill(D.status.model, {
      thing: D.the.house,
      seen_distance: "4.3 m",
      seen_height: "0.26 m",
      scale: "46",
    });
    expect(await screen.findByText(model)).toBeInTheDocument();
    expect(screen.getByText(D.depth.both)).toBeInTheDocument();
    expect(tile(D.figures.scale)).toMatch(/46\.2/);
    expect(tile(D.figures.seen_height)).toMatch(/0\.26/);
    expect(tile(D.figures.angle)).toMatch(/3,?094/);
    expect(tile(D.figures.reach)).toMatch(/20,?626/);
    expect(sliderText(D.play.base)).toMatch(/^3\.000\b/);
    fireEvent.click(screen.getByRole("button", { name: D.play.mirrors_off }));
    expect(await screen.findByText(D.depth.alone_yes)).toBeInTheDocument();
  });

  it("brings the church tower out of the horizon only through the mirrors", async () => {
    renderWithProviders(<DepthPage />);
    await screen.findByRole("img", { name: D.view_plan });
    look("tower");
    expect(await screen.findByText(D.depth.alone_no)).toBeInTheDocument();
    expect(tile(D.figures.eyes_angle)).toMatch(/16\.8/);
    // The narrowest mirrors at which the tower stands out: 11.6 cm.
    expect(tile(D.figures.from_base)).toMatch(/0\.116/);
    fireEvent.click(screen.getByRole("button", { name: D.play.mirrors_on }));
    expect(await screen.findByText(D.depth.mirrors)).toBeInTheDocument();
    expect(tile(D.figures.seen_height)).toMatch(/1\.30/);
  });

  it("sets up the check cases: the peg 6 m away with the eyes alone, and the mountain through the mirrors", async () => {
    renderWithProviders(<DepthPage />);
    await screen.findByRole("img", { name: D.view_plan });
    await setUp(1);
    await waitFor(() =>
      expect(
        screen.getByText(fill(D.status.alone, { thing: D.the.post, distance: "6.0 m", height: "1.2 m" })),
      ).toBeInTheDocument(),
    );
    expect(tile(D.figures.eyes_step)).toMatch(/0\.08/);
    await setUp(3);
    await waitFor(() => expect(screen.getByText(D.depth.mirrors)).toBeInTheDocument());
    expect(sliderText(D.play.base)).toMatch(/^3\.000\b/);
    expect(tile(D.figures.reach)).toMatch(/20,?626/);
  });
});
