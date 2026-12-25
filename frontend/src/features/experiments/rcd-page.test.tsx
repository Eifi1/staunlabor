/**
 * The page of the switch that counts, its start the real engine's (`src/test/experiments.ts`): the ring, the two currents, the
 * chart and the comparison, every equation explained; what the status says for each device and each path; the story run to
 * its end on faked frames; the check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RcdPage, RcdPreview } from "./rcd-page";

const X = E.rcd;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders among the page's status regions. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(status()).toContain(fill(line, values)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** A choice of a toggle group. */
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** The path's track is logarithmic, so its resistance is typed into the number beside it. */
const pathOf = (kohm: string) => {
  const field = screen.getByRole("textbox", { name: `${X.play.path_kohm} (kΩ)` });
  act(() => {
    fireEvent.change(field, { target: { value: kohm } });
    fireEvent.blur(field);
  });
};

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
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the switch that counts", () => {
  it("draws the ring, the currents, the chart and the comparison, every equation explained", async () => {
    renderWithProviders(<RcdPage />);
    await scene();
    for (const name of [X.view_wave, X.view_zones, X.compare.view]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(S.must_high, { missing: "230", limit: "40", curve: "307" });
  });

  it("must, may or must not cut off, by how much is missing", async () => {
    renderWithProviders(<RcdPage />);
    await scene();
    pathOf("7.6");
    await says(S.must_low, { missing: "30.3", limit: "300" });
    pathOf("10");
    await says(S.may_low, { missing: "23", rated: "30" });
    pathOf("20");
    await says(S.not_low, { missing: "11.5", rated: "30" });
  });

  it("leaves a dangerous current alone when the device is rated for fires", async () => {
    renderWithProviders(<RcdPage />);
    await scene();
    choose("300 mA");
    await says(S.may_high, { missing: "230", rated: "300", curve: "307" });
    pathOf("2");
    await says(S.not_high, { missing: "115", rated: "300", curve: "465" });
  });

  it("sees nothing of a path from wire to wire", async () => {
    renderWithProviders(<RcdPage />);
    await scene();
    choose(X.play.path_wires);
    await says(S.blind_high, { astray: "230", curve: "307" });
    pathOf("10");
    await says(S.blind_low, { astray: "23" });
  });

  it("opens the side path after two oscillations, cuts off and starts again", async () => {
    renderWithProviders(<RcdPage />);
    await scene();
    const at = (ms: string) => fill(X.scene.time, { ms });
    expect(screen.getByText(at("−40"))).toBeInTheDocument();
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    press(DEFAULT_PLAY_CONTROLS_LABELS.start);
    // 120 ms of the circuit at 25 ms a second: 4.8 s.
    for (let i = 0; i < 400; i += 1) act(() => void vi.advanceTimersByTime(16));
    vi.useRealTimers();
    expect(screen.getByText(at("80"))).toBeInTheDocument();
    expect(screen.getByText(fill(X.scene.out, { amps: "0.00" }))).toBeInTheDocument();
    press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
    await waitFor(() => expect(screen.getByText(at("−40"))).toBeInTheDocument());
  }, 60_000);

  it("sets up the check cases, the one from wire to wire too", async () => {
    renderWithProviders(<RcdPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(S.must_high, { missing: "153", limit: "40", curve: "401" });
    act(() => fireEvent.click(buttons[4]));
    await says(S.blind_high, { astray: "230", curve: "307" });
    act(() => fireEvent.click(buttons[5]));
    await says(S.must_high, { missing: "230", limit: "40", curve: "307" });
  });

  it("previews the ring while current is missing, no controls", async () => {
    renderWithProviders(<RcdPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText(fill(X.scene.time, { ms: "25" }))).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
