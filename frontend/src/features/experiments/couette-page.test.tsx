/**
 * Vortices in the gap against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the cylinders from the front, the gap
 * cut along the axis, the plane of the Reynolds numbers and the trick's chart,
 * every equation explained; the start below the onset at 2.27 rpm; "To the
 * onset" and its 30 rings 10.0 mm tall; the outer cylinder turned along to
 * Rayleigh's line, against it, and the inner still; the check cases' "Set it
 * up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CouettePage, CouettePreview } from "./couette-page";
import { useTried } from "./tried";

const C = E.couette;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the controls: what the water does. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.textContent?.includes(C.play.rpm_unit))?.textContent ??
  screen.getAllByRole("status").find((element) => element.textContent === C.play.status.inner_still)?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("vortices in the gap", () => {
  it("draws the cylinders, the gap, the plane and the trick, every equation explained, below the onset at first", async () => {
    renderWithProviders(<CouettePage />);
    expect(await screen.findByRole("img", { name: C.view_front })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_gap })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_plane })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(fill(C.play.status.below, { inner: "1.50", onset: "2.27" }));
    expect(sliderText(C.play.inner)).toMatch(/^1\.50\b/);
    expect(screen.getByText(C.model.numbers)).toBeInTheDocument();
    expect(screen.getByText(C.sweet.numbers)).toBeInTheDocument();
  });

  it("sets the inner cylinder to the onset: 30 rings, each 10.0 mm tall", async () => {
    renderWithProviders(<CouettePage />);
    await screen.findByRole("img", { name: C.view_front });
    press(C.play.to_onset);
    await waitFor(() =>
      expect(status()).toBe(fill(C.play.status.rings, { inner: "2.27", onset: "2.27", count: "30", ring: "10.0" })),
    );
  });

  it("turned along, the outer cylinder holds the water by Rayleigh; turned against, the onset moves to 3.17", async () => {
    renderWithProviders(<CouettePage />);
    await screen.findByRole("img", { name: C.view_front });
    press(C.play.along);
    await waitFor(() => expect(status()).toBe(fill(C.play.status.rayleigh, { inner: "1.50", line: "0.64" })));
    setSlider(C.play.outer, "-2");
    await waitFor(() => expect(status()).toBe(fill(C.play.status.below, { inner: "1.50", onset: "3.17" })));
    setSlider(C.play.inner, "0");
    await waitFor(() => expect(status()).toBe(C.play.status.inner_still));
  });

  it("sets up the wide gap's case: η = 0.5, the inner at its onset, 12 rings", async () => {
    renderWithProviders(<CouettePage />);
    await screen.findByRole("img", { name: C.view_front });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() =>
      expect(status()).toBe(fill(C.play.status.rings, { inner: "1.05", onset: "1.05", count: "12", ring: "24.8" })),
    );
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toBe(fill(C.play.status.rayleigh, { inner: "3.00", line: "0.64" })));
  });

  it("previews the cylinders with their rings, no controls", async () => {
    renderWithProviders(<CouettePreview paused />);
    expect(await screen.findByRole("img", { name: C.view_front })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
