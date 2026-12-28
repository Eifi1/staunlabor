/**
 * The page of the jump off a small world against the engine's defaults (`src/test/experiments.ts`): the scene and the chart, every
 * equation explained; Bennu, from which nobody comes back; the world just small enough; a jump on the Earth from start to landing; the
 * check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { JumpoffPage, JumpoffPreview } from "./jumpoff-page";

const X = E.jumpoff;
const S = X.play.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The page's own line, by its text: the kit's tiles have status regions, too. */
const said = (line: string, values: Record<string, string>, timeout = 5_000) =>
  waitFor(
    () =>
      expect(screen.getAllByRole("status").map((el) => plain(el.textContent ?? ""))).toContain(
        plain(fill(line, values)),
      ),
    { timeout },
  );
const press = (name: string | RegExp) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** A world's button, whichever role the kit's group gives it. */
const choose = (name: string) =>
  act(() => fireEvent.click(screen.queryByRole("radio", { name }) ?? screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const START = { speed: "2.97 m/s", escape: "5.54 m/s", top: "2.5 km", air: "64 min" };

beforeEach(() => {
  mockExperiments();
});

describe("one jump and gone", () => {
  it("stands on Deimos, every equation explained", async () => {
    renderWithProviders(<JumpoffPage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByTestId("own")).toBeInTheDocument();
    // Three in the background, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await said(S.back, START);
  });

  it("does not come back from Bennu", async () => {
    renderWithProviders(<JumpoffPage />);
    await scene();
    choose(X.worlds.bennu);
    await said(S.off, { speed: "2.97 m/s", escape: "0.20 m/s" });
  });

  it("makes the world just small enough, and a little less of a jump comes back", async () => {
    renderWithProviders(<JumpoffPage />);
    await scene();
    press(X.play.limit);
    await said(S.off, { speed: "2.97 m/s", escape: "2.94 m/s" });
    setSlider(X.play.jump, 40);
    await waitFor(() =>
      expect(screen.getAllByRole("status").some((el) => plain(el.textContent ?? "").includes("2.80 m/s"))).toBe(true),
    );
  });

  it("jumps on the Earth and is back after 0.6 s", { timeout: 180_000 }, async () => {
    renderWithProviders(<JumpoffPage />);
    await scene();
    choose(X.worlds.earth);
    await said(S.back, { speed: "2.97 m/s", escape: "11.2 km/s", top: "0.45 m", air: "0.6 s" });
    press(/^(start|run)$/i);
    await said(S.landed, { air: "0.6 s" }, 60_000);
  });

  it("sets up the check case of the jump on the Moon", async () => {
    renderWithProviders(<JumpoffPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await said(S.back, { speed: "1.17 m/s", escape: "2.4 km/s", top: "0.42 m", air: "1.4 s" });
  });

  it("previews the jump, no controls", async () => {
    renderWithProviders(<JumpoffPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("world")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
