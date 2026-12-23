/**
 * How fast rain falls, the page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the falling drops, the chart and the
 * trick's drawing, every equation explained; the 2 mm drop waiting at 2000 m,
 * 24.1 km/h at the ground and 713 without air; let go, the air carries it; from the
 * roof it gains speed nearly all the way, to 23.9 km/h; a new size puts it back up;
 * a check case's "Set it up"; and the preview.
 *
 * The film runs on once started, so a status that names a speed is matched by its
 * words, not its figures.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RaindropPage, RaindropPreview } from "./raindrop-page";

const R = E.raindrop;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: what the drop does. */
const status = () => screen.getAllByRole("status").find((element) => /mm|km\/h/.test(element.textContent ?? ""));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: R.view_scene });
/** A status line with its changing figures as any number. */
const shaped = (line: string) =>
  new RegExp(`^${line.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\{\\\{\w+\\\}\\\}/g, "[\\d.,]+")}$`);
/** A figure shown somewhere on the page: in a tile or a drawing. */
const shows = (text: string) => screen.queryAllByText(text).length > 0;

beforeEach(() => {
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

describe("how fast rain falls", () => {
  it("draws the drops, the chart and the trick, every equation explained, the drop waiting", async () => {
    renderWithProviders(<RaindropPage />);
    await scene();
    expect(screen.getByRole("img", { name: R.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: R.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toHaveTextContent(fill(R.play.status.ready, { d: "2", h: "2,000" }));
    expect(shows("24.1") && shows("713") && shows("5.60")).toBe(true);
    expect(screen.getByText(R.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(R.model.numbers)).toBeInTheDocument();
  });

  it("lets the drops go from the cloud, the air soon carrying them", async () => {
    renderWithProviders(<RaindropPage />);
    await scene();
    press("Start");
    // 300 seconds in six: the first two, while it gains speed, pass in a twentieth of one.
    await waitFor(() => expect(status()?.textContent).toMatch(shaped(R.play.status.carried)));
  });

  it("from a roof the drop arrives at 23.9 km/h and gains speed nearly all the way", async () => {
    renderWithProviders(<RaindropPage />);
    await scene();
    press(R.play.eaves);
    await waitFor(() => expect(status()?.textContent).toMatch(shaped(R.play.status.gaining)));
    expect(shows("23.9")).toBe(true);
    press(R.play.cloud);
    await waitFor(() => expect(shows("23.9")).toBe(false));
  });

  it("a new size puts the drop back up, waiting", async () => {
    renderWithProviders(<RaindropPage />);
    await scene();
    setSlider(R.play.size, "5");
    await waitFor(() => expect(status()).toHaveTextContent(fill(R.play.status.ready, { d: "5", h: "2,000" })));
    expect(shows("33.0")).toBe(true);
  });

  it("sets up a case: the cloud droplet, let go", async () => {
    renderWithProviders(<RaindropPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(shows("0.0432")).toBe(true));
  });

  it("previews the falling drops, no controls", async () => {
    renderWithProviders(<RaindropPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
