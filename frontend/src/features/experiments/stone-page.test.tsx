/**
 * The stone's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the column, its speed and the trick drawn,
 * every equation explained; floating on 0.132 mm at 1.76 bar; a push of
 * 100 N; the pump off, stone on stone against 37.1 kN; a heavier column on a
 * thinner film; the check cases' "Set it up"; and the preview.
 *
 * The twin waits for its first action; once it runs, its clock moves at a
 * minute a second, so a status that names the speed is matched by its words,
 * not its figure.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StonePage, StonePreview } from "./stone-page";

const S = E.stone;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: the column sitting, floating, pushed or running on. */
const status = () =>
  screen.getAllByRole("status").find((element) => /N|bar|rpm/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: S.view_scene });
/** A status line with its changing speed as any figure. */
const shaped = (line: string, values: Record<string, string>) =>
  new RegExp(
    `^${fill(line, values)
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace("\\{\\{rpm\\}\\}", "[\\d.]+")
      .replace("\\{\\{tenth\\}\\}", "\\d+")}$`,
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

describe("the stone on a film of water", () => {
  it("draws the column, its speed and the trick, every equation explained, floating on 0.132 mm", async () => {
    renderWithProviders(<StonePage />);
    await scene();
    expect(screen.getByRole("img", { name: S.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: S.view_trick })).toBeInTheDocument();
    // Seven in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(fill(S.play.status.floating, { film: "0.132", bar: "1.76" }));
    expect(screen.getByText(S.model.load_numbers)).toBeInTheDocument();
    expect(screen.getByText(S.computed.numbers)).toBeInTheDocument();
    expect(screen.getByText(S.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(fill(S.trick.dry, { kn: "37.1" }))).toBeInTheDocument();
    expect(screen.getByText(fill(S.trick.water, { n: "0.34" }))).toBeInTheDocument();
  });

  it("a push of 100 N sets it turning", async () => {
    renderWithProviders(<StonePage />);
    await scene();
    press(S.play.push);
    await waitFor(() => expect(status()).toMatch(shaped(S.play.status.pushing, { force: "100" })));
  });

  it("with the pump off stone sits on stone: 100 N against 37.1 kN move nothing", async () => {
    renderWithProviders(<StonePage />);
    await scene();
    press(S.play.pump_off);
    await waitFor(() => expect(status()).toBe(fill(S.play.status.dry, { force: "100", dry: "37.1" })));
    press(S.play.push);
    await waitFor(() => expect(status()).toBe(fill(S.play.status.dry, { force: "100", dry: "37.1" })));
    expect(screen.getByText(S.scene.dry)).toBeInTheDocument();
    press(S.play.pump_on);
    await waitFor(() => expect(status()).toMatch(shaped(S.play.status.pushing, { force: "100" })));
  });

  it("twice the weight on the same pump sinks to 0.105 mm and needs 3.53 bar", async () => {
    renderWithProviders(<StonePage />);
    await scene();
    setSlider(S.play.mass, "16");
    await waitFor(() => expect(status()).toBe(fill(S.play.status.floating, { film: "0.105", bar: "3.53" })));
  });

  it("sets up the dry case and the film's, the second pushed at once", async () => {
    renderWithProviders(<StonePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toBe(fill(S.play.status.dry, { force: "100", dry: "37.1" })));
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toMatch(shaped(S.play.status.pushing, { force: "100" })));
  });

  it("previews the column pushed and turning, no controls", async () => {
    renderWithProviders(<StonePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
