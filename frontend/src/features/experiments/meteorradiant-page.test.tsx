/**
 * The page of the Perseids' radiant against the engine's defaults (`src/test/experiments.ts`): an hour of meteors in the picture and from the
 * side, every equation explained; the paths drawn on backwards to their point; the point outside the picture and behind the camera; meteors
 * that fly each their own way; a brighter sky; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the whole hour stands there at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MeteorradiantPage, MeteorradiantPreview } from "./meteorradiant-page";

const X = E.meteorradiant;
const { status, tiles } = X.play;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (line: string, values: Record<string, string>) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(
      plain(fill(line, values)),
    ),
  );
const sky = () => screen.findByRole("img", { name: X.view_sky });
const lines = () => screen.getByRole("switch", { name: X.play.lines });
const NIGHT = { clock: "02:00", height: "56" };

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

describe("shooting stars from one point", () => {
  it("draws the sky, the side, the sight lines and the night's numbers, every equation explained", async () => {
    renderWithProviders(<MeteorradiantPage />);
    expect(await sky()).toBeInTheDocument();
    for (const name of [X.view_side, X.view_back, X.view_rate]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(status.in, NIGHT);
  });

  it("names the point only once the paths are drawn on backwards, and keeps the whole hour after a restart", async () => {
    renderWithProviders(<MeteorradiantPage />);
    const picture = await sky();
    expect(picture).not.toHaveTextContent(X.sky.point);
    act(() => fireEvent.click(lines()));
    await waitFor(() => expect(picture).toHaveTextContent(X.sky.point));
    const drawn = picture.querySelectorAll("path").length;
    act(() => fireEvent.click(screen.getByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.restart })));
    expect(picture.querySelectorAll("path")).toHaveLength(drawn);
  });

  it("says where the point is when one turns round, and early in the night", async () => {
    renderWithProviders(<MeteorradiantPage />);
    await sky();
    setSlider(X.play.look_deg, "230");
    await says(status.outside, NIGHT);
    setSlider(X.play.hours, "-3");
    setSlider(X.play.look_deg, "205");
    await says(status.behind, { clock: "21:00", height: "23" });
  });

  it("finds no common point when each flies its own way", async () => {
    renderWithProviders(<MeteorradiantPage />);
    const picture = await sky();
    act(() => fireEvent.click(lines()));
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.flights.any })));
    await says(status.any, NIGHT);
    expect(picture).not.toHaveTextContent(X.sky.point);
    expect(screen.getAllByText(tiles.own)).toHaveLength(3);
  });

  it("draws fewer under a brighter sky", async () => {
    renderWithProviders(<MeteorradiantPage />);
    await sky();
    const side = screen.getByRole("img", { name: X.view_side });
    // A small circle at the end of every path, and the visitor's head.
    expect(side.querySelectorAll("circle")).toHaveLength(83);
    setSlider(X.play.limit_mag, "5");
    await waitFor(() => expect(side.querySelectorAll("circle")).toHaveLength(26));
  });

  it("sets up a check case, its paths drawn on backwards", async () => {
    renderWithProviders(<MeteorradiantPage />);
    await sky();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    // The second: solar midnight.
    act(() => fireEvent.click(buttons[1]));
    await says(status.in, { clock: "00:00", height: "40" });
    expect(lines()).toBeChecked();
  });

  it("previews the sky with its point, no controls", async () => {
    renderWithProviders(<MeteorradiantPreview paused />);
    expect(await sky()).toHaveTextContent(X.sky.point);
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
