/**
 * The tablecloth trick's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the scene, the speeds' chart and the
 * trick's chart, every equation explained; laid at the start; pulled at 1.5 m/s
 * the plate leaves the cloth after 0.320 s and slides 11.27 cm; "Just fast
 * enough" pulls at 3.08 m/s and leaves 1.99 cm; at 1 m/s it rides along and
 * falls; the bottle lifts its front edge braking on the table; the olympiad's
 * table set up at its least speed stops the vase at the edge; and the preview.
 *
 * The pulls are read for a reader who asked for reduced motion, for whom a pull
 * goes straight to its end, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TableclothPage, TableclothPreview } from "./tablecloth-page";
import { useTried } from "./tried";

const T = E.tablecloth;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the controls: laid, pulling, or how the dish fared. */
const status = () =>
  screen
    .getAllByRole("status")
    .find((element) => element.textContent?.includes("m/s") || element.textContent?.includes(" s "))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });
const S = T.play.status;

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the tablecloth trick", () => {
  it("draws the table, the speeds and the trick, every equation explained, laid at first", async () => {
    renderWithProviders(<TableclothPage />);
    await scene();
    expect(screen.getByRole("img", { name: T.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_trick })).toBeInTheDocument();
    // Seven in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(fill(S.ready, { v: "1.50" }));
    expect(sliderText(T.play.speed)).toMatch(/^1\.50?\b/);
    expect(screen.getByText(T.model.leave_numbers)).toBeInTheDocument();
    expect(screen.getByText(T.sweet.numbers)).toBeInTheDocument();
  });

  it("pulled at 1.5 m/s the plate leaves the cloth after 0.320 s and stops 11.27 cm on", async () => {
    renderWithProviders(<TableclothPage />);
    await scene();
    press(T.play.pull);
    await waitFor(() =>
      expect(status()).toBe(
        fill(S.stays, { dish: T.play.dish_plate, t: "0.320", u: "0.50", moved: "11.27", cloth: "8.05", table: "3.22" }),
      ),
    );
    // Any change lays the table again: the plate back in its place.
    pick(T.play.dish_glass);
    await waitFor(() => expect(status()).toBe(fill(S.ready, { v: "1.50" })));
  });

  it("just fast enough pulls at 3.08 m/s and leaves the plate 1.99 cm on: the trick worked", async () => {
    renderWithProviders(<TableclothPage />);
    await scene();
    press(T.play.just);
    await waitFor(() => expect(sliderText(T.play.speed)).toMatch(/^3\.08\b/));
    const stays = fill(S.stays, {
      dish: T.play.dish_plate,
      t: "0.134",
      u: "0.21",
      moved: "1.99",
      cloth: "1.42",
      table: "0.57",
    });
    await waitFor(() => expect(status()).toBe(`${stays} ${S.under}`));
  });

  it("pulled at 1 m/s the plate is as fast as the cloth after 0.637 s, rides along and falls", async () => {
    renderWithProviders(<TableclothPage />);
    await scene();
    // The track is logarithmic, 0 to 1 from 0.1 to 20 m/s: 0.435 is 1.004 m/s, held to the hundredth.
    setSlider(T.play.speed, "0.435");
    await waitFor(() => expect(status()).toBe(fill(S.ready, { v: "1.00" })));
    press(T.play.pull);
    await waitFor(() => expect(status()).toBe(fill(S.rides, { dish: T.play.dish_plate, t: "0.637" })));
  });

  it("the bottle slides as far as the plate, but lifts its front edge braking on the table", async () => {
    renderWithProviders(<TableclothPage />);
    await scene();
    pick(T.play.dish_bottle);
    press(T.play.pull);
    const stays = fill(S.stays, {
      dish: T.play.dish_bottle,
      t: "0.320",
      u: "0.50",
      moved: "11.27",
      cloth: "8.05",
      table: "3.22",
    });
    await waitFor(() => expect(status()).toBe(`${stays} ${fill(S.lifts_table, { mu: "0.40", h: "11.0", r: "3.7" })}`));
  });

  it("sets up the olympiad's table at its least speed: the vase stops at the edge, 30 cm on", async () => {
    renderWithProviders(<TableclothPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() =>
      expect(status()).toBe(
        fill(S.stays, {
          dish: T.play.dish_plate,
          t: "0.452",
          u: "0.89",
          moved: "29.99",
          cloth: "20.00",
          table: "10.00",
        }),
      ),
    );
    expect(sliderText(T.play.edge)).toMatch(/^30\b/);
  });

  it("previews the pull, no controls", async () => {
    renderWithProviders(<TableclothPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
