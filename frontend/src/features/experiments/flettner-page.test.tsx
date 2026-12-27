/**
 * The page of the ship that sails with cylinders, against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; the start's trip; the drums turned the other way
 * and at rest; the wind almost from ahead and from behind; a wind too light for the measurements; a check case's "Set it
 * up"; the drums turning; and the preview.
 *
 * All but the turning drums is read for a reader who asked for reduced motion, for whom the picture stands still.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FlettnerPage, FlettnerPreview } from "./flettner-page";
import { useTried } from "./tried";

const K = E.flettner;
const S = K.play.status;
/** Hard spaces as plain ones: the texts have the first, a reader sees no difference. */
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (text: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((all, [key, value]) => all.replace(`{{${key}}}`, value), text));
/** The play's line under the sliders, among the page's other live regions. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => plain(element.textContent))
    .join("\n");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const ship = () => screen.findByRole("img", { name: K.view_ship });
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

describe("the ship that sails with cylinders", () => {
  it("draws the ship and the powers, every equation explained, the start's trip under way", async () => {
    renderWithProviders(<FlettnerPage />);
    await ship();
    expect(screen.getByRole("img", { name: K.view_power })).toBeInTheDocument();
    expect(screen.getByLabelText(K.view_trick)).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(fill(S.cheaper, { kn: "8.5", motor: "3.1", propeller: "123.1" }));
  });

  it("is pushed backwards with the drums the other way round, and not ahead with them at rest", async () => {
    renderWithProviders(<FlettnerPage />);
    await ship();
    press(K.play.reverse);
    expect(sliderText(K.play.turns)).toMatch(/120/);
    expect(status()).toContain(plain(S.backwards));
    press(K.play.reverse);
    expect(status()).toContain(S.cheaper.split("{{kn}}")[0]);
    setSlider(K.play.turns, "0");
    expect(status()).toContain(plain(S.still));
    setSlider(K.play.angle, "180");
    expect(status()).toContain(fill(S.drag, { kn: "2.0" }));
  });

  it("would do better with a propeller close to the wind, and stands closer still", async () => {
    renderWithProviders(<FlettnerPage />);
    await ship();
    press(K.play.close);
    expect(sliderText(K.play.angle)).toMatch(/^20/);
    expect(status()).toContain(fill(S.dearer, { kn: "2.2", motor: "3.1", propeller: "2.1" }));
    setSlider(K.play.angle, "10");
    expect(status()).toContain(fill(S.ahead, { deg: "15.3" }));
    press(K.play.side_wind);
    expect(status()).toContain(S.cheaper.split("{{kn}}")[0]);
  });

  it("says where the drums run faster than was measured", async () => {
    const { container } = renderWithProviders(<FlettnerPage />);
    await ship();
    const beyond = plain(K.play.ratio_beyond.split("{{felt}}")[1]);
    expect(plain(container.textContent)).not.toContain(beyond);
    setSlider(K.play.wind, "2");
    expect(plain(container.textContent)).toContain(beyond);
  });

  it("sets up a check case's trip", async () => {
    renderWithProviders(<FlettnerPage />);
    await ship();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(K.play.angle)).toMatch(/^0/));
    expect(sliderText(K.play.wind)).toMatch(/^5/);
    expect(status()).toContain(S.ahead.split("{{deg}}")[0]);
  });

  it("turns its drums on its own where motion is welcome", { timeout: 180_000 }, async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ ...calm(query), matches: false }));
    renderWithProviders(<FlettnerPage />);
    const scene = await ship();
    const spoke = () => scene.querySelector("line[transform]")?.getAttribute("transform");
    const first = spoke();
    await waitFor(() => expect(spoke()).not.toBe(first), { timeout: 60_000 });
  });

  it("previews the ship, no controls", async () => {
    renderWithProviders(<FlettnerPreview paused />);
    expect(await ship()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
