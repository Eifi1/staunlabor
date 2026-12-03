/**
 * Milk now or later?'s page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the two mugs as poured, the answer
 * held until the ten minutes are up, the milk on the table and a shorter
 * wait, and the check cases' "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CoffeePage } from "./coffee-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const C = E.coffee;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);
const view = (left: string, right: string, time: string) => fill(C.play.view, { left, right, time });
const poured = () => screen.findByRole("img", { name: view("74.4", "90.0", "0.0") });

const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  fireEvent.click(buttons[index]);
};

describe("milk now or later?", () => {
  it("pours the left mug with its milk at 74.4 °C and the right one black at 90 °C, every equation explained", async () => {
    renderWithProviders(<CoffeePage />);
    expect(await poured()).toBeInTheDocument();
    expect(screen.getByText(C.play.ready)).toBeInTheDocument();
    // The answer waits until the ten minutes are up.
    expect(
      screen.queryByText(fill(C.play.verdict_now, { wait: "10", left: "60.6", right: "57.2", gap: "3.4" })),
    ).not.toBeInTheDocument();
    expect(screen.getByText(E.frame.held)).toBeInTheDocument();
    // Five in the model, six check cases.
    expect(legends()).toHaveLength(11);
  });

  it("finds milk at once 3.4 °C warmer when the ten minutes are up", async () => {
    renderWithProviders(<CoffeePage />);
    await poured();
    await setUp(3);
    expect(await screen.findByRole("img", { name: view("60.6", "57.2", "10.0") })).toBeInTheDocument();
    expect(
      screen.getByText(fill(C.play.verdict_now, { wait: "10", left: "60.6", right: "57.2", gap: "3.4" })),
    ).toBeInTheDocument();
    expect(screen.getByText(fill(C.play.done, { wait: "10" }))).toBeInTheDocument();
  });

  it("leaves the mug with the milk from the table still 2.6 °C behind, and turns it on a five-minute wait", async () => {
    renderWithProviders(<CoffeePage />);
    await poured();
    const milk = screen.getByRole("radiogroup", { name: C.play.milk });
    fireEvent.click(within(milk).getByRole("radio", { name: C.play.milks.table }));
    expect(await screen.findByText(fill(C.change.no_turning, { mass: "2.7" }))).toBeInTheDocument();
    expect(screen.getAllByText(/^58\.0/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/^2\.6/).length).toBeGreaterThan(0);
    setSlider(C.change.wait, "5");
    expect(await screen.findByText(fill(C.change.turning, { half: "2.8", black: "19.3" }))).toBeInTheDocument();
  });

  it("sets the turning case up: milk from the table after five minutes, both mugs alike", async () => {
    renderWithProviders(<CoffeePage />);
    await poured();
    await setUp(5);
    await waitFor(() =>
      expect(screen.getByText(fill(C.play.verdict_same, { wait: "5", left: "67.0" }))).toBeInTheDocument(),
    );
    expect(screen.getByRole("img", { name: view("67.0", "67.0", "5.0") })).toBeInTheDocument();
  });

  it("shows the answer at once when asked, and the right mug's milk going in at the pour", async () => {
    renderWithProviders(<CoffeePage />);
    await poured();
    showAnswer();
    expect(
      await screen.findByText(fill(C.play.verdict_now, { wait: "10", left: "60.6", right: "57.2", gap: "3.4" })),
    ).toBeInTheDocument();
    setSlider(C.play.pour, "0");
    expect(await screen.findByText(fill(C.play.verdict_same, { wait: "10", left: "60.6" }))).toBeInTheDocument();
    expect(screen.getByRole("img", { name: view("74.4", "74.4", "0.0") })).toBeInTheDocument();
  });
});
