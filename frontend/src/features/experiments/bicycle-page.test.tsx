/**
 * The bicycle that steers itself, against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the bicycle and every equation
 * explained, the answer held until asked, the reference bicycle steering
 * itself at the page's 5 m/s and falling at 2, its band gone without the
 * wheels' spin, the skate bicycle's band from 2.84 m/s, a push, and the check
 * cases' "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BicyclePage } from "./bicycle-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const B = E.bicycle;

/** A figure tile's text, found by its label: the label and the number beside it. */
function tile(label: string): string {
  let node: HTMLElement | null = screen.getByText(label);
  while (node && !/\d/.test(node.textContent ?? "")) node = node.parentElement;
  return node?.textContent ?? "";
}

const verdict = (template: string, speed: string) => template.replace("{{speed}}", speed);
const band = (words: string) => B.change.band.replace("{{band}}", words);
const between = (from: string, to: string) => B.band.between.replace("{{from}}", from).replace("{{to}}", to);

describe("the bicycle that steers itself", () => {
  it("shows the bicycle from behind and to one side, every equation explained", async () => {
    renderWithProviders(<BicyclePage />);
    expect(await screen.findByRole("img", { name: B.view })).toBeInTheDocument();
    expect(screen.getByText(B.model.modes)).toBeInTheDocument();
    expect(screen.getByText(B.trick.intro)).toBeInTheDocument();
    expect(screen.getByText(B.at.here)).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
  });

  it("holds back the verdict and the band until asked, then steers itself at 5 m/s between 4.29 and 6.02", async () => {
    renderWithProviders(<BicyclePage />);
    await screen.findByRole("img", { name: B.view });
    expect(screen.queryByText(verdict(B.verdict.steers, "5.0"))).not.toBeInTheDocument();
    showAnswer();
    expect(await screen.findByText(verdict(B.verdict.steers, "5.0"))).toBeInTheDocument();
    expect(tile(B.figures.from)).toMatch(/4\.29/);
    expect(tile(B.figures.to)).toMatch(/6\.02/);
    // The slowest motion, the capsize, gone to 1/e in 3.10 s.
    expect(tile(B.figures.time)).toMatch(/3\.10/);
    expect(screen.getByText(band(between("4.29", "6.02")))).toBeInTheDocument();
  });

  it("falls too slow and topples too fast", async () => {
    renderWithProviders(<BicyclePage />);
    await screen.findByRole("img", { name: B.view });
    showAnswer();
    setSlider(B.play.speed, "2");
    expect(await screen.findByText(verdict(B.verdict.falls, "2.0"))).toBeInTheDocument();
    setSlider(B.play.speed, "7");
    expect(await screen.findByText(verdict(B.verdict.topples, "7.0"))).toBeInTheDocument();
    // Growing e-fold in 9.74 s there.
    expect(tile(B.figures.time)).toMatch(/9\.74/);
  });

  it("loses its whole band without the wheels' spin, and keeps a narrow one without trail", async () => {
    renderWithProviders(<BicyclePage />);
    await screen.findByRole("img", { name: B.view });
    fireEvent.click(screen.getByRole("switch", { name: B.change.spin }));
    expect(await screen.findByText(band(B.band.none))).toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch", { name: B.change.spin }));
    setSlider(B.change.trail, "0");
    expect(await screen.findByText(band(between("2.93", "3.13")))).toBeInTheDocument();
  });

  it("steers the skate bicycle, without spin or trail, from 2.84 m/s on", async () => {
    renderWithProviders(<BicyclePage />);
    await screen.findByRole("img", { name: B.view });
    fireEvent.click(screen.getByRole("radio", { name: B.bikes.skate }));
    expect(await screen.findByText(band(B.band.from.replace("{{from}}", "2.84")))).toBeInTheDocument();
  });

  it("leans and steers on a push", async () => {
    renderWithProviders(<BicyclePage />);
    await screen.findByRole("img", { name: B.view });
    expect(screen.getByText(B.play.ready)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: B.play.push }));
    expect(await screen.findByText(B.play.rolling)).toBeInTheDocument();
  });

  it("sets up the check cases: the skate bicycle at 3.5 m/s", async () => {
    renderWithProviders(<BicyclePage />);
    await screen.findByRole("img", { name: B.view });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[5]);
    await waitFor(() => expect(screen.getByRole("radio", { name: B.bikes.skate })).toBeChecked());
    expect(sliderText(B.play.speed)).toMatch(/^3\.5\b/);
    expect(screen.getByText(B.play.rolling)).toBeInTheDocument();
  });
});
