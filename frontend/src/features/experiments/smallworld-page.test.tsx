/**
 * The page of the six handshakes against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; links moved one by one and by the slider, the goal beside the reader, another
 * size of town; a check case's "Set it up"; the preview.
 *
 * Nothing moves until it is started, so no frame is waited for; the run itself is the browser phase's to look at.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { measure, moves, town, way } from "./simulate/smallworld";
import { SmallworldPage, SmallworldPreview } from "./smallworld-page";

const X = E.smallworld;
const P = X.play;
const S = X.status;
const SEED = 5;
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const n = (value: number, digits = 1) => formatNumber(value, digits, "en");
const ring = (moved: number, people = 100) =>
  screen.findByRole("img", { name: fill(X.view, { people: String(people), moved: String(moved) }) });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** The page's own line among the status regions (the stat tiles have empty ones). */
const says = (line: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(plain(line)),
  );
/** What the page must say of a town: the way to the person at `other`, and the mean over all pairs. */
function lineOf(people: number, friends: number, moved: number, other: number) {
  const known = town(people, moves(people, friends, SEED), moved);
  const steps = way(known, 0, other).length - 1;
  const first = steps === 1 ? S.known : fill(S.way, { steps: String(steps) });
  return `${first} ${fill(S.mean, { mean: n(measure(known).mean) })}`;
}

beforeEach(() => {
  mockExperiments();
});

describe("six handshakes round the world", () => {
  it("draws the untouched ring, 25 handshakes to the person across, every equation explained", async () => {
    renderWithProviders(<SmallworldPage />);
    expect(await ring(0)).toBeInTheDocument();
    await says(`${fill(S.way, { steps: "25" })} ${fill(S.mean, { mean: "12.9" })}`);
    expect(screen.getByRole("img", { name: fill(X.view_letters, { mean: "5.2" }) })).toBeInTheDocument();
    // Four in the model, six check cases.
    expect(legends()).toHaveLength(10);
    // Nothing moved yet: other dice would change nothing.
    expect(screen.getByRole("button", { name: P.dice })).toBeDisabled();
  });

  it("moves one link after the other: 17 handshakes, then 11", async () => {
    renderWithProviders(<SmallworldPage />);
    await ring(0);
    press(P.one_more);
    expect(await ring(1)).toBeInTheDocument();
    await says(`${fill(S.way, { steps: "17" })} ${fill(S.mean, { mean: "10.2" })}`);
    press(P.one_more);
    await says(`${fill(S.way, { steps: "11" })} ${fill(S.mean, { mean: "8.4" })}`);
  });

  it("halves the mean way with ten links, and stops at the last one", async () => {
    renderWithProviders(<SmallworldPage />);
    await ring(0);
    setSlider(P.moved, 10);
    await says(lineOf(100, 4, 10, 50));
    setSlider(P.moved, 200);
    expect(await ring(200)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.one_more })).toBeDisabled();
  });

  it("says when the goal is somebody one knows", async () => {
    renderWithProviders(<SmallworldPage />);
    await ring(0);
    setSlider(P.other, 1);
    await says(lineOf(100, 4, 0, 1));
    expect(screen.getAllByRole("status").some((element) => plain(element.textContent).includes(S.known))).toBe(true);
  });

  it("puts the goal across in a town of another size", async () => {
    renderWithProviders(<SmallworldPage />);
    await ring(0);
    act(() => fireEvent.click(screen.getByRole("radio", { name: "20" })));
    expect(await ring(0, 20)).toBeInTheDocument();
    await says(lineOf(20, 4, 0, 10));
  });

  it("sets up a check case: a tenth of the links of the large town moved", async () => {
    renderWithProviders(<SmallworldPage />);
    await ring(0);
    // The letters have nothing to set up.
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[3]));
    expect(await ring(250, 500)).toBeInTheDocument();
    expect(sliderText(P.moved)).toMatch(/250/);
    await says(lineOf(500, 10, 250, 250));
  }, 60_000);

  it("previews a town with its first link moved, no controls", async () => {
    renderWithProviders(<SmallworldPreview paused />);
    expect(await ring(1)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
