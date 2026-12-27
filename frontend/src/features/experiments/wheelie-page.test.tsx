/**
 * The page of the rising front wheel against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the throttle at the start; the pushes that just
 * lift the front and the rear wheel; a bicycle; a long, low machine whose wheel spins and slides instead; standing
 * still; a check case's "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { useTried } from "./tried";
import { WheeliePage, WheeliePreview } from "./wheelie-page";

const X = E.wheelie;
const P = X.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (line: string) => waitFor(() => expect(status()).toContain(line));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  // Nothing moves by itself: what is read here does not wait for a frame.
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

describe("when the front wheel rises", () => {
  it("starts half open, both wheels carrying, every equation explained", async () => {
    renderWithProviders(<WheeliePage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [X.view_load, X.view_hold, X.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(13);
    expect(screen.getByRole("radio", { name: P.machines.sport })).toBeChecked();
    await says(fill(S.drive, { share: "24.5", a: "9.81" }));
  });

  it("lifts the front wheel just over the limit, and the rear one under the brake", async () => {
    renderWithProviders(<WheeliePage />);
    await scene();
    press(P.just_up);
    await says(fill(S.drive_up, { s: "1.74" }));
    expect(sliderText(P.push)).toMatch(/^9\.9/);
    press(P.just_over);
    await says(fill(S.brake_up, { s: "1.74" }));
  });

  it("pitches the upright bicycle over just past half a g", async () => {
    renderWithProviders(<WheeliePage />);
    await scene();
    pick(P.machines.bicycle);
    press(P.just_over);
    await says(fill(S.brake_up, { s: "1.79" }));
  });

  it("spins and slides the wheels of the long, low machine, which lifts neither", async () => {
    renderWithProviders(<WheeliePage />);
    await scene();
    pick(P.machines.long);
    expect(screen.getByRole("button", { name: P.just_up })).toBeDisabled();
    expect(screen.getByRole("button", { name: P.just_over })).toBeDisabled();
    setSlider(P.push, "15");
    await says(fill(S.drive_slip, { a: "7.1" }));
    setSlider(P.push, "-15");
    await says(fill(S.brake_slip, { a: "4.9" }));
  });

  it("says that the tyre slides where it lifts the wheel all the same", async () => {
    renderWithProviders(<WheeliePage />);
    await scene();
    setSlider(P.push, "15");
    await says(`${fill(S.drive_up, { s: "0.85" })} ${fill(S.slip_too, { a: "11.8" })}`);
  });

  it("shares the weight as it stands, with nothing to run", async () => {
    renderWithProviders(<WheeliePage />);
    await scene();
    setSlider(P.push, "0");
    await says(fill(S.rest, { front: "50.0", rear: "50.0" }));
  });

  it("sets up a check case, its machine and its push", async () => {
    renderWithProviders(<WheeliePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(P.wheelbase)).toMatch(/^150/));
    expect(screen.getByRole("radio", { name: P.machines.sport })).not.toBeChecked();
    act(() => fireEvent.click(buttons[5]));
    await says(fill(S.drive_up, { s: "0.99" }));
  });

  it("previews the wheel rising, no controls", async () => {
    renderWithProviders(<WheeliePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
