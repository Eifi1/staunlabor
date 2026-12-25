/**
 * The page on where water could be liquid against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the Earth at its place, a little farther out and with no
 * air; Mars frozen inside the zone, Venus too hot; a red star; a check case's "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GoldilocksPage, GoldilocksPreview } from "./goldilocks-page";

const X = E.goldilocks;
const P = X.play;
type Place = keyof typeof P.place;
type Water = keyof typeof P.water;
const says = (place: Place, water: Water, celsius: string) =>
  `${P.place[place]} ${P.water[water].replace("{{celsius}}", celsius)}`;
/** Its minus sign and its spaces as plain ones. */
const plain = (text: string) => text.replaceAll("−", "-").replaceAll(/\s/g, " ");
/** What the page tells the reader: its first status; the tiles' own live region follows it. */
const status = () => plain(screen.getAllByRole("status")[0].textContent ?? "");
/** Types a value into a slider's field: on a logarithmic track the slider's own place is no distance. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("not too hot, not too cold", () => {
  it("draws the scene, the thermometer and the chart, every equation explained, the Earth at 15 °C", async () => {
    renderWithProviders(<GoldilocksPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_warmth })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toBe(plain(says("inside", "liquid", "15")));
  });

  it("moves the Earth: just too near, still mild farther out, frozen near the outer edge", async () => {
    renderWithProviders(<GoldilocksPage />);
    await scene();
    type(P.distance, "au", "0.95");
    expect(status()).toBe(plain(says("hot_edge", "liquid", "22")));
    type(P.distance, "au", "1.05");
    expect(status()).toBe(plain(says("inside", "liquid", "8")));
    type(P.distance, "au", "1.67");
    expect(status()).toBe(plain(says("inside", "ice", "-50")));
    type(P.distance, "au", "1.8");
    expect(status()).toContain(plain(P.place.cold));
  });

  it("freezes the Earth without its air", async () => {
    renderWithProviders(<GoldilocksPage />);
    await scene();
    type(P.greenhouse, "×", "1");
    expect(status()).toBe(plain(says("inside", "ice", "-19")));
  });

  it("sets up Mars, Venus and Proxima Centauri b, and the Earth again", async () => {
    renderWithProviders(<GoldilocksPage />);
    await scene();
    press(P.planets.mars);
    expect(status()).toBe(plain(says("inside", "ice", "-59")));
    press(P.planets.venus);
    expect(status()).toBe(plain(says("hot", "steam", "464")));
    press(P.planets.proxima);
    expect(status()).toBe(plain(says("inside", "ice", "-13")));
    press(P.planets.earth);
    expect(status()).toBe(plain(says("inside", "liquid", "15")));
  });

  it("puts the same light too near when the star is red", async () => {
    renderWithProviders(<GoldilocksPage />);
    await scene();
    setSlider(P.star, "3000");
    expect(status()).toBe(plain(says("hot_edge", "liquid", "15")));
  });

  it("sets a check case up: the Earth at the outer edge", async () => {
    renderWithProviders(<GoldilocksPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain("-51");
  });

  it("previews the planet, no controls", async () => {
    renderWithProviders(<GoldilocksPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
