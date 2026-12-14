/**
 * Galileo's bells' page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the track, the chart, the table and
 * the trick's triangles; six bells evenly spaced ringing faster and faster,
 * and spaced for an even beat, every 0.67 s, their gaps the odd numbers; seven
 * bells; a bell slid along the track by a finger; the answer held back until
 * the ball has rung an even beat; the check cases' "Set it up"; the sound off
 * until asked; and the preview.
 */
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RampPage, RampPreview } from "./ramp-page";
import { useTried } from "./tried";
import { bellHz } from "./simulate/ramp";

const R = E.ramp;

const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play card's line under the track: the beat the bells ring. */
const status = () => screen.getAllByRole("status").find((element) => element.closest(".side-views"))?.textContent;
const track = (count: number) => fill(R.view_track, { count: String(count) });
/** The table's rows, each bell's cells as the screen shows them. */
const rows = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.querySelectorAll("td")].map((cell) => cell.textContent));

const frames = async (ms: number) => {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
};

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("Galileo's bells", () => {
  it("draws the track, the chart, the bells' table and the trick, every equation explained", async () => {
    renderWithProviders(<RampPage />);
    expect(await screen.findByRole("group", { name: track(6) })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: R.view_odd })).toBeInTheDocument();
    // Seven in what happens, one in how it is computed, one for each of the six check cases.
    expect(legends()).toHaveLength(14);
    expect(screen.getByText(R.model.intro)).toBeInTheDocument();
    expect(screen.getByText(R.sweet.galileo)).toBeInTheDocument();
  });

  it("rings six bells evenly spaced faster and faster, from 1.65 s down to 0.35 s", async () => {
    renderWithProviders(<RampPage />);
    await screen.findByRole("group", { name: track(6) });
    expect(status()).toBe(fill(R.play.status.uneven, { shortest: "0.35", longest: "1.65" }));
    expect(rows().map((row) => row[1])).toEqual(["33.3", "66.7", "100.0", "133.3", "166.7", "200.0"]);
    expect(rows().map((row) => row[4])).toEqual(["1.65", "0.68", "0.52", "0.44", "0.39", "0.35"]);
  });

  it("spaced for an even beat, rings every 0.67 s, the gaps growing as the odd numbers", async () => {
    renderWithProviders(<RampPage />);
    await screen.findByRole("group", { name: track(6) });
    fireEvent.click(screen.getByRole("button", { name: R.play.even }));
    await waitFor(() => expect(status()).toBe(fill(R.play.status.even, { beat: "0.67" })));
    expect(rows().map((row) => row[1])).toEqual(["5.6", "22.2", "50.0", "88.9", "138.9", "200.0"]);
    expect(rows().map((row) => row[3])).toEqual(["1.0", "3.0", "5.0", "7.0", "9.0", "11.0"]);
    // Steeper, the beat is faster, and the places stay.
    fireEvent.change(screen.getByRole("slider", { name: R.play.angle }), { target: { value: "8" } });
    await waitFor(() => expect(sliderText(R.play.angle)).toMatch(/^8\.0\b/));
    expect(status()).toMatch(/^An even beat/);
    expect(rows().map((row) => row[1])).toEqual(["5.6", "22.2", "50.0", "88.9", "138.9", "200.0"]);
  });

  it("takes seven bells, evenly spaced, and spaces them for an even beat of 0.58 s", async () => {
    renderWithProviders(<RampPage />);
    await screen.findByRole("group", { name: track(6) });
    fireEvent.click(screen.getByRole("radio", { name: "7" }));
    expect(await screen.findByRole("group", { name: track(7) })).toBeInTheDocument();
    expect(rows()).toHaveLength(7);
    fireEvent.click(screen.getByRole("button", { name: R.play.even }));
    await waitFor(() => expect(status()).toBe(fill(R.play.status.even, { beat: "0.58" })));
    expect(rows()[6][3]).toBe("13.0");
  });

  it("slides a bell along the track where the finger takes it", async () => {
    renderWithProviders(<RampPage />);
    const view = await screen.findByRole("group", { name: track(6) });
    const [, , w, h] = view.getAttribute("viewBox")!.split(" ").map(Number);
    const box = { left: 0, top: 0, width: w, height: h, right: w, bottom: h, x: 0, y: 0 };
    vi.spyOn(view, "getBoundingClientRect").mockReturnValue({ ...box, toJSON: () => ({}) });
    // A quarter down the 2 m track at 2°: x = 26 + 308/4, y = 66 + 77·tan 2°.
    fireEvent.pointerDown(screen.getByTestId("ramp-bell-0"), {
      pointerId: 1,
      clientX: 103,
      clientY: 66 + 77 * Math.tan(Math.PI / 90),
    });
    fireEvent.pointerUp(view, { pointerId: 1 });
    await waitFor(() => expect(rows()[0][1]).toBe("50.0"));
    expect(rows()[1][1]).toBe("66.7");
  });

  it("holds back the answer until the ball has rung an even beat to the foot", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<RampPage />);
    await screen.findByRole("group", { name: track(6) });
    fireEvent.click(screen.getByRole("button", { name: R.play.release }));
    await frames(4500);
    expect(screen.queryByText(R.play.verdict)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: R.play.even }));
    fireEvent.click(screen.getByRole("button", { name: R.play.push }));
    await frames(3000);
    expect(screen.queryByText(R.play.verdict)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: R.play.release }));
    await frames(4500);
    expect(screen.getByText(R.play.verdict)).toBeInTheDocument();
    expect(screen.getByText("0.674")).toBeInTheDocument();
    expect(screen.getByText("11.0", { selector: ":not(td)" })).toBeInTheDocument();
  });

  it("shows the answer when asked: a beat of 0.674 s, the last gap eleven times the first", async () => {
    renderWithProviders(<RampPage />);
    await screen.findByRole("group", { name: track(6) });
    showAnswer();
    expect(await screen.findByText(R.play.verdict)).toBeInTheDocument();
    expect(screen.getByText("0.674")).toBeInTheDocument();
  });

  it("sets up the groove's case and the push's", async () => {
    renderWithProviders(<RampPage />);
    await screen.findByRole("group", { name: track(6) });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[3]);
    await waitFor(() => expect(sliderText(R.change.groove)).toMatch(/^20\b/));
    expect(status()).toMatch(/^An uneven beat/);
    fireEvent.click(buttons[5]);
    await waitFor(() => expect(status()).toMatch(/^An even beat/));
    expect(sliderText(R.change.groove)).toMatch(/^0\b/);
  });

  it("plays a bell's tone only when asked, C6 at the top to D7", async () => {
    renderWithProviders(<RampPage />);
    await screen.findByRole("group", { name: track(6) });
    expect(screen.queryByRole("slider", { name: R.play.volume })).not.toBeInTheDocument();
    expect(screen.getByRole("switch")).not.toBeChecked();
    expect([bellHz(0), bellHz(6)].map((hz) => hz.toFixed(1))).toEqual(["1046.5", "2349.3"]);
  });

  it("previews the ball rolling past the bells, no controls", async () => {
    renderWithProviders(<RampPreview paused />);
    expect(await screen.findByRole("img", { name: track(6) })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
