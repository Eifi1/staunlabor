/**
 * The ketchup's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained; the tube closed, open and holding, jolted and running out; too weak a jolt; a flat tube; one
 * wide enough to come by itself; a tube just shaken; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { KetchupPage, KetchupPreview } from "./ketchup-page";

const X = E.ketchup;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** Every status region's words together: the frame may have one of its own. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

beforeEach(() => {
  mockExperiments();
});

describe("first nothing, then all of it", () => {
  it("draws the tube, the chart and the trick, every equation explained", async () => {
    renderWithProviders(<KetchupPage />);
    await scene();
    for (const name of [X.view_chart, X.view_push]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(fill(S.closed, { weight: "39.5", start: "45.0" }));
  });

  it("gives nothing when opened, and all of it after a jolt", { timeout: 180_000 }, async () => {
    renderWithProviders(<KetchupPage />);
    const view = await scene();
    press(X.play.open);
    await waitFor(() => expect(status()).toContain(fill(S.holds, { weight: "39.5", start: "45.0" })));
    press(X.play.jolt);
    await waitFor(() => expect(status()).toContain(fill(S.loose, { jolted: "79.0" })));
    expect(status()).toContain(fill(S.speed, { speed: "3.4", time: "35 s" }));
    // Shown some three times as fast, it is out after twelve seconds.
    await waitFor(() => expect(within(view).getByText(/35 s/)).toBeInTheDocument(), { timeout: 60_000 });
    press(X.play.refill);
    await waitFor(() => expect(status()).toContain(fill(S.closed, { weight: "39.5", start: "45.0" })));
  });

  it("stays where the jolt is too weak, and stops with it in a flat tube", async () => {
    renderWithProviders(<KetchupPage />);
    await scene();
    setSlider(X.play.jolt_size, "0.1");
    press(X.play.jolt);
    await waitFor(() => expect(status()).toContain(fill(S.weak, { jolted: "43.4", start: "45.0" })));
    setSlider(X.play.jolt_size, "2");
    setSlider(X.play.tilt, "0");
    press(X.play.jolt);
    await waitFor(() => expect(status()).toContain(fill(S.stops, { weight: "0.0" })));
  });

  it("comes by itself in a wide tube, and in the page's own when just shaken", async () => {
    renderWithProviders(<KetchupPage />);
    await scene();
    setSlider(X.play.wait, "1");
    press(X.play.open);
    await waitFor(() => expect(status()).toContain(fill(S.comes, { weight: "39.5", start: "31.6" })));
    setSlider(X.play.diameter, "28");
    press(X.play.open);
    await waitFor(() => expect(status()).toContain(fill(S.speed, { speed: "350", time: "0.34 s" })));
  });

  it("sets a check case up, its narrow tube and its stiff ketchup", async () => {
    renderWithProviders(<KetchupPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(X.play.diameter)).toMatch(/^10\b/));
    expect(sliderText(X.play.rest)).toMatch(/^65\b/);
    expect(status()).toContain(fill(S.closed, { weight: "28.2", start: "65.0" }));
  });

  it("previews the tube, without a control", async () => {
    renderWithProviders(<KetchupPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
