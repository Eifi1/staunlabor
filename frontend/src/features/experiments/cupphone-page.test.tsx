/**
 * The page of the voice on a thread against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the views, every equation explained; the thread that carries, the one held by a hand, the
 * slack one and the one lying on the ground, the loud voice that is heard both ways and the faint one that is not; the check
 * cases' "Set it up"; the film; and the preview.
 *
 * But for the film the page is read for a reader who asked for reduced motion.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CupphonePage, CupphonePreview } from "./cupphone-page";
import { useTried } from "./tried";

const G = E.cupphone;
const STATUS = G.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: G.view_scene });
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));
const press = (name: string) => act(() => fireEvent.click(screen.getByText(name)));

/** The pull is typed: its track is logarithmic. */
function typePull(value: string) {
  const box = screen.getByRole("textbox", { name: `${G.play.pull} (N)` });
  fireEvent.change(box, { target: { value } });
  fireEvent.blur(box);
}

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

describe("the voice on a thread", () => {
  it("draws both ways of the voice, the levels and the measured pulls, every equation explained", async () => {
    renderWithProviders(<CupphonePage />);
    await scene();
    for (const name of [G.view_levels, G.view_pull]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the background, six check cases.
    expect(legends()).toHaveLength(11);
    await says(fill(STATUS.heard, { thread: "65", air: "15" }));
    // The still picture has the jolt on its way along the thread.
    expect(screen.getByTestId("jolt")).toBeInTheDocument();
    expect(screen.getByTestId("over-thread")).toBeInTheDocument();
  });

  it("falls silent when a hand holds the thread and when it hangs slack", async () => {
    renderWithProviders(<CupphonePage />);
    await scene();
    press(G.play.threads.held);
    await says(fill(STATUS.held, { air: "15" }));
    expect(screen.getByTestId("hand")).toBeInTheDocument();
    expect(screen.queryByTestId("over-thread")).not.toBeInTheDocument();
    press(G.play.threads.slack);
    await says(fill(STATUS.slack, { air: "15" }));
    expect(screen.getByTestId("lying")).toBeInTheDocument();
    expect(screen.queryByTestId("hand")).not.toBeInTheDocument();
  });

  it("lies on the ground when it is long and hardly pulled", async () => {
    renderWithProviders(<CupphonePage />);
    await scene();
    setSlider(G.play.length, "100");
    typePull("0.5");
    await says(fill(STATUS.ground, { longest: "86", air: "5" }));
    expect(screen.getByTestId("lying")).toBeInTheDocument();
  });

  it("is heard both ways when the voice is loud, and lost when it is faint and the pull hard", async () => {
    renderWithProviders(<CupphonePage />);
    await scene();
    setSlider(G.play.level, "60");
    await says(fill(STATUS.both, { thread: "80", air: "30" }));
    setSlider(G.play.level, "21");
    typePull("9.8");
    await says(fill(STATUS.faint, { thread: "23", air: "−9" }));
  });

  it("sets up the echo's thread", async () => {
    renderWithProviders(<CupphonePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(G.play.length)).toMatch(/^60/));
  });

  it("sends the voice out where motion is welcome", async () => {
    reduceMotion(false);
    renderWithProviders(<CupphonePage />);
    await scene();
    await waitFor(() => expect(screen.getByTestId("wave")).toBeInTheDocument(), { timeout: 60_000 });
    const first = screen.getByTestId("wave").getAttribute("r");
    await waitFor(() => expect(screen.getByTestId("wave").getAttribute("r")).not.toBe(first), { timeout: 60_000 });
  }, 180_000);

  it("previews the voice on its two ways, no controls", async () => {
    renderWithProviders(<CupphonePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
