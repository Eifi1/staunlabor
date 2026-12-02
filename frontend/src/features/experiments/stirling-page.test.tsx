/**
 * The Stirling engine's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the engine set on hot water starting
 * by itself, the loop's work and Carnot's limit, the plate turned to ice and
 * the flywheel turning round, a hold that the gas undoes, the change card's
 * figures, and the check cases' "Set it up".
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StirlingPage } from "./stirling-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

const S = E.stirling;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);
/** A status sentence whose figure is any number. */
const turning = (text: string) =>
  new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace("\\{\\{rpm\\}\\}", "\\d+")}`);

/** The frames on a fake clock: seconds of turning in no real time. */
const fakeFrames = () => vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
const seconds = (s: number) =>
  act(async () => {
    vi.advanceTimersByTime(s * 1000);
  });

describe("the Stirling engine", () => {
  it("stands on hot water, its loop 37.2 mJ a turn, Carnot's limit 17.0 %, every equation explained", async () => {
    renderWithProviders(<StirlingPage />);
    expect(await screen.findByRole("img", { name: fill(S.view, { plate: "80" }) })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: fill(S.play.loop_view, { work: "37.2" }) })).toBeInTheDocument();
    expect(sliderText(S.play.plate)).toMatch(/^80\b/);
    expect(screen.getAllByText("17.0").length).toBeGreaterThan(0);
    expect(screen.getByText(S.play.warmer, { exact: false })).toBeInTheDocument();
    // Five in the model, two in the computation, five check cases.
    expect(legends()).toHaveLength(12);
  });

  it("starts by itself on hot water and turns clockwise; on ice it stops, and runs anticlockwise once pushed", async () => {
    fakeFrames();
    renderWithProviders(<StirlingPage />);
    await screen.findByRole("img", { name: fill(S.view, { plate: "80" }) });
    expect(screen.getByText(S.play.still, { exact: false })).toBeInTheDocument();
    await seconds(10);
    expect(screen.getByText(turning(S.play.clockwise))).toBeInTheDocument();
    setSlider(S.play.plate, "0");
    expect(screen.getByRole("img", { name: fill(S.play.loop_view, { work: "14.2" }) })).toBeInTheDocument();
    expect(screen.getByText(S.play.colder, { exact: false })).toBeInTheDocument();
    await seconds(20);
    expect(screen.queryByText(turning(S.play.clockwise))).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: S.play.push_anticlockwise }));
    await seconds(10);
    expect(screen.getByText(turning(S.play.anticlockwise))).toBeInTheDocument();
  });

  it("is held still on a plate as warm as the room, and a push dies away", async () => {
    fakeFrames();
    renderWithProviders(<StirlingPage />);
    await screen.findByRole("img", { name: fill(S.view, { plate: "80" }) });
    setSlider(S.play.plate, "20");
    expect(screen.getByText(S.play.same, { exact: false })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: S.play.push_clockwise }));
    await seconds(0.5);
    expect(screen.getByText(turning(S.play.clockwise))).toBeInTheDocument();
    await seconds(60);
    expect(screen.getByText(S.play.still, { exact: false })).toBeInTheDocument();
  });

  it("says where it starts, and that a piston in step with the displacer never runs", async () => {
    renderWithProviders(<StirlingPage />);
    await screen.findByRole("img", { name: fill(S.view, { plate: "80" }) });
    expect(screen.getByText(fill(S.change.starts, { below: "15.4", above: "24.6" }))).toBeInTheDocument();
    expect(
      screen.getByText(fill(S.change.volumes, { displacer: "62.8", piston: "3.2", dead: "7.9" })),
    ).toBeInTheDocument();
    setSlider(S.change.phase, "0");
    expect(await screen.findByText(S.change.never)).toBeInTheDocument();
  });

  it("sets up the check cases: the engine on ice, pushed clockwise, the plate back at the exhibit's", async () => {
    renderWithProviders(<StirlingPage />);
    await screen.findByRole("img", { name: fill(S.view, { plate: "80" }) });
    setSlider(S.change.phase, "60");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    fireEvent.click(buttons[4]);
    await waitFor(() => expect(sliderText(S.play.plate)).toMatch(/^0\b/));
    expect(sliderText(S.change.phase)).toMatch(/^90\b/);
    expect(screen.getByText(turning(S.play.clockwise))).toBeInTheDocument();
    fireEvent.click(buttons[0]);
    await waitFor(() => expect(sliderText(S.play.plate)).toMatch(/^80\b/));
  });
});
