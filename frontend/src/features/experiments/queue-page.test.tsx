/**
 * The page on why one always waits against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the three drawings, every equation
 * explained; the start, whose till has six minutes an hour to spare; the day run
 * to its end and another one; the same by the clock; one line against a line at
 * each till; a shop that cannot keep up; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so the clock stands until
 * Start is pressed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { QueuePage, QueuePreview } from "./queue-page";

const X = E.queue;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const said = (key: keyof typeof X.play.status, values: Record<string, string> = {}) => fill(X.play.status[key], values);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const shop = () => screen.findByRole("img", { name: X.view_shop });
/** A figure's tile, by its label: everything it says. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";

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

describe("why one always waits", () => {
  it("draws the shop, the day and the trick, every equation explained, an empty shop at first", async () => {
    renderWithProviders(<QueuePage />);
    await shop();
    for (const name of [X.view_day, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Six in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(sliderText(X.play.arrivals)).toMatch(/^54\b/);
    expect(screen.getByText(fill(X.scene.count, { n: "0", waiting: "0" }))).toBeInTheDocument();
    expect(screen.getByText(X.scene.idle)).toBeInTheDocument();
    expect(screen.getByText(said("spare", { spare: "6", must: "90" }))).toBeInTheDocument();
    expect(tile(X.play.people_tile)).toContain("9.0");
  });

  it("runs the day to closing time, and another day in the same shop", async () => {
    renderWithProviders(<QueuePage />);
    await shop();
    press(X.play.close);
    await waitFor(() => expect(screen.getByText(said("closed", { today: "7.6", people: "9.0" }))).toBeInTheDocument());
    expect(screen.getByText(fill(X.scene.clock, { clock: "10:00" }))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: X.play.close })).toBeDisabled();
    expect(tile(X.play.came_tile)).toContain("559");
    press(X.play.another);
    press(X.play.close);
    await waitFor(() => expect(tile(X.play.came_tile)).toContain("540"));
  });

  it("lets nobody wait by the clock, however busy the till, until more come than it can serve", async () => {
    renderWithProviders(<QueuePage />);
    await shop();
    choose(X.play.by_clock);
    await waitFor(() => expect(screen.getByText(said("clock", { busy: "90" }))).toBeInTheDocument());
    expect(tile(X.play.must_tile)).toContain("0");
    expect(screen.getByText(X.chart.caption_clock)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: X.play.another })).toBeDisabled();
    // Neither a mean of all days nor a long run beside the one course there is.
    expect(screen.queryByText(X.chart.all_days)).not.toBeInTheDocument();
    setSlider(X.play.arrivals, 61);
    await waitFor(() => expect(screen.getByText(said("over"))).toBeInTheDocument());
    choose(X.play.by_chance);
    setSlider(X.play.arrivals, 60);
    await waitFor(() => expect(screen.getByText(said("full"))).toBeInTheDocument());
    expect(tile(X.play.people_tile)).toContain(X.play.endless);
  });

  it("offers one line or a line at each once there are two tills, and says what the other would bring", async () => {
    renderWithProviders(<QueuePage />);
    await shop();
    expect(screen.queryByRole("radio", { name: X.play.each_line })).not.toBeInTheDocument();
    setSlider(X.play.tills, 2);
    await waitFor(() => expect(tile(X.play.people_tile)).toContain("1.1"));
    setSlider(X.play.arrivals, 108);
    await waitFor(() => expect(tile(X.play.other_each_tile)).toContain("18.0"));
    expect(tile(X.play.people_tile)).toContain("9.5");
    choose(X.play.each_line);
    await waitFor(() => expect(tile(X.play.other_one_tile)).toContain("9.5"));
    expect(tile(X.play.wait_tile)).toContain("9.0");
    // Back to one till: as many come as it can take at most.
    setSlider(X.play.tills, 1);
    await waitFor(() => expect(sliderText(X.play.arrivals)).toMatch(/^66\b/));
  });

  it("says so where hardly anybody has to wait", async () => {
    renderWithProviders(<QueuePage />);
    await shop();
    setSlider(X.play.tills, 4);
    setSlider(X.play.arrivals, 10);
    await waitFor(() => expect(screen.getByText(said("easy", { spare: "57.5" }))).toBeInTheDocument());
  });

  it("sets up the check cases: two tills with a tenth of a till to spare, and one till again", async () => {
    renderWithProviders(<QueuePage />);
    await shop();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(X.play.arrivals)).toMatch(/^114\b/));
    expect(sliderText(X.play.tills)).toMatch(/^2\b/);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(X.play.arrivals)).toMatch(/^40\b/));
    expect(sliderText(X.play.tills)).toMatch(/^1\b/);
  });

  it("lets the shop's clock run once it is started, and from the opening again after closing", async () => {
    renderWithProviders(<QueuePage />);
    await shop();
    const opening = fill(X.scene.clock, { clock: "0:00" });
    press("Start");
    await waitFor(() => expect(screen.queryByText(opening)).not.toBeInTheDocument(), { timeout: 60_000 });
    press(X.play.close);
    press("Start");
    await waitFor(() => expect(screen.queryByText(fill(X.scene.clock, { clock: "10:00" }))).not.toBeInTheDocument());
  }, 180_000);

  it("previews the shop with people in it, no controls", async () => {
    renderWithProviders(<QueuePreview paused />);
    expect(await shop()).toBeInTheDocument();
    expect(screen.getByText(fill(X.scene.clock, { clock: "8:00" }))).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
