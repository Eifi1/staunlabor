/**
 * The stroboscope's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the wheel creeping backwards as it
 * starts, standing still at a rate it lists, the marked spoke going round,
 * the true turn above twice the spokes' rate, and the check cases' "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StrobePage } from "./strobe-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const status = (key: keyof typeof E.strobe.status, rpm = "") => E.strobe.status[key].replace("{{rpm}}", rpm);
const pick = (group: string, hz: string) =>
  fireEvent.click(within(screen.getByRole("group", { name: group })).getByRole("button", { name: `${hz} Hz` }));

const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  fireEvent.click(buttons[index]);
};

describe("the stroboscope", () => {
  it("starts with the spokes creeping backwards at 5 turns a minute, every equation explained", async () => {
    renderWithProviders(<StrobePage />);
    expect(await screen.findByRole("img", { name: E.strobe.view })).toBeInTheDocument();
    expect(screen.getByText(status("spokes_backwards", "5.0"))).toBeInTheDocument();
    expect(screen.getByRole("img", { name: E.strobe.sweet.strip })).toBeInTheDocument();
    // Four in the model, six check cases.
    expect(legends()).toHaveLength(10);
  });

  it("stands still at a rate it lists, while the marked spoke goes round at the wheel's own 300", async () => {
    renderWithProviders(<StrobePage />);
    await screen.findByRole("img", { name: E.strobe.view });
    const listed = within(screen.getByRole("group", { name: E.strobe.play.still_at })).getAllByRole("button");
    expect(listed.map((b) => b.textContent)).toEqual(["30 Hz", "15 Hz", "10 Hz", "7.5 Hz"]);
    pick(E.strobe.play.still_at, "30");
    expect(await screen.findByText(status("spokes_still"))).toBeInTheDocument();
    await waitFor(() => expect(sliderText(E.strobe.play.flash)).toMatch(/^30\.0\b/));
    fireEvent.click(screen.getByRole("switch", { name: E.strobe.play.mark }));
    expect(await screen.findByText(status("mark_forwards", "300.0"))).toBeInTheDocument();
    // The mark stands only once a turn, at 5 flashes a second.
    pick(E.strobe.play.mark_still_at, "5");
    expect(await screen.findByText(status("mark_still"))).toBeInTheDocument();
    expect(screen.getByText(status("spokes_still"))).toBeInTheDocument();
  });

  it("is seen as it is above twice the spokes' rate, undecided at it, and forwards just under a standing rate", async () => {
    renderWithProviders(<StrobePage />);
    await screen.findByRole("img", { name: E.strobe.view });
    setSlider(E.strobe.play.flash, "61");
    expect(await screen.findByText(status("spokes_forwards", "300.0"))).toBeInTheDocument();
    setSlider(E.strobe.play.flash, "60");
    expect(await screen.findByText(status("spokes_undecided"))).toBeInTheDocument();
    setSlider(E.strobe.play.flash, "29.5");
    expect(await screen.findByText(status("spokes_forwards", "5.0"))).toBeInTheDocument();
  });

  it("lists other standing rates for a wheel of four spokes", async () => {
    renderWithProviders(<StrobePage />);
    await screen.findByRole("img", { name: E.strobe.view });
    setSlider(E.strobe.change.spokes, "4");
    await waitFor(() => {
      const listed = within(screen.getByRole("group", { name: E.strobe.play.still_at })).getAllByRole("button");
      expect(listed.map((b) => b.textContent)).toEqual(["20 Hz", "10 Hz", "6.667 Hz", "5 Hz"]);
    });
  });

  it("sets up the object under 61 flashes and the film's wheel with its spoke marked", async () => {
    renderWithProviders(<StrobePage />);
    await screen.findByRole("img", { name: E.strobe.view });
    await setUp(1);
    // Backwards once a second: 60 turns a minute.
    expect(await screen.findByText(status("spokes_backwards", "60.0"))).toBeInTheDocument();
    expect(sliderText(E.strobe.play.flash)).toMatch(/^61\.0\b/);
    expect(sliderText(E.strobe.change.spokes)).toMatch(/^1\b/);
    await setUp(4);
    await waitFor(() => expect(screen.getByRole("switch", { name: E.strobe.play.mark })).toBeChecked());
    expect(await screen.findByText(status("spokes_still"))).toBeInTheDocument();
    expect(screen.getByText(status("mark_forwards", "120.0"))).toBeInTheDocument();
    expect(sliderText(E.strobe.change.spokes)).toMatch(/^12\b/);
  });
});
