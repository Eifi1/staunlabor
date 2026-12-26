/**
 * The page of the submarine that does not hold its depth against the engine's defaults (`src/test/experiments.ts`): the drawings,
 * every equation explained; the boat ready, too heavy, too light and in balance; let go, sinking to the end; the three boats; the
 * pump that needs its time; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SubmarinePage, SubmarinePreview } from "./submarine-page";
import { useTried } from "./tried";

const X = E.submarine;
const S = X.play.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (text: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text));
/** The kit's stat tiles have status regions of their own: the page's line is found among them by its text. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""));
const says = (text: string) => waitFor(() => expect(lines()).toContain(text));
const scene = () => screen.findByRole("img", { name: X.view_sea });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

const READY = `${fill(S.ready, { depth: "51.0" })} ${fill(S.heavy, { kg: "31" })}`;

/** The frames are taken by hand: each lets 50 ms pass, three seconds in the sea. */
function frames() {
  let now = 0;
  let waiting: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => waiting.push(call));
  vi.stubGlobal("cancelAnimationFrame", () => {});
  return (count: number) => {
    for (let k = 0; k < count; k += 1) {
      const calls = waiting;
      waiting = [];
      now += 50;
      act(() => calls.forEach((call) => call(now)));
    }
  };
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});
afterEach(() => vi.unstubAllGlobals());

describe("the submarine that does not hold its depth", () => {
  it("opens a metre too deep, the drawings there and every equation explained", async () => {
    renderWithProviders(<SubmarinePage />);
    expect(await scene()).toBeInTheDocument();
    // The balance chart of the play and the one of the trick.
    expect(screen.getAllByRole("img", { name: X.chart.view })).toHaveLength(2);
    // Two in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(10);
    await says(READY);
  });

  it("says how the boat lies before it is let go: too light above, even with the tank set to it", async () => {
    renderWithProviders(<SubmarinePage />);
    await scene();
    setSlider(X.play.offset, "-2");
    await says(`${fill(S.ready, { depth: "48.0" })} ${fill(S.light, { kg: "62" })}`);
    setSlider(X.play.offset, "0");
    await says(`${fill(S.ready, { depth: "50.0" })} ${plain(S.even)}`);
    setSlider(X.play.ballast, "500");
    await says(`${fill(S.ready, { depth: "50.0" })} ${fill(S.heavy, { kg: "500" })}`);
  });

  it("sinks to 90 m when it is let go and nobody pumps", async () => {
    renderWithProviders(<SubmarinePage />);
    await scene();
    const pass = frames();
    press("Start");
    pass(60);
    expect(lines().some((line) => line.includes("sinking at"))).toBe(true);
    pass(240);
    expect(lines()).toContain(fill(S.bottom, { minutes: "12.2", depth: "90" }));
  }, 60_000);

  it("says that the two hours are over when the boat has kept between the ends", async () => {
    renderWithProviders(<SubmarinePage />);
    await scene();
    press(X.play.boats.rigid);
    setSlider(X.play.offset, "0");
    const pass = frames();
    press("Start");
    // A frame is three seconds in the sea at most: two hours are 2400 of them.
    pass(2450);
    expect(lines()).toContain(fill(S.over, { depth: "50.0" }));
  }, 180_000);

  it("lets the pump have its time once the boat is on its way", async () => {
    renderWithProviders(<SubmarinePage />);
    await scene();
    const pass = frames();
    press("Start");
    pass(5);
    setSlider(X.play.ballast, "-6000");
    pass(5);
    // A quarter of a minute's pumping is some hundred kilograms, not six tonnes.
    const light = lines().find((line) => line.includes("too light"));
    const kg = Number(/it is (\d+) kg too light/.exec(light ?? "")?.[1]);
    expect(kg).toBeGreaterThan(20);
    expect(kg).toBeLessThan(200);
  });

  it("has a rigid hull and a boat above dense water that come back", async () => {
    renderWithProviders(<SubmarinePage />);
    await scene();
    expect(screen.queryByTestId("layer")).not.toBeInTheDocument();
    press(X.play.boats.layered);
    expect(screen.getByTestId("layer")).toBeInTheDocument();
    await says(`${fill(S.ready, { depth: "51.0" })} ${fill(S.light, { kg: "91" })}`);
    press(X.play.boats.rigid);
    expect(screen.queryByTestId("layer")).not.toBeInTheDocument();
    await says(`${fill(S.ready, { depth: "51.0" })} ${fill(S.light, { kg: "8" })}`);
    press(X.play.boats.steel);
    await says(READY);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<SubmarinePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await says(`${fill(S.ready, { depth: "50.0" })} ${fill(S.heavy, { kg: "5,443" })}`);
    act(() => fireEvent.click(buttons[5]));
    await says(READY);
  });

  it("previews the boat, no controls", async () => {
    renderWithProviders(<SubmarinePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("boat")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
