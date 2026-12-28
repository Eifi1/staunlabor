/**
 * The page of the hit that turns against the engine's defaults (`src/test/experiments.ts`): the three drawings, every equation explained; the
 * same push and the same swing run to their end; a blow in the middle and one whose figures round to the same; a check case by "Set it up";
 * and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AirhockeyspinPage, AirhockeyspinPreview } from "./airhockeyspin-page";

const X = E.airhockeyspin;
const S = X.play.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The page's own line, by its text: the kit's tiles have status regions, too. */
const said = (line: string, values: Record<string, string>) =>
  waitFor(
    () =>
      expect(screen.getAllByRole("status").map((el) => plain(el.textContent ?? ""))).toContain(
        plain(fill(line, { way: "60 cm", ...values })),
      ),
    { timeout: 60_000 },
  );
const press = (name: string | RegExp) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** A choice, whichever role the kit's group gives its button. */
const choose = (name: string) =>
  act(() => fireEvent.click(screen.queryByRole("radio", { name }) ?? screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const wayOf = (lane: number) => Number(screen.getByTestId(`lane-${lane}`).getAttribute("data-way"));

beforeEach(() => {
  mockExperiments();
});

describe("the hit that turns", () => {
  it("lays both bodies at the start and asks, every equation explained", async () => {
    renderWithProviders(<AirhockeyspinPage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_energy })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Three in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await said(S.ready_push, { offset: "30 mm" });
    expect([wayOf(0), wayOf(1)]).toEqual([0, 0]);
  });

  it("brings both home together by the same push", { timeout: 180_000 }, async () => {
    renderWithProviders(<AirhockeyspinPage />);
    await scene();
    press(/^(start|run)$/i);
    await said(S.push, { speed: "80.0 cm/s", turns: "2.8", faster: "119.4 cm/s", swing: "75.0 cm/s" });
    expect(wayOf(0)).toBe(1);
    expect(wayOf(1)).toBeCloseTo(1, 4);
  });

  it("leaves the lower one behind by the same swing", { timeout: 180_000 }, async () => {
    renderWithProviders(<AirhockeyspinPage />);
    await scene();
    choose(X.play.ways.swing);
    await said(S.ready_swing, { offset: "30 mm" });
    press(/^(start|run)$/i);
    await said(S.swing, { slower: "50.2 cm/s", speed: "80.0 cm/s", turns: "2.8" });
    expect(wayOf(1)).toBeCloseTo(0.6279, 3);
  });

  it("says so when both are struck in the middle", { timeout: 180_000 }, async () => {
    renderWithProviders(<AirhockeyspinPage />);
    await scene();
    setSlider(X.play.offset_mm, 0);
    press(/^(start|run)$/i);
    await said(S.centre, { speed: "80.0 cm/s" });
  });

  it("does not set two equal figures against each other", { timeout: 180_000 }, async () => {
    renderWithProviders(<AirhockeyspinPage />);
    await scene();
    // A millimetre beside the middle its hammer comes with 75.04 cm/s against 75.
    setSlider(X.play.offset_mm, 1);
    press(/^(start|run)$/i);
    await said(S.push_alike, { speed: "80.0 cm/s", turns: "0.1" });
  });

  it("sets up a check case at its end", async () => {
    renderWithProviders(<AirhockeyspinPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await said(S.push, { speed: "80.0 cm/s", turns: "6.4", faster: "225.0 cm/s", swing: "75.0 cm/s" });
  });

  it("previews both bodies, no controls", async () => {
    renderWithProviders(<AirhockeyspinPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
