/**
 * Leonardo's bridge: the page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the bridge from the side and from above,
 * its bend and span, the verdict on wood's friction for twelve sticks and for
 * more, the longest bridge these sticks allow held back until asked, the
 * walker moved along the crossbars, and the check cases' "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LeonardoPage } from "./leonardo-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const L = E.leonardo;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);

async function sideView() {
  return screen.findByRole("group", { name: L.side_view });
}

describe("Leonardo's bridge", () => {
  it("draws the bridge from the side and from above and says why it bends, every equation explained", async () => {
    renderWithProviders(<LeonardoPage />);
    await sideView();
    expect(screen.getByRole("img", { name: L.top_view })).toBeInTheDocument();
    // Twelve sticks 2 m long and 8 cm thick: they rest 1.84 m apart, bend 19.7° a crossbar, span 4.13 m.
    expect(
      screen.getByText(
        fill(L.model.numbers, {
          length: "2.00",
          thickness: "8.0",
          reach: "1.84",
          kink: "19.7",
          sticks: "12",
          span: "4.13",
          radius: "2.73",
        }),
      ),
    ).toBeInTheDocument();
    // Half as thick, half the bend: 9.5°; the banks take 639 N each down, the sideways share left open.
    expect(screen.getByText(fill(L.sweet.thick, { kink: "19.7", half: "9.5" }))).toBeInTheDocument();
    expect(screen.getByText(fill(L.sweet.banks, { left: "639", right: "639" }))).toBeInTheDocument();
    // No sideways figure stated as a result: no thrust tile, no direction.
    expect(screen.queryByText(/Thrust|towards the gap|away from the gap/)).not.toBeInTheDocument();
    expect(screen.getByText(L.model.left_out)).toBeInTheDocument();
    // Five in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(11);
  });

  it("holds on rough dry wood with twelve sticks, slips with fifteen and holds on smooth wood with nine", async () => {
    renderWithProviders(<LeonardoPage />);
    await sideView();
    expect(screen.getByText(fill(L.play.rough, { grip: "0.41", low: "0.25" }))).toBeInTheDocument();
    setSlider(L.play.sticks, "15");
    expect(await screen.findByText(fill(L.play.slips, { grip: "0.68", high: "0.62" }))).toBeInTheDocument();
    setSlider(L.play.sticks, "9");
    expect(await screen.findByText(fill(L.play.smooth, { grip: "0.22" }))).toBeInTheDocument();
  });

  it("holds back how far these sticks go until asked: twelve sticks and 4.13 m, a half circle 24 and 5.45 m", async () => {
    renderWithProviders(<LeonardoPage />);
    await sideView();
    const limit = fill(L.play.limit, { sticks: "12", span: "4.13", most: "24", widest: "5.45" });
    expect(screen.queryByText(limit)).not.toBeInTheDocument();
    showAnswer();
    expect(screen.getByText(limit)).toBeInTheDocument();
    expect(screen.getByText(L.play.caption)).toBeInTheDocument();
  });

  it("moves the walker along the bridge with the arrow keys, and the verdict follows", async () => {
    renderWithProviders(<LeonardoPage />);
    await sideView();
    const walker = screen.getByRole("slider", { name: L.play.walker_place });
    expect(walker.getAttribute("aria-valuenow")).toBe("0");
    act(() => fireEvent.keyDown(walker, { key: "ArrowRight", shiftKey: true }));
    await waitFor(() => expect(walker.getAttribute("aria-valuenow")).toBe("10"));
    for (let i = 0; i < 2; i++) act(() => fireEvent.keyDown(walker, { key: "ArrowRight", shiftKey: true }));
    await waitFor(() => expect(walker.getAttribute("aria-valuenow")).toBe("30"));
    expect(walker.getAttribute("aria-valuetext")).toBe(fill(L.play.walker_value, { m: "0.62" }));
    expect(screen.getByText(/needs a coefficient of friction of 0\.4\d/)).toBeInTheDocument();
  });

  it("weighs the sticks or leaves them weightless", async () => {
    renderWithProviders(<LeonardoPage />);
    await sideView();
    expect(screen.getByText("60.3")).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("radio", { name: L.play.weights.without })));
    await waitFor(() => expect(screen.queryByText("60.3")).not.toBeInTheDocument());
  });

  it("sets up the school kit from its check case: fifteen sticks of 24 cm, 7.5 mm thick", async () => {
    renderWithProviders(<LeonardoPage />);
    await sideView();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(L.play.length)).toContain("0.24"));
    expect(sliderText(L.play.thickness)).toContain("0.75");
    expect(sliderText(L.play.sticks)).toContain("15");
  });
});
