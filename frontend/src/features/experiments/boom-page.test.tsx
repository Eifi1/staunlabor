/**
 * The page of the bang that flies along against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the views, every equation explained; the visitor's bang, 50 seconds after the
 * aeroplane; a flight too slow for the ground, one too slow for a cone; air of one temperature; the check
 * cases' "Set it up"; the run; and the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion, for whom it stands two seconds
 * after the visitor's bang.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BoomPage, BoomPreview } from "./boom-page";
import { useTried } from "./tried";

const B = E.boom;
const STATUS = B.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const side = () => screen.findByRole("img", { name: B.view_side });
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));

function reduceMotion(reduced: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  reduceMotion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the bang that flies along", () => {
  it("draws the flight from the side and from above and the circles, every equation explained", async () => {
    renderWithProviders(<BoomPage />);
    await side();
    for (const name of [B.view_carpet, B.view_circles]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(STATUS.heard, { s: "50", km: "29" }));
    expect(screen.getByText(fill(B.scene.wide, { km: "89" }))).toBeInTheDocument();
  });

  it("lets three places hear it one after the other", async () => {
    renderWithProviders(<BoomPage />);
    await side();
    // Two seconds after the visitor's bang: the first place heard it 44 s ago, the last not yet.
    expect(screen.getByTestId("place-before")).toHaveTextContent(fill(B.scene.ago, { s: "44" }));
    expect(screen.getByTestId("place-you")).toHaveTextContent(B.scene.bang);
    expect(screen.getByTestId("place-after")).toHaveTextContent(B.scene.quiet);
  });

  it("brings no bang to the ground a little above Mach 1, and has no cone below it", async () => {
    renderWithProviders(<BoomPage />);
    await side();
    setSlider(B.play.height, "11");
    setSlider(B.play.mach, "1.1");
    await says(fill(STATUS.turned, { turn: "4.0" }));
    expect(screen.getByText(B.scene.turns)).toBeInTheDocument();
    expect(screen.getByText(B.scene.none)).toBeInTheDocument();
    setSlider(B.play.mach, "1");
    await says(STATUS.slow);
    expect(screen.queryByTestId("edge")).not.toBeInTheDocument();
  });

  it("has a strip without an edge in air equally warm everywhere", async () => {
    renderWithProviders(<BoomPage />);
    await side();
    pick(B.play.air_even);
    await says(fill(STATUS.heard, { s: "46", km: "31" }));
    expect(screen.getByText(B.scene.endless)).toBeInTheDocument();
  });

  it("sets up the checks' flights", async () => {
    renderWithProviders(<BoomPage />);
    await side();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(fill(STATUS.turned, { turn: "0.3" }));
    act(() => fireEvent.click(buttons[4]));
    await says(fill(STATUS.heard, { s: "25", km: "17" }));
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(B.play.mach)).toMatch(/^2\.92/));
  });

  it("flies by itself where motion is welcome", async () => {
    reduceMotion(false);
    renderWithProviders(<BoomPage />);
    await side();
    await says(STATUS.coming);
    const plane = () => screen.getByTestId("plane").parentElement?.getAttribute("transform");
    const first = plane();
    await waitFor(() => expect(plane()).not.toBe(first), { timeout: 60_000 });
  }, 180_000);

  it("previews the flight, no controls", async () => {
    renderWithProviders(<BoomPreview paused />);
    expect(await side()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
