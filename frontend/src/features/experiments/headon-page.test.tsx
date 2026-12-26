/**
 * The page of the two cars against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained; the crash
 * and what the status line says of it at each kind of setting; the button that makes the wall as hard; the lorry; a crash frame by
 * frame; the check cases' "Set it up"; and the preview.
 *
 * Most is read for a reader who asked for reduced motion, for whom the crash is over at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HeadonPage, HeadonPreview } from "./headon-page";
import { useTried } from "./tried";

const S = E.headon;
const T = S.play.status;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const n = (value: number, digits = 1) => formatNumber(value, digits, "en");
/** What stands in the page's own status line; the kit's tiles have empty ones of their own. */
const texts = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (...sentences: string[]) => waitFor(() => expect(texts()).toContain(sentences.join(" ")));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: S.view_crash });
const changes = (own: number, other: number) => fill(T.changes, { own: n(own), other: n(other) });
const beside = (key: "same" | "nearly" | "harder" | "gentler", wall: number, times = 0) =>
  fill(T[key], { wall: n(wall), times: n(times) });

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

describe("two cars head on", () => {
  it("opens with the cars waiting, the drawings there and every equation explained", async () => {
    renderWithProviders(<HeadonPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [S.view_line, S.view_bars]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(T.ready);
    expect(screen.queryByTestId("wreck")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: S.play.match })).toBeDisabled();
  });

  it("has the wall at 100 take four times as much, and the wall made as hard is one at 50", async () => {
    renderWithProviders(<HeadonPage />);
    await scene();
    press("Start");
    await says(changes(50, 50), T.stands, beside("harder", 100, 4));
    expect(screen.getByTestId("wreck")).toBeInTheDocument();
    press(S.play.match);
    await says(changes(50, 50), T.stands, beside("same", 50));
    setSlider(S.play.wall_kmh, "51");
    await says(changes(50, 50), T.stands, beside("nearly", 51));
  });

  it("pushes the light car back from the heavy one, and carries on into a parked one", async () => {
    renderWithProviders(<HeadonPage />);
    await scene();
    press("Start");
    setSlider(S.play.own_kmh, "100");
    setSlider(S.play.other_kmh, "0");
    await says(changes(50, 50), fill(T.onward, { drift: n(50) }), beside("harder", 100, 4));
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(changes(86.96, 13.04), fill(T.back, { drift: n(36.96) }), beside("harder", 100, 1.3225));
    setSlider(S.play.wall_kmh, "50");
    await says(changes(86.96, 13.04), fill(T.back, { drift: n(36.96) }), beside("gentler", 50, 3.0246));
  });

  it("sets a check up over and done with, also before anything ran", async () => {
    renderWithProviders(<HeadonPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    act(() => fireEvent.click(buttons[0]));
    await says(changes(40, 40), T.stands, beside("harder", 100, 6.25));
  });

  it("runs the crash frame by frame", { timeout: 180_000 }, async () => {
    askForMotion(false);
    renderWithProviders(<HeadonPage />);
    await scene();
    press("Start");
    await says(T.runs);
    const end = [changes(50, 50), T.stands, beside("harder", 100, 4)].join(" ");
    await waitFor(() => expect(texts()).toContain(end), { timeout: 60_000 });
  });

  it("previews the crash, no controls", async () => {
    renderWithProviders(<HeadonPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
