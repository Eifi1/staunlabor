/**
 * The page of the bump in the data against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; at first the bump is only asked about; with ten times the data the particle stands out;
 * without a particle nothing does; another draw; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom all data are there at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DatabumpPage, DatabumpPreview } from "./databump-page";

const X = E.databump;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const bump = (at: string, sigma: string) => fill(S.bump, { at, sigma });
const counts = () => screen.findByRole("img", { name: X.view_counts });
const go = (name: string = PLAY.start) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** The page's own line among the status regions (the stat tiles have empty ones), its hard spaces kept. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));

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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("the bump in the data", () => {
  it("shows the data of 2012, every equation explained, and asks whether the bump is the particle", async () => {
    renderWithProviders(<DatabumpPage />);
    await counts();
    expect(screen.getByRole("img", { name: X.view_sigma })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_searches })).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(`${bump("145.0", "2.5")} ${S.guess}`);
  });

  it("finds the particle with ten times the data", async () => {
    renderWithProviders(<DatabumpPage />);
    await counts();
    go();
    await says(`${bump("126.5", "7.7")} ${S.found} ${fill(S.there, { mass: "126.5" })}`);
    expect(sliderText(X.play.data)).toMatch(/^10\.0\b/);
  });

  it("says that the first bump is chance's once the reader has set the data, and hints before it finds", async () => {
    renderWithProviders(<DatabumpPage />);
    await counts();
    setSlider(X.play.data, "2");
    setSlider(X.play.data, "1");
    await says(`${bump("145.0", "2.5")} ${S.weak} ${fill(S.elsewhere, { mass: "126.5" })}`);
    setSlider(X.play.data, "3");
    await says(`${bump("126.5", "4.1")} ${S.hint} ${fill(S.there, { mass: "126.5" })}`);
  });

  it("finds nothing where there is no particle", async () => {
    renderWithProviders(<DatabumpPage />);
    await counts();
    setSlider(X.play.strength, "0");
    // The first summer's data stand already, so the run goes on rather than begins.
    go(PLAY.run);
    await says(`${bump("144.0", "2.2")} ${S.weak} ${S.none}`);
  });

  it("draws new collisions", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    renderWithProviders(<DatabumpPage />);
    await counts();
    act(() => fireEvent.click(screen.getByRole("button", { name: X.play.again })));
    await waitFor(() =>
      expect(
        screen.getAllByRole("status").some((element) => element.textContent?.startsWith(bump("145.0", "2.5"))),
      ).toBe(false),
    );
  });

  it("sets up the data with which the bump passes five sigma", async () => {
    renderWithProviders(<DatabumpPage />);
    await counts();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(X.play.data)).toMatch(/^4\.2\b/));
    await says(`${bump("126.5", "5.0")} ${S.found} ${fill(S.there, { mass: "126.5" })}`);
  });

  it("previews the counting, no controls", async () => {
    renderWithProviders(<DatabumpPreview paused />);
    expect(await counts()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
