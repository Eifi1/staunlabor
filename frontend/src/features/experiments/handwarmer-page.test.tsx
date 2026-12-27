/**
 * The page of the bag that rusts to keep warm against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the bag shut airtight by a check case, and opened
 * again; colder surroundings; what the tiles say; the run; and the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion, for whom a check case does not start the
 * clock.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HandwarmerPage, HandwarmerPreview } from "./handwarmer-page";

const H = E.handwarmer;
const STATUS = H.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** As the library reads a text: its hard spaces as plain ones. */
const plain = (line: string) => line.replace(/\u00a0/g, " ");
const click = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: H.view_scene });
/** One of the page's status regions says it (the notice that nobody has checked it is one too). */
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
  mockExperiments();
  reduceMotion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the bag that rusts to keep warm", () => {
  it("draws the bag, its temperature and the three cloths, every equation explained", async () => {
    renderWithProviders(<HandwarmerPage />);
    await scene();
    for (const name of [H.view_temp, H.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(fill(STATUS.start, { t: "30.0" }));
    expect(screen.getByTestId("air")).toBeInTheDocument();
    expect(screen.queryByTestId("airtight")).not.toBeInTheDocument();
  });

  it("rusts no more once it is shut airtight, and goes on when it is opened", async () => {
    renderWithProviders(<HandwarmerPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    // The last case: shut after 3 h, looked at 20 minutes later.
    act(() => fireEvent.click(buttons[5]));
    await says(fill(STATUS.shut, { t: "32.8", iron: "17.8" }));
    expect(screen.getByTestId("airtight")).toBeInTheDocument();
    expect(screen.queryByTestId("air")).not.toBeInTheDocument();
    expect(screen.getByTestId("shut-hours")).toBeInTheDocument();
    click(H.play.unpack);
    await waitFor(() => expect(screen.queryByTestId("airtight")).not.toBeInTheDocument());
    expect(screen.getByTestId("air")).toBeInTheDocument();
    expect(screen.getByTestId("shut-hours")).toBeInTheDocument();
  });

  it("never gets to 40 °C in the cold", async () => {
    renderWithProviders(<HandwarmerPage />);
    await scene();
    expect(screen.queryByText(plain(H.play.average_note))).not.toBeInTheDocument();
    setSlider(H.play.around, "0");
    await says(fill(STATUS.start, { t: "0.0" }));
    expect(screen.getByText(plain(H.play.average_note))).toBeInTheDocument();
  });

  it("says when a bag is still warm as the clock stops", async () => {
    renderWithProviders(<HandwarmerPage />);
    await scene();
    expect(screen.queryByText(plain(H.play.warm_note))).not.toBeInTheDocument();
    setSlider(H.play.iron, "40");
    setSlider(H.play.air, "1");
    await waitFor(() => expect(screen.getByText(plain(H.play.warm_note))).toBeInTheDocument());
  });

  it("warms up where motion is welcome", async () => {
    reduceMotion(false);
    renderWithProviders(<HandwarmerPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    act(() => fireEvent.click(buttons[0]));
    // An hour of the bag in a second: it is above 40 °C after six and a half minutes.
    const warm = new RegExp(`^${STATUS.warm.split("{{t}}")[0]}`);
    await waitFor(
      () => expect(screen.getAllByRole("status").some((status) => warm.test(status.textContent ?? ""))).toBe(true),
      { timeout: 60_000 },
    );
  }, 180_000);

  it("previews the bag, no controls", async () => {
    renderWithProviders(<HandwarmerPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
