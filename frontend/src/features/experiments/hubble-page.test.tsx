/**
 * Everything flies away from us, the page against a mocked engine whose answer
 * is the real engine's (`src/test/experiments.ts`): the field, its law, Hubble's
 * nebulae and the trick drawn, every equation explained; from another home the
 * same law; back in time all distances half; with motions of their own scatter,
 * and from another home some that come nearer; a tap in the picture; the reader's
 * line too flat, too steep, best; a check case's "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HubblePage, HubblePreview } from "./hubble-page";

const T = E.hubble;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const sky = () => screen.findByRole("img", { name: T.view_sky });
const says = (line: string) => screen.getAllByRole("status").some((element) => element.textContent === line);
const clock = () => Number(screen.getByRole<HTMLInputElement>("slider", { name: T.play.ago }).value);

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

describe("everything flies away from us", () => {
  it("draws the field, the law, Hubble's nebulae and the trick, every equation explained", async () => {
    renderWithProviders(<HubblePage />);
    await sky();
    for (const name of [T.view_law, T.view_nebulae, T.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the background, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(says(fill(T.play.status.first, { n: "69" }))).toBe(true);
    expect(screen.getAllByText("13.8").length).toBeGreaterThan(0);
  });

  it("sees the same from another galaxy", async () => {
    renderWithProviders(<HubblePage />);
    await sky();
    press(T.play.next);
    await waitFor(() =>
      expect(screen.getAllByRole("status")[0].textContent).toContain(T.play.status.other.split("{{n}}")[0]),
    );
    expect(screen.getAllByText("67.4").length).toBeGreaterThan(0);
  });

  it("makes the galaxy nearest to a tap home", async () => {
    renderWithProviders(<HubblePage />);
    const picture = await sky();
    const ring = () => picture.querySelector("circle[r='9']")!.getAttribute("cx");
    const before = ring();
    // jsdom lays nothing out: the drawing stands on the screen in its own units.
    vi.stubGlobal(
      "DOMPoint",
      class {
        constructor(
          readonly x: number,
          readonly y: number,
        ) {}
        matrixTransform() {
          return this;
        }
      },
    );
    Object.assign(picture, { getScreenCTM: () => ({ inverse: () => null }) });
    act(() => fireEvent.click(picture, { clientX: 60, clientY: 60 }));
    await waitFor(() => expect(ring()).not.toBe(before));
  });

  it("goes back until all distances were half of today's, and starts there again", async () => {
    renderWithProviders(<HubblePage />);
    await sky();
    setSlider(T.play.ago, "8");
    await waitFor(() => expect(says(fill(T.play.status.past, { t: "8.00", percent: "49.7", then: "122" }))).toBe(true));
    setSlider(T.play.ago, "0");
    await waitFor(() => expect(clock()).toBe(0));
    press("Start again");
    await waitFor(() => expect(clock()).toBeGreaterThan(7));
  });

  it("scatters the dots with motions of their own, and from elsewhere some come nearer", async () => {
    renderWithProviders(<HubblePage />);
    await sky();
    setSlider(T.play.own, "300");
    await waitFor(() => expect(says(fill(T.play.status.scatter, { slope: "65.1", h0: "67.4" }))).toBe(true));
    const nearing = T.play.status.nearing.split("{{k}}")[0];
    for (let tries = 0; tries < 25 && !screen.getAllByRole("status")[0].textContent?.startsWith(nearing); tries += 1) {
      press(T.play.next);
    }
    expect(screen.getAllByRole("status")[0].textContent?.startsWith(nearing)).toBe(true);
  });

  it("takes the Cepheids' constant for Planck's: a younger universe", async () => {
    renderWithProviders(<HubblePage />);
    await sky();
    press(T.play.cepheids);
    await waitFor(() => expect(screen.getAllByText("12.7").length).toBeGreaterThan(0));
    press(T.play.planck);
    await waitFor(() => expect(screen.queryAllByText("12.7")).toHaveLength(0));
  });

  it("judges the reader's line through Hubble's nebulae", async () => {
    renderWithProviders(<HubblePage />);
    await sky();
    const both = (key: "best" | "flat" | "steep", rest: "old" | "young", line: string, t: string) =>
      says(`${fill(T.old.status[key], { line })} ${fill(T.old.status[rest], { t })}`);
    expect(both("flat", "old", "200", "4.9")).toBe(true);
    setSlider(T.old.line, "650");
    await waitFor(() => expect(both("steep", "young", "650", "1.5")).toBe(true));
    press(T.old.best);
    await waitFor(() => expect(both("best", "young", "424", "2.3")).toBe(true));
  });

  it("sets up a case: half the distances", async () => {
    renderWithProviders(<HubblePage />);
    await sky();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(clock()).toBeCloseTo(7.95));
  });

  it("previews the field alone, no controls", async () => {
    renderWithProviders(<HubblePreview paused />);
    expect(await sky()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
