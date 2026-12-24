/**
 * The late moon's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the three views, every equation explained; the start; an eclipse seen
 * late and one that cannot be seen; a timetable without the light, with Rømer's 22 minutes, with too
 * few and with the right ones; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RomerPage, RomerPreview } from "./romer-page";
import { useTried } from "./tried";

const M = E.romer;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (...lines: string[]) => waitFor(() => expect(status()).toContain(lines.join(" ")));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const orbit = () => screen.findByRole("img", { name: M.view_orbit });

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

describe("the moon that comes late", () => {
  it("draws the orbits, the timetable and the sum, every equation explained, the earth nearest at the start", async () => {
    renderWithProviders(<RomerPage />);
    expect(await orbit()).toBeInTheDocument();
    for (const name of [M.view_chart, M.view_sum]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.nearest, S.none);
    expect(screen.getByText(M.play.speed_none)).toBeInTheDocument();
  });

  it("sees the 67th eclipse 11.6 minutes late after four months", async () => {
    renderWithProviders(<RomerPage />);
    await orbit();
    setSlider(M.play.day, "120");
    await says(fill(S.seen, { day: "120", n: "67", late: "11.6" }), S.none);
    expect(screen.queryByText(M.scene.hidden)).not.toBeInTheDocument();
  });

  it("says that behind the sun nothing can be seen", async () => {
    renderWithProviders(<RomerPage />);
    await orbit();
    setSlider(M.play.day, "199");
    await says(fill(S.hidden, { day: "199", late: "16.6" }), S.none);
    expect(screen.getByText(M.scene.hidden)).toBeInTheDocument();
  });

  it("is early with Rømer's 22 minutes, late with ten, and fits with today's light", async () => {
    renderWithProviders(<RomerPage />);
    await orbit();
    press(fill(M.play.roemer, { minutes: "22" }));
    await says(S.nearest, fill(S.long, { minutes: "22.0", worst: "3.7" }));
    expect(screen.queryByText(M.play.speed_none)).not.toBeInTheDocument();
    setSlider(M.play.minutes, "10");
    await says(S.nearest, fill(S.short, { minutes: "10.0", worst: "4.6" }));
    press(M.play.fit);
    await says(S.nearest, fill(S.fits, { minutes: "16.6" }));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<RomerPage />);
    await orbit();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(M.play.minutes)).toMatch(/^22\.0/));
    expect(sliderText(M.play.day)).toMatch(/^120\b/);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(M.play.day)).toMatch(/^131\b/));
    expect(sliderText(M.play.minutes)).toMatch(/^0\.0/);
  });

  it("goes back to the closest approach on restart", async () => {
    renderWithProviders(<RomerPage />);
    await orbit();
    setSlider(M.play.day, "300");
    await says(fill(S.seen, { day: "300", n: "169", late: "9.0" }), S.none);
    press("Start again");
    // At once: the button also starts the run, and a frame later the earth is on its way.
    expect(status()).toContain(`${S.nearest} ${S.none}`);
  });

  it("previews the orbits, no controls", async () => {
    renderWithProviders(<RomerPreview paused />);
    expect(await orbit()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
