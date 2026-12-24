/**
 * The page of the gaps that Jupiter sweeps, on the real engine's start (`src/test/experiments.ts`): the belt,
 * the followed path and the trick drawn, every equation explained; the run by its button to its end, three
 * bodies out; the same with the ellipses the other way round and without Jupiter; another body followed
 * without a new run; the check cases' "Set it up"; and the preview.
 *
 * The clock stands (reduced motion): the button carries the run on by a thousand years a press, so no frame
 * has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { KirkwoodPage, KirkwoodPreview } from "./kirkwood-page";
import { useTried } from "./tried";

const K = E.kirkwood;
const S = K.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** Whether the play's line says exactly this. */
const says = (line: string) => screen.getAllByRole("status").some((element) => element.textContent === line);
const press = (name: string, times = 1) => {
  for (let k = 0; k < times; k++) act(() => fireEvent.click(screen.getByRole("button", { name })));
};
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const belt = () => screen.findByRole("img", { name: K.view_belt });
const LONG = { timeout: 60_000 };

beforeEach(() => {
  useTried.getState().forget();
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

describe("the gaps that Jupiter sweeps", () => {
  it("draws the belt, the path and the trick, every equation explained, and waits", async () => {
    renderWithProviders(<KirkwoodPage />);
    await belt();
    expect(screen.getByRole("img", { name: K.view_path })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: K.view_trick })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(says(S.start)).toBe(true);
    expect(sliderText(K.play.follow)).toMatch(/^2\.50\b/);
    expect(screen.getByText("554")).toBeInTheDocument();
  });

  it("empties 3:1 in ten thousand years, and the run ends there", async () => {
    renderWithProviders(<KirkwoodPage />);
    await belt();
    press(K.play.jump, 10);
    const lost = fill(S.lost, { years: "10,000", lost: "3", gap: "3", other: "0" });
    const out = fill(S.followed_out, { place: "2.50", year: "4,500" });
    await waitFor(() => expect(says(`${lost} ${out}`)).toBe(true), LONG);
    expect(screen.getByRole("button", { name: K.play.jump })).toBeDisabled();
    // Another body is only looked at: the run stands where it was.
    setSlider(K.play.follow, "2.6");
    const beside = fill(S.followed, { place: "2.60", top: "0.22" });
    await waitFor(() => expect(says(`${lost} ${beside}`)).toBe(true), LONG);
  }, 180_000);

  it("keeps every body with the ellipses the other way round", async () => {
    renderWithProviders(<KirkwoodPage />);
    await belt();
    press(K.play.jump);
    pick(K.play.same);
    await waitFor(() => expect(says(S.start)).toBe(true));
    press(K.play.jump, 6);
    await waitFor(
      () =>
        expect(
          screen.getAllByRole("status").some((e) => e.textContent?.includes(fill(S.none, { years: "6,000" }))),
        ).toBe(true),
      LONG,
    );
  }, 180_000);

  it("changes nothing without Jupiter", async () => {
    renderWithProviders(<KirkwoodPage />);
    await belt();
    setSlider(K.play.mass, "0");
    press(K.play.jump);
    await waitFor(() => expect(says(fill(S.alone, { years: "1,000" }))).toBe(true), LONG);
  }, 180_000);

  it("sets up the check cases", async () => {
    renderWithProviders(<KirkwoodPage />);
    await belt();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(K.play.follow)).toMatch(/^3\.28\b/));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(K.play.mass)).toMatch(/^0\.0\b/));
  });

  it("previews the belt, no controls", async () => {
    renderWithProviders(<KirkwoodPreview paused />);
    expect(await belt()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
