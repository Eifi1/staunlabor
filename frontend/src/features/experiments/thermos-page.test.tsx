/**
 * The page of the thermos flask against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the views, every equation explained; the vacuum and the silver taken away
 * one by one, and with them the way most of the heat takes; cold water, into which it flows; a drink as
 * warm as the room; the check cases' "Set it up"; the clock, which runs; and the preview.
 *
 * The page opens paused, six hours after the filling.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ThermosPage, ThermosPreview } from "./thermos-page";
import { useTried } from "./tried";

const F = E.thermos;
const STATUS = F.play.status;
const click = (name: string | RegExp) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const turn = (name: string) => act(() => fireEvent.click(screen.getByRole("switch", { name })));
const scene = () => screen.findByRole("img", { name: F.view_scene });
/** One of the page's status lines is this one, whatever its share. */
const says = (line: string) =>
  waitFor(() => {
    const [before] = line.split("{{share}}");
    const lines = screen.getAllByRole("status").map((status) => status.textContent ?? "");
    expect(lines.some((text) => text.startsWith(before))).toBe(true);
  });
/** The drawing's clock and temperature. */
const reads = (text: string) => waitFor(() => expect(screen.getByText(text)).toBeInTheDocument());

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the thermos flask", () => {
  it("draws the flask and the emptying gap, every equation explained, the tea at 80 °C after six hours", async () => {
    renderWithProviders(<ThermosPage />);
    await scene();
    expect(screen.getByRole("img", { name: F.view_trick })).toBeInTheDocument();
    // Three in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await reads("6.0 h: 79.9 °C");
    await says(STATUS.out.neck);
  });

  it("lets the heat out by the way that was opened", async () => {
    renderWithProviders(<ThermosPage />);
    await scene();
    turn(F.play.silvered);
    await reads("6.0 h: 40.2 °C");
    await says(STATUS.out.radiation);
    turn(F.play.silvered);
    turn(F.play.empty);
    await reads("6.0 h: 42.7 °C");
    await says(STATUS.out.gas);
    turn(F.play.silvered);
    await reads("6.0 h: 33.2 °C");
  });

  it("keeps water cold as it keeps tea hot, and tells when nothing flows", async () => {
    renderWithProviders(<ThermosPage />);
    await scene();
    click(F.play.pour_cold);
    await reads("6.0 h: 7.1 °C");
    await says(STATUS.in.neck);
    expect(screen.getByRole("button", { name: F.play.pour_hot })).toBeInTheDocument();
    setSlider(F.play.drink, "20");
    await says(STATUS.same);
  });

  it("sets up its check cases", async () => {
    renderWithProviders(<ThermosPage />);
    await scene();
    const buttons = () => screen.getAllByRole("button", { name: E.checks.set_up });
    expect(buttons()).toHaveLength(6);
    act(() => fireEvent.click(buttons()[1]));
    await reads("6.0 h: 40.2 °C");
    act(() => fireEvent.click(buttons()[4]));
    await waitFor(() => expect(sliderText(F.play.drink)).toMatch(/^4\b/));
    await reads("6.0 h: 7.1 °C");
    act(() => fireEvent.click(buttons()[5]));
    await reads("6.0 h: 79.9 °C");
  });

  it("runs the clock on", async () => {
    renderWithProviders(<ThermosPage />);
    const before = (await scene()).innerHTML;
    // The page opens six hours into the day, so its Run says Continue.
    click(/^(Run|Continue)$/);
    await waitFor(async () => expect((await scene()).innerHTML).not.toBe(before), { timeout: 60_000 });
  }, 180_000);

  it("previews the day without a button", async () => {
    renderWithProviders(<ThermosPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
