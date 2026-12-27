/**
 * The page of the push deep down against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`):
 * the views, every equation explained; the two probes, together and apart; Jupiter by a check case's "Set it up"; the
 * flight; and the preview.
 *
 * But for the flight the page is read for a reader who asked for reduced motion, for whom the whole flight stands drawn.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { OberthPage, OberthPreview } from "./oberth-page";

const O = E.oberth;
const P = O.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)
    .replace(/\u00a0/g, " ");
const scene = () => screen.findByRole("img", { name: O.view_flight });
const LATE = fill(P.status.late, { minutes: "120", late: "5.61", deep: "8.14" });

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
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

describe("the push deep down", () => {
  it("draws the flight, the curve and the bars, every equation explained, and says what waiting costs", async () => {
    renderWithProviders(<OberthPage />);
    const view = within(await scene());
    expect(view.getByTestId("burn-deep")).toBeInTheDocument();
    expect(view.getByTestId("burn-late")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: O.view_wait })).toBeInTheDocument();
    expect(screen.getByLabelText(O.view_energy)).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(screen.getByText(LATE)).toBeInTheDocument();
  });

  it("says that both keep the same when both fire at the lowest point", async () => {
    renderWithProviders(<OberthPage />);
    await scene();
    setSlider(P.wait, "0");
    const together = fill(P.status.together, { deep: "8.14", times: "3.0", push: "2.7" });
    expect(await screen.findByText(together)).toBeInTheDocument();
  });

  it("goes round Jupiter with the source's example, and back to the Earth", async () => {
    renderWithProviders(<OberthPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    const jupiter = fill(P.status.together, { deep: "22.91", times: "4.6", push: "5.0" });
    expect(await screen.findByText(jupiter)).toBeInTheDocument();
    await waitFor(() => expect(sliderText(P.push)).toMatch(/^5\.0/));
    act(() => fireEvent.click(buttons[2]));
    expect(await screen.findByText(LATE)).toBeInTheDocument();
  });

  it("flies from the start on its button, no probe fired yet", async () => {
    renderWithProviders(<OberthPage />);
    const view = within(await scene());
    act(() => fireEvent.click(screen.getByRole("button", { name: P.fly })));
    await waitFor(() => expect(view.queryByTestId("burn-late")).not.toBeInTheDocument());
    expect(view.queryByTestId("burn-deep")).not.toBeInTheDocument();
  });

  it("previews the two probes, no controls", async () => {
    renderWithProviders(<OberthPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
