/**
 * The page of the magnet that shoots against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation
 * explained; the first ball that sends the last one off, the second that does nothing, the reset by hand; a harder push against the
 * row as it stands; a row of steel alone; a row with no room left; a shot frame by frame; the check cases' "Set it up"; and the
 * preview.
 *
 * Most is read for a reader who asked for reduced motion, for whom a shot is over at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GaussgunPage, GaussgunPreview } from "./gaussgun-page";
import { useTried } from "./tried";

const S = E.gaussgun;
const T = S.play.status;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const n = (value: number, digits: number) => formatNumber(value, digits, "en");
/** What stands in the page's own status line; the kit's tiles have empty ones of their own. */
const texts = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (text: string) => waitFor(() => expect(texts()).toContain(text));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const row = () => screen.findByRole("img", { name: S.view_row });
const ready = (front: number, behind: number) => fill(T.ready, { front: String(front), behind: String(behind) });
const flew = fill(T.times, { exit: n(1.6, 2), times: n(16, 1), push: n(0.1, 2) });

function askForMotion(reduced: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  askForMotion(true);
});
afterEach(() => vi.unstubAllGlobals());

describe("the magnet that shoots", () => {
  it("opens with the ball waiting, the drawings there and every equation explained", async () => {
    renderWithProviders(<GaussgunPage />);
    expect(await row()).toBeInTheDocument();
    // Far off, the ball's energy is naught without a sign.
    expect(await row()).not.toHaveTextContent("−0.0");
    for (const name of [S.view_stages, S.view_blow]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(screen.getAllByTestId("magnet")).toHaveLength(1);
    expect(screen.getAllByTestId("steel")).toHaveLength(2);
    await says(ready(0, 3));
  });

  it("sends the last ball off 16 times as fast, but no second one until the row is set back", async () => {
    renderWithProviders(<GaussgunPage />);
    await row();
    press(S.play.send);
    await says(flew);
    expect(screen.getByRole("slider", { name: S.play.front })).toHaveValue("1");
    press(S.play.next);
    await says(fill(T.held, { passed: n(3.8, 1), leave: n(7.2, 1) }));
    press(S.play.reset);
    await says(ready(0, 3));
    press(S.play.send);
    await says(flew);
  });

  it("lets a hard push get a slower ball out of the row the first shot left", async () => {
    renderWithProviders(<GaussgunPage />);
    await row();
    press(S.play.send);
    setSlider(S.play.push, "1");
    await says(ready(1, 2));
    press(S.play.send);
    await says(fill(T.slower, { exit: n(0.51, 2), push: n(1, 2) }));
  });

  it("hands on a little less than it got with a steel ball in the middle, ball after ball", async () => {
    renderWithProviders(<GaussgunPage />);
    await row();
    act(() => fireEvent.click(screen.getByRole("radio", { name: S.play.steel })));
    expect(screen.queryByTestId("magnet")).not.toBeInTheDocument();
    const slower = fill(T.slower, { exit: n(0.09, 2), push: n(0.1, 2) });
    press(S.play.send);
    await says(slower);
    press(S.play.next);
    await says(slower);
  });

  it("says so when there is no room for another ball", async () => {
    renderWithProviders(<GaussgunPage />);
    await row();
    setSlider(S.play.front, "8");
    await says(ready(8, 1));
    press(S.play.send);
    await waitFor(() => expect(texts().join(" ")).toContain(T.full));
    expect(screen.getByRole("button", { name: S.play.next })).toBeDisabled();
  });

  it("runs a shot frame by frame", { timeout: 180_000 }, async () => {
    askForMotion(false);
    renderWithProviders(<GaussgunPage />);
    await row();
    // A quick ball: its film takes a second and a half.
    setSlider(S.play.push, "1");
    press(S.play.send);
    await says(T.rolls);
    expect(screen.getByRole("button", { name: S.play.send })).toBeDisabled();
    const end = fill(T.times, { exit: n(1.75, 2), times: n(1.7, 1), push: n(1, 2) });
    await waitFor(() => expect(texts()).toContain(end), { timeout: 60_000 });
    await waitFor(() => expect(screen.getByRole("button", { name: S.play.next })).toBeEnabled(), { timeout: 60_000 });
  });

  it("sets up the check cases, the ball waiting", async () => {
    renderWithProviders(<GaussgunPage />);
    await row();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await says(ready(2, 4));
    act(() => fireEvent.click(buttons[0]));
    await says(ready(0, 3));
  });

  it("previews the shot, no controls", async () => {
    renderWithProviders(<GaussgunPreview paused />);
    expect(await row()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
