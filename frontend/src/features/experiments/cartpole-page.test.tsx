/**
 * The inverted pendulum, against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the cart and every equation explained,
 * the limits held until asked, the verdict for the sliders' setting (one link
 * holds at the page's controller, three fall 50 ms late), the swing-up and the
 * controller switched off, and the check cases' "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CartPolePage } from "./cartpole-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const C = E.cartpole;

/** A figure tile's text, found by its label: the label and the number beside it. */
function tile(label: string): string {
  let node: HTMLElement | null = screen.getByText(label);
  while (node && !/\d/.test(node.textContent ?? "")) node = node.parentElement;
  return node?.textContent ?? "";
}

describe("the inverted pendulum", () => {
  it("shows the cart and its links, every equation explained", async () => {
    renderWithProviders(<CartPolePage />);
    expect(await screen.findByRole("img", { name: C.view })).toBeInTheDocument();
    expect(screen.getByText(C.model.poles)).toBeInTheDocument();
    expect(screen.getByText(C.trick.intro)).toBeInTheDocument();
    expect(screen.getByText(C.at.here)).toBeInTheDocument();
    // Eight in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(16);
  });

  it("holds the controller's limits back until asked, then shows them and the map", async () => {
    renderWithProviders(<CartPolePage />);
    await screen.findByRole("img", { name: C.view });
    expect(screen.queryByText(C.map.caption)).not.toBeInTheDocument();
    showAnswer();
    expect(await screen.findByText(C.map.caption)).toBeInTheDocument();
    // One link at 100 Hz: two samples a second suffice, and the slider's 200 ms of latency.
    await waitFor(() => expect(tile(C.figures.least)).toMatch(/2\.0/));
    expect(tile(C.figures.most)).toMatch(/200/);
  });

  it("holds one link at the page's controller and lets three fall 50 ms late", async () => {
    renderWithProviders(<CartPolePage />);
    await screen.findByRole("img", { name: C.view });
    expect(screen.getByText(C.status.holding)).toBeInTheDocument();
    expect(await screen.findByText(C.verdict.holds)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: C.links["3"] }));
    setSlider(C.play.latency, "50");
    expect(await screen.findByText(C.verdict.falls)).toBeInTheDocument();
  });

  it("swings the links up and lets them fall with the controller off", async () => {
    renderWithProviders(<CartPolePage />);
    await screen.findByRole("img", { name: C.view });
    fireEvent.click(screen.getByRole("button", { name: C.play.swing }));
    expect(await screen.findByText(C.status.swinging)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: C.play.off }));
    expect(await screen.findByText(C.status.off)).toBeInTheDocument();
  });

  it("sets up the check cases: three links swinging up", async () => {
    renderWithProviders(<CartPolePage />);
    await screen.findByRole("img", { name: C.view });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[5]);
    await waitFor(() => expect(screen.getByRole("radio", { name: C.links["3"] })).toBeChecked());
    expect(screen.getByText(C.status.swinging)).toBeInTheDocument();
    fireEvent.click(buttons[2]);
    await waitFor(() => expect(sliderText(C.play.rate)).toMatch(/^10\b/));
  });
});
