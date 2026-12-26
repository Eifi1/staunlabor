/**
 * The ball bearing's page against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the
 * drawings and every equation explained; one turn of the shaft and of the hub on the counters; fewer balls where thick ones
 * do not fit; the coasting that leaves the mass out; a check case's "Set it up"; the bearing turning; and the preview.
 *
 * All but the turning is read for a reader who asked for reduced motion, for whom the picture stands still.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BallbearingPage, BallbearingPreview } from "./ballbearing-page";
import { useTried } from "./tried";

const K = E.ballbearing;
/** Hard spaces as plain ones: the texts have the first, a reader sees no difference. */
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
/** The play's line under the sliders, among the page's other live regions. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => plain(element.textContent))
    .join("\n");
const says = (which: "inner" | "outer", cage: string) => plain(K.play.status[which].replace("{{cage}}", cage));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const bearing = () => screen.findByRole("img", { name: K.view_bearing });
const drawn = async () => plain((await bearing()).textContent);
const coasting = () => plain(screen.getByRole("img", { name: K.view_coast }).textContent);
const calm = (query: string) => ({
  matches: query === "(prefers-reduced-motion: reduce)",
  media: query,
  onchange: null,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
  dispatchEvent: () => false,
});

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  vi.stubGlobal("matchMedia", calm);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the ball bearing", () => {
  it("draws the bearing, the coasting and the trick, every equation explained", async () => {
    renderWithProviders(<BallbearingPage />);
    await bearing();
    expect(screen.getByLabelText(K.view_trick)).toBeInTheDocument();
    // Six in the model, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(says("inner", "0.40"));
    expect(coasting()).toContain("57 min");
    expect(coasting()).toContain("171 s");
    expect(coasting()).toContain("17 s");
  });

  it("counts one turn of the shaft, two fifths of the cage, and starts again from naught", async () => {
    renderWithProviders(<BallbearingPage />);
    await bearing();
    press(K.play.one_turn);
    expect(await drawn()).toContain(`${K.scene.inner}1.00${K.scene.cage}0.40${K.scene.ball}2.36`);
    press(K.play.one_turn);
    expect(await drawn()).toContain(`${K.scene.inner}2.00${K.scene.cage}0.80`);
    press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
    expect(await drawn()).toContain(`${K.scene.inner}0.00${K.scene.cage}0.00`);
  });

  it("has the balls get further than half with the hub turning", async () => {
    renderWithProviders(<BallbearingPage />);
    await bearing();
    press(K.play.one_turn);
    pick(K.play.outer);
    expect(status()).toContain(says("outer", "0.60"));
    expect(await drawn()).toContain(`${K.scene.outer}0.00`);
    press(K.play.one_turn);
    expect(await drawn()).toContain(`${K.scene.outer}1.00${K.scene.cage}0.60`);
  });

  it("takes balls out where thicker ones do not fit", async () => {
    renderWithProviders(<BallbearingPage />);
    await bearing();
    setSlider(K.play.balls, "15");
    expect(sliderText(K.play.balls)).toMatch(/^15/);
    setSlider(K.play.ball_size, "12");
    expect(sliderText(K.play.balls)).toMatch(/^10/);
    expect(status()).toContain(says("inner", "0.35"));
  });

  it("coasts as long with twice the mass, and twice as long from twice the speed", async () => {
    renderWithProviders(<BallbearingPage />);
    await bearing();
    setSlider(K.play.mass, "200");
    expect(coasting()).toContain("57 min");
    setSlider(K.play.turns, "600");
    expect(coasting()).toContain("1.9 h");
  });

  it("sets up a check case's bearing", async () => {
    renderWithProviders(<BallbearingPage />);
    await bearing();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toContain(says("outer", "0.63")));
    expect(sliderText(K.play.ball_size)).toMatch(/^10/);
  });

  it("turns on its own where motion is welcome", { timeout: 180_000 }, async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ ...calm(query), matches: false }));
    renderWithProviders(<BallbearingPage />);
    await bearing();
    await waitFor(async () => expect(await drawn()).not.toContain(`${K.scene.inner}0.00`), { timeout: 60_000 });
  });

  it("previews the bearing, no controls", async () => {
    renderWithProviders(<BallbearingPreview paused />);
    expect(await bearing()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
