/**
 * The page of the chain that will not pass some tones against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; what a slow, a middle and a fast beat, equal balls and the
 * bands' edges make the status say; the run and its pause; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SilentchainPage, SilentchainPreview } from "./silentchain-page";

const X = E.silentchain;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const plain = (text: string) => text.replaceAll("\u00a0", " ");
/** Presses a beat's button; hard and plain spaces count alike in its name. */
const beat = (key: "slow" | "middle" | "fast", hz: string) => {
  const label = plain(fill(X.play.beats[key], { hz }));
  act(() => fireEvent.click(screen.getByRole("button", { name: (name) => plain(name) === label })));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  act(() => {
    fireEvent.change(field, { target: { value } });
    fireEvent.blur(field);
  });
};

beforeEach(() => {
  mockExperiments();
});

describe("the chain that will not pass some tones", () => {
  it("draws both chains, the curves and the edges' patterns, every equation explained", async () => {
    renderWithProviders(<SilentchainPage />);
    const view = await scene();
    // The hand's ball and twenty more, on two cords.
    expect(view.querySelectorAll("circle")).toHaveLength(42);
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_edges })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(fill(S.low, { hz: "1.50", pct: "92" }));
  });

  it("lets the slow and the fast beat through and stops the middle one, which equal balls pass", async () => {
    renderWithProviders(<SilentchainPage />);
    const view = await scene();
    beat("middle", "3.5");
    expect(status()).toContain(fill(S.gap, { hz: "3.50", pair: "34", pct: "< 0.1" }));
    expect(view.textContent).toContain(fill(X.scene.last, { pct: "< 0.1" }));
    expect(view.textContent).toContain(fill(X.scene.last, { pct: "89" }));
    beat("fast", "5.0");
    expect(status()).toContain(fill(S.high, { hz: "5.00", pct: "76" }));
    beat("slow", "1.5");
    expect(status()).toContain(fill(S.low, { hz: "1.50", pct: "92" }));
  });

  it("names the edge of a band, the edge of the gap and what is too fast", async () => {
    renderWithProviders(<SilentchainPage />);
    await scene();
    type(X.play.beat_hz, "Hz", "5.19");
    expect(status()).toContain(fill(S.edge, { hz: "5.19", pct: "31" }));
    type(X.play.beat_hz, "Hz", "6");
    expect(status()).toContain(fill(S.above, { hz: "6.00", pair: "9", pct: "< 0.1" }));
    // Balls nearly alike: a gap so narrow that its middle lies close to both edges.
    type(X.play.light_g, "g", "98");
    type(X.play.heavy_g, "g", "102");
    type(X.play.beat_hz, "Hz", "3.18");
    expect(status()).toContain(S.thin.split("{{hz}}")[1].split("{{pair}}")[0]);
    // All alike: no gap at all.
    type(X.play.light_g, "g", "100");
    type(X.play.heavy_g, "g", "100");
    expect(status()).toContain(fill(S.low, { hz: "3.18", pct: "90" }));
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<SilentchainPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(status()).toContain(fill(S.gap, { hz: "3.68", pair: "33", pct: "< 0.1" }));
    act(() => fireEvent.click(buttons[4]));
    expect(sliderText(X.play.light_g)).toMatch(/^100/);
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(X.play.light_g)).toMatch(/^50/);
    expect(status()).toContain(fill(S.low, { hz: "1.00", pct: "93" }));
  });

  it("previews both chains at the gap's beat, no controls", async () => {
    renderWithProviders(<SilentchainPreview paused />);
    const view = await scene();
    expect(view.textContent).toContain(fill(X.scene.last, { pct: "< 0.1" }));
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
