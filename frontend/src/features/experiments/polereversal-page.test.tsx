/**
 * The page about the compass that turns round against the engine's defaults (`src/test/experiments.ts`): the floor and the ship, every equation
 * explained, each of the page's sentences at a setting that gives it, the scale that follows the ridge's speed, both runs from their start to
 * their end, the check cases' "Set it up", and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PolereversalPage, PolereversalPreview } from "./polereversal-page";

const X = E.polereversal;
const S = X.play.status;
/** Without the hard spaces, and without the figure spaces that keep a running number's room. */
const plain = (text: string | null | undefined) =>
  (text ?? "").replaceAll(/[\u2007\u202f]/g, "").replaceAll("\u00a0", " ");
/** The kit's tiles have empty status regions of their own, so the page's line is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) => {
  const words = Object.entries(values).reduce((text, [name, value]) => text.replaceAll(`{{${name}}}`, value), line);
  return waitFor(() => expect(lines()).toContain(plain(words)));
};
const sea = () => screen.findByRole("img", { name: X.view_sea });
const discs = () => screen.findByRole("img", { name: X.view_discs });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};

/** Frames by hand, each a twentieth of a second: the page's loop counts no longer step. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (seconds: number) => {
  for (let i = 0; i < seconds * 20; i += 1) {
    act(() => {
      now += 50;
      const due = frames;
      frames = [];
      due.forEach((frame) => frame(now));
    });
  }
};

beforeEach(() => {
  mockExperiments();
  frames = [];
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("the compass that turns round", () => {
  it("draws today's floor with the ship, every equation explained, and three ridges", async () => {
    renderWithProviders(<PolereversalPage />);
    expect(await sea()).toBeInTheDocument();
    expect(screen.getByTestId("ship")).toBeInTheDocument();
    // Twenty-three reversals: twenty-four stripes on each side.
    expect(screen.getAllByTestId("stripe")).toHaveLength(24);
    // Three in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.south, { age: "2.40" });
    const table = screen.getByRole("table", { name: X.sweet.table.caption });
    expect(within(table).getByText("9.7")).toBeInTheDocument();
    expect(within(table).getByText("58.0")).toBeInTheDocument();
  });

  it("says what lies beneath the ship, at every kind of place", async () => {
    renderWithProviders(<PolereversalPage />);
    await sea();
    setSlider(X.play.ship, 0);
    await says(S.here);
    setSlider(X.play.ship, 5);
    await says(S.north, { age: "0.40" });
    setSlider(X.play.ship, 80);
    await says(S.older, { span: "6" });
  });

  it("keeps the ship on the floor drawn when a slower ridge brings a finer scale", async () => {
    renderWithProviders(<PolereversalPage />);
    await sea();
    setSlider(X.play.rate, 15);
    setSlider(X.play.ship, 400);
    await says(S.south, { age: "5.33" });
    setSlider(X.play.rate, 2.5);
    await waitFor(() => expect(sliderText(X.play.ship)).toMatch(/^90/));
  });

  it("lets six million years pass, without the ship until today", async () => {
    renderWithProviders(<PolereversalPage />);
    await sea();
    press(PLAY.restart);
    await says(S.past_south, { age: "6.00", turns: "0" });
    expect(screen.queryByTestId("ship")).not.toBeInTheDocument();
    passSeconds(32);
    await says(S.south, { age: "2.40" });
    expect(screen.getByTestId("ship")).toBeInTheDocument();
  }, 180_000);

  it("shows today at once when the ship is moved during the run", async () => {
    renderWithProviders(<PolereversalPage />);
    await sea();
    press(PLAY.restart);
    passSeconds(1);
    setSlider(X.play.ship, 5);
    await says(S.north, { age: "0.40" });
  });

  it("runs the two discs and says how often their current reverses", async () => {
    renderWithProviders(<PolereversalPage />);
    await sea();
    pick(X.play.parts.discs);
    expect(await discs()).toBeInTheDocument();
    await says(S.parted, { turns: "12", time: "59.4" });
    setSlider(X.play.apart, 1);
    await says(S.none);
    setSlider(X.play.apart, 1.25);
    await says(S.shared, { turns: "4" });
    press(PLAY.restart);
    await says(S.run_same, { time: "0.0", turns: "0" });
  });

  it("sets the check cases up in their part of the page", async () => {
    renderWithProviders(<PolereversalPage />);
    await sea();
    await setUp(4);
    expect(await discs()).toBeInTheDocument();
    await says(S.none);
    await setUp(1);
    expect(await sea()).toBeInTheDocument();
    await says(S.south, { age: "4.00" });
  });

  it("previews the floor, no controls", async () => {
    renderWithProviders(<PolereversalPreview paused />);
    expect(await sea()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
