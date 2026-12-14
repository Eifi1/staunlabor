/**
 * The dancing hose, against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the hose and every equation explained, the
 * answer held until asked, a little water calming the hose and a lot letting
 * it whip from 95 L/min, gravity and length moving where, a nudge, and the
 * check cases' "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HosePage } from "./hose-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const H = E.hose;

/** A figure tile's text, found by its label (the first: the diagram names u_cr too): the label and its number. */
function tile(label: string): string {
  let node: HTMLElement | null = screen.getAllByText(label)[0];
  while (node && !/\d/.test(node.textContent ?? "")) node = node.parentElement;
  return node?.textContent ?? "";
}

const verdict = (template: string, flow: string) => template.replace("{{flow}}", flow);
const whipsFrom = (flow: string) => H.change.whips_from.replace("{{flow}}", flow);

describe("the dancing hose", () => {
  it("shows the hose over the pond, every equation explained", async () => {
    renderWithProviders(<HosePage />);
    expect(await screen.findByRole("img", { name: H.view })).toBeInTheDocument();
    expect(screen.getByText(H.model.found)).toBeInTheDocument();
    expect(screen.getByText(H.trick.follower)).toBeInTheDocument();
    expect(screen.getByText(H.at.here)).toBeInTheDocument();
    // Four in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
  });

  it("holds back where it whips until asked, then shows it calm at 40 L/min and whipping from 95", async () => {
    renderWithProviders(<HosePage />);
    await screen.findByRole("img", { name: H.view });
    expect(screen.queryByText(verdict(H.verdict.settles, "40"))).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: H.argand.label })).not.toBeInTheDocument();
    showAnswer();
    expect(await screen.findByText(verdict(H.verdict.settles, "40"))).toBeInTheDocument();
    expect(tile(H.figures.critical)).toMatch(/95/);
    expect(tile(H.figures.hz)).toMatch(/3\.66/);
    expect(tile("u_cr")).toMatch(/14\.04/);
    expect(screen.getByRole("img", { name: H.argand.label })).toBeInTheDocument();
    setSlider(H.play.flow, "120");
    expect(await screen.findByText(verdict(H.verdict.whips, "120"))).toBeInTheDocument();
    expect(screen.getByText(H.play.whips)).toBeInTheDocument();
    setSlider(H.play.flow, "0");
    expect(await screen.findByText(H.verdict.sways)).toBeInTheDocument();
  });

  it("shows the water's speed, u and the push at the end", async () => {
    renderWithProviders(<HosePage />);
    await screen.findByRole("img", { name: H.view });
    setSlider(H.play.flow, "95");
    expect(tile(H.figures.speed)).toMatch(/7\.87/);
    expect(tile(H.figures.push)).toMatch(/12\.5/);
  });

  it("whips earlier without gravity and later when shorter", async () => {
    renderWithProviders(<HosePage />);
    await screen.findByRole("img", { name: H.view });
    expect(screen.getByText(whipsFrom("95"))).toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch", { name: H.change.gravity }));
    expect(await screen.findByText(whipsFrom("67"))).toBeInTheDocument();
    expect(screen.getByText(H.play.caption_flat)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch", { name: H.change.gravity }));
    setSlider(H.change.length, "0.5");
    expect(await screen.findByText(whipsFrom("139"))).toBeInTheDocument();
  });

  it("hangs still when held, and swings again on a nudge", async () => {
    renderWithProviders(<HosePage />);
    await screen.findByRole("img", { name: H.view });
    fireEvent.click(screen.getByRole("button", { name: H.play.still }));
    expect(await screen.findByText(H.play.hangs)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: H.play.nudge }));
    expect(await screen.findByText(H.play.settles)).toBeInTheDocument();
  });

  it("sets up the check cases: the hose 71 cm long at 110 L/min", async () => {
    renderWithProviders(<HosePage />);
    await screen.findByRole("img", { name: H.view });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[4]);
    await waitFor(() => expect(sliderText(H.play.flow)).toMatch(/^110\b/));
    expect(sliderText(H.change.length)).toMatch(/^0\.71\b/);
  });
});
