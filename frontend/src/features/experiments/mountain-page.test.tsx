/**
 * Why it is colder on the mountain, the page against a mocked engine whose
 * answer is the real engine's (`src/test/experiments.ts`): the mountain and the
 * trick's drawing, every equation explained; the parcel ready in the valley at
 * Zürich's 9.8 °C and 76 %, the cloud base at 1058 m, −3.8 °C at the summit,
 * 15.3 °C back, 5.5 K warmer; started, it rises; clear air makes no cloud and
 * no Föhn; a check case's "Set it up"; and the preview.
 *
 * The twin waits for its first press; once it runs, the parcel climbs at a
 * quarter of its way a second, so a status that names its height is matched by
 * its words, not its figures.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MountainPage, MountainPreview } from "./mountain-page";

const M = E.mountain;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: where the parcel is. */
const status = () => screen.getAllByRole("status").find((element) => /°C/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });
/** A status line with its changing figures as any number. */
const shaped = (line: string) =>
  new RegExp(`^${line.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\{\\\{\w+\\\}\\\}/g, "[−\\d.,]+")}$`);
/** A figure shown somewhere on the page: in a tile or the drawing. */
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

describe("why it is colder on the mountain", () => {
  it("draws the mountain and the trick, every equation explained, the parcel ready in Zürich", async () => {
    renderWithProviders(<MountainPage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(fill(M.play.status.ready, { t: "9.8", rh: "76" }));
    expect(screen.getByText(M.model.base_numbers)).toBeInTheDocument();
    expect(screen.getByText(M.sweet.numbers)).toBeInTheDocument();
    expect(shows("1,058") && shows("−3.8") && shows("15.3") && shows("5.5") && shows("2.21")).toBe(true);
    expect(screen.getByText(fill(M.scene.base, { z: "1,058" }))).toBeInTheDocument();
    expect(screen.queryByText(M.play.clear, { exact: false })).not.toBeInTheDocument();
  });

  it("sends the parcel up the slope", async () => {
    renderWithProviders(<MountainPage />);
    await scene();
    press("Start");
    await waitFor(() => expect(status()).toMatch(shaped(M.play.status.rising)));
  });

  it("clear air makes no cloud and comes back as warm as it rose", async () => {
    renderWithProviders(<MountainPage />);
    await scene();
    setSlider(M.play.humidity, "30");
    await waitFor(() => expect(screen.getByText(fill(M.play.clear, { z: "2,603" }))).toBeInTheDocument());
    expect(screen.queryByText(fill(M.scene.base, { z: "2,603" }))).not.toBeInTheDocument();
  });

  it("sets up a case: saturated at the sea the parcel starts in its cloud", async () => {
    renderWithProviders(<MountainPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toMatch(shaped(M.play.status.cloud)));
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toMatch(shaped(M.play.status.rising)));
  });

  it("previews the parcel over the mountain, no controls", async () => {
    renderWithProviders(<MountainPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
