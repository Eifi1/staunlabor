/**
 * The heat pad's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the pad and the trick's drawing,
 * every equation explained; liquid at 20 °C, 38 K below its melting point; a
 * click setting two fifths solid and holding 58 °C for 34.6 min; colder air
 * and a wrap of wool; recharged too hot for a click; the check cases' "Set it
 * up"; and the preview.
 *
 * The twin waits for its first action; once it runs, its clock moves at five
 * minutes a second, so a status that names the pad's temperature is matched
 * by its words, not its figure.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HeatpackPage, HeatpackPreview } from "./heatpack-page";

const H = E.heatpack;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: the pad's state now and what a click does or did. */
const status = () =>
  screen.getAllByRole("status").find((element) => /°C|min/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: H.view_scene });
/** A status line with its changing temperature as any figure. */
const shaped = (line: string, values: Record<string, string>) =>
  new RegExp(
    `^${fill(line, values)
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace("\\{\\{t\\}\\}", "[\\d.]+")}$`,
  );

beforeEach(() => {
  mockExperiments();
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

describe("the heat pad with the click", () => {
  it("draws the pad and the trick, every equation explained, liquid and supercooled at 20 °C", async () => {
    renderWithProviders(<HeatpackPage />);
    await scene();
    expect(screen.getByRole("img", { name: H.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(fill(H.play.status.supercooled, { t: "20.0", under: "38.0", share: "40" }));
    expect(screen.getByText(H.model.share_numbers)).toBeInTheDocument();
    expect(screen.getByText(H.model.plateau_numbers)).toBeInTheDocument();
    expect(screen.getByText(H.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(fill(H.trick.landed, { n: "40" }))).toBeInTheDocument();
  });

  it("a click sets two fifths solid and holds 58 °C for 34.6 min; a second click is not offered", async () => {
    renderWithProviders(<HeatpackPage />);
    await scene();
    press(H.play.click);
    await waitFor(() => expect(status()).toBe(fill(H.play.status.plateau, { share: "40", plateau: "34.6" })));
    expect(screen.getByRole("button", { name: H.play.click })).toBeDisabled();
  });

  it("colder air sets more free at once, and wool keeps it at 58 °C longer", async () => {
    renderWithProviders(<HeatpackPage />);
    await scene();
    setSlider(H.play.air, "0");
    await waitFor(() =>
      expect(status()).toBe(fill(H.play.status.supercooled, { t: "0.0", under: "58.0", share: "62" })),
    );
    setSlider(H.play.air, "20");
    setSlider(H.play.wrap, "5");
    press(H.play.click);
    await waitFor(() => expect(status()).toBe(fill(H.play.status.plateau, { share: "40", plateau: "62.3" })));
  });

  it("out of boiling water it is too hot for a click: the seeds melt", async () => {
    renderWithProviders(<HeatpackPage />);
    await scene();
    press(H.play.recharge);
    await waitFor(() => expect(status()).toMatch(shaped(H.play.status.hot, {})));
    press(H.play.click);
    await waitFor(() => expect(status()).toMatch(shaped(H.play.status.dud, {})));
  });

  it("sets up the plateau's and the wool's cases, clicked at once", async () => {
    renderWithProviders(<HeatpackPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toBe(fill(H.play.status.plateau, { share: "40", plateau: "62.3" })));
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toBe(fill(H.play.status.plateau, { share: "40", plateau: "34.6" })));
  });

  it("previews the pad clicked and crystallising, no controls", async () => {
    renderWithProviders(<HeatpackPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
