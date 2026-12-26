/**
 * The solar cooker's page against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained;
 * the litre coming to the boil on faked frames and cooling in the shade; a mirror too small, with no number that would claim
 * more than it knows; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SunovenPage, SunovenPreview } from "./sunoven-page";

const X = E.sunoven;
const S = X.play.status;
const NBSP = "\u00a0";
const DISH = `${X.play.dish_m} (m)`;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The kit's stat tiles have status regions of their own, so all of them are read together. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string | RegExp) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("a litre in half an hour of sun", () => {
  it("draws the dish, the warming and the balance, every equation explained", async () => {
    renderWithProviders(<SunovenPage />);
    expect((await scene()).textContent).toContain(`280${NBSP}W`);
    for (const name of [X.view_warming, X.view_balance]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.will, { minutes: "31" }));
    expect(screen.queryByTestId("steam")).not.toBeInTheDocument();
    // Hotter than the figures may name: a word, no number and no dot.
    expect(document.body.textContent).toContain(X.play.hottest_more);
    expect(screen.queryByTestId("meeting")).not.toBeInTheDocument();
  });

  it("brings the litre to the boil, and in the shade it cools", async () => {
    // The frames are taken by hand: each call lets 50 ms pass.
    let now = 0;
    let waiting: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => waiting.push(call));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const pass = (frames: number) => {
      for (let k = 0; k < frames; k += 1) {
        const calls = waiting;
        waiting = [];
        now += 50;
        act(() => calls.forEach((call) => call(now)));
      }
    };
    renderWithProviders(<SunovenPage />);
    await scene();
    press("Start");
    // 40 minutes in 14 seconds; it boils after 31 of them.
    pass(240);
    expect(status()).toContain(fill(S.boils, { steam: "5.5" }));
    expect(screen.getByTestId("steam")).toBeInTheDocument();
    press(X.play.cover);
    pass(20);
    expect(screen.getByTestId("cloth")).toBeInTheDocument();
    expect(status()).toContain(S.shade.split("{{water}}")[1]);
    expect(screen.queryByTestId("steam")).not.toBeInTheDocument();
    press(X.play.uncover);
    expect(status()).toContain(S.will.split("{{minutes}}")[0]);
  }, 60_000);

  it("never boils under a mirror of 40 cm, whatever the water", async () => {
    renderWithProviders(<SunovenPage />);
    await scene();
    typeIn(DISH, "0.4");
    const never = fill(S.never, { hottest: `68.8${NBSP}°C` });
    expect(status()).toContain(never);
    expect(screen.getByTestId("meeting")).toBeInTheDocument();
    expect(document.body.textContent).toContain(X.play.boil_never);
    typeIn(`${X.play.water_kg} (kg)`, "4");
    expect(status()).toContain(never);
  });

  it("says in the shade that cold water stays cold", async () => {
    renderWithProviders(<SunovenPage />);
    await scene();
    press(X.play.cover);
    expect(status()).toContain(S.shade_cold);
  });

  it("sets up the cooling pot and the resting one from their check cases", async () => {
    renderWithProviders(<SunovenPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toContain(fill(S.shade, { water: `55${NBSP}°C` }));
    act(() => fireEvent.click(buttons[4]));
    expect((await scene()).textContent).toContain(`69${NBSP}°C`);
  });

  it("previews the dish with its pot, no controls", async () => {
    renderWithProviders(<SunovenPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
