/**
 * The page of the two equal balls against the engine's defaults (`src/test/experiments.ts`): the three drawings, every equation explained; the
 * swing to its end, where one block lies; a start from which both tip and one from which neither does; ideal balls; the check cases' "Set it
 * up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DeadballPage, DeadballPreview } from "./deadball-page";

const X = E.deadball;
const S = X.play.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The page's own line, by its text: the kit's tiles have status regions, too. */
const said = (line: string, values: Record<string, string>) =>
  waitFor(
    () =>
      expect(screen.getAllByRole("status").map((el) => plain(el.textContent ?? ""))).toContain(
        plain(fill(line, values)),
      ),
    { timeout: 60_000 },
  );
const press = (name: string | RegExp) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** A pair of balls, whichever role the kit's group gives its button. */
const choose = (name: string) =>
  act(() => fireEvent.click(screen.queryByRole("radio", { name }) ?? screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const tiltOf = (ball: string) =>
  Number(/rotate\((-?[\d.]+)/.exec(screen.getByTestId(`block-${ball}`).getAttribute("transform") ?? "")?.[1]);

beforeEach(() => {
  mockExperiments();
});

describe("the two equal balls", () => {
  it("holds both balls up and asks, every equation explained", async () => {
    renderWithProviders(<DeadballPage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_balance })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Three in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await said(S.ready, { drop: "10 cm", speed: "1.4 m/s" });
    expect(screen.queryByText(X.scene.tips)).not.toBeInTheDocument();
  });

  it("lets them swing, and only the bouncing ball's block falls", { timeout: 180_000 }, async () => {
    renderWithProviders(<DeadballPage />);
    await scene();
    press(/^(start|run)$/i);
    await said(S.live, { live: "66.4 mN·s", dead: "43.2 mN·s", dead_need: "13.5 cm" });
    expect(tiltOf("live")).toBe(90);
    expect(tiltOf("dead")).toBe(0);
    expect(screen.getByText(X.scene.tips)).toBeInTheDocument();
    expect(screen.getByText(X.scene.stands)).toBeInTheDocument();
  });

  it("tips both blocks from twenty centimetres", { timeout: 180_000 }, async () => {
    renderWithProviders(<DeadballPage />);
    await scene();
    setSlider(X.play.drop_cm, 20);
    await said(S.ready, { drop: "20 cm", speed: "2.0 m/s" });
    press(/^(start|run)$/i);
    await said(S.both, { live_need: "5.7 cm", dead_need: "13.5 cm" });
  });

  it("tips neither from four centimetres", { timeout: 180_000 }, async () => {
    renderWithProviders(<DeadballPage />);
    await scene();
    setSlider(X.play.drop_cm, 4);
    press(/^(start|run)$/i);
    await said(S.none, { live_need: "5.7 cm", dead_need: "13.5 cm" });
  });

  it("says so when a block is too heavy for every start there is", { timeout: 180_000 }, async () => {
    renderWithProviders(<DeadballPage />);
    await scene();
    setSlider(X.play.block_g, 700);
    press(/^(start|run)$/i);
    await said(S.none_half, { live_need: "26.9 cm", dead_need: "63.8 cm", most: "30 cm" });
  });

  it("moves the rings with ideal balls, and back", async () => {
    renderWithProviders(<DeadballPage />);
    await scene();
    const ring = () => Number(screen.getByTestId("need-live").getAttribute("cx"));
    const before = ring();
    choose(X.play.ideal);
    await waitFor(() => expect(ring()).toBeGreaterThan(before));
    choose(X.play.real);
    await waitFor(() => expect(ring()).toBe(before));
  });

  it("sets up a check case at its end", async () => {
    renderWithProviders(<DeadballPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await said(S.live, { live: "73.8 mN·s", dead: "36.9 mN·s", dead_need: "18.5 cm" });
  });

  it("previews the swing, no controls", async () => {
    renderWithProviders(<DeadballPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("ball-dead")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
