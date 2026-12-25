/**
 * The page of the knots against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the two
 * knots and the chart, every equation explained; holding, slipping and held by the hand;
 * the closed rope's colours; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { KnotsPage, KnotsPreview } from "./knots-page";
import { useTried } from "./tried";

const K = E.knots;
/** Whether the knot holds: the frame has a status region of its own. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const says = (part: string) => waitFor(() => expect(status()).toContain(part));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const drawn = (name: string) => screen.findByRole("img", { name });
/** The catalogue's words up to the first figure in them. */
const head = (text: string) => text.split("{{")[0];
const paint = (piece: number, times: number) => {
  for (let k = 0; k < times; k++) {
    act(() => fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${piece}: `) })));
  }
};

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

describe("why a knot holds", () => {
  it("draws the reef knot holding, the chart and the closed rope, every equation explained", async () => {
    renderWithProviders(<KnotsPage />);
    expect(await drawn(K.view_knot.reef)).toBeInTheDocument();
    for (const name of [K.view_chart, K.view_twists, K.view_closed.trefoil]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    await says(head(K.play.status.locks));
  });

  it("lets the granny knot slip until a hand holds its free ends", async () => {
    renderWithProviders(<KnotsPage />);
    await drawn(K.view_knot.reef);
    pick(K.play.knots.granny);
    expect(await drawn(K.view_knot.granny)).toBeInTheDocument();
    await says("6.2 N");
    expect(status()).toContain("0.260");
    setSlider(K.play.held, 7);
    await says(head(K.play.status.held));
    setSlider(K.play.held, 0);
    setSlider(K.play.friction, 0.3);
    await says(head(K.play.status.locks));
  });

  it("holds a free end no harder than the rope is pulled", async () => {
    renderWithProviders(<KnotsPage />);
    await drawn(K.view_knot.reef);
    setSlider(K.play.held, 80);
    setSlider(K.play.pull, 20);
    await waitFor(() => expect(sliderText(K.play.held)).toContain("20"));
  });

  it("proves the trefoil knotted by three colours, and never the ring", async () => {
    renderWithProviders(<KnotsPage />);
    await drawn(K.view_closed.trefoil);
    expect(screen.getByText(K.colours.status.one)).toBeInTheDocument();
    paint(2, 1);
    expect(screen.getByText(K.colours.status.broken)).toBeInTheDocument();
    paint(3, 2);
    expect(screen.getByText(K.colours.status.proven)).toBeInTheDocument();
    pick(K.colours.ring);
    expect(await drawn(K.view_closed.ring)).toBeInTheDocument();
    expect(screen.getByText(K.colours.status.broken)).toBeInTheDocument();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<KnotsPage />);
    await drawn(K.view_knot.reef);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(await drawn(K.view_knot.granny)).toBeInTheDocument();
    await says(head(K.play.status.locks));
    act(() => fireEvent.click(buttons[1]));
    await says(head(K.play.status.slips));
    act(() => fireEvent.click(buttons[2]));
    expect(await drawn(K.view_knot.reef)).toBeInTheDocument();
    await says("32.5 N");
  });

  it("previews the knot alone, no controls", async () => {
    renderWithProviders(<KnotsPreview paused />);
    expect(await drawn(K.view_knot.reef)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
