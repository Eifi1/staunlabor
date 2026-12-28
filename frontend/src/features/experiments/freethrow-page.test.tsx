/**
 * The page of the high throw into the basket against the engine's defaults (`src/test/experiments.ts`): the scene, the ring as the ball
 * sees it, the window and the chances, every equation explained; the start that only just goes in; the best throw and a hundred of them;
 * too flat and too low; the three-point line; one throw from the hand into the net; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FreethrowPage, FreethrowPreview } from "./freethrow-page";

const X = E.freethrow;
const S = X.play.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The page's own line, by its text: the kit's tiles have status regions, too. */
const said = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((el) => plain(el.textContent ?? ""))).toContain(plain(line)));
const chance = (mean: string) => fill(S.chance, { mean });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("the high throw into the basket", () => {
  it("starts with a throw at 45 degrees that only just goes in, every equation explained", async () => {
    renderWithProviders(<FreethrowPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [X.view_ring, X.view_window, X.view_chance]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await said(`${S.back} ${chance("15")}`);
  });

  it("finds the best throw, and throws it a hundred times", async () => {
    renderWithProviders(<FreethrowPage />);
    await scene();
    press(X.play.best);
    await said(`${S.clean} ${chance("56")}`);
    expect(sliderText(X.play.angle)).toMatch(/^58\.4/);
    press(X.play.hundred);
    await said(`${S.clean} ${fill(S.series, { hits: "55", mean: "56" })}`);
    expect(screen.getByTestId("series").children).toHaveLength(100);
    // Any other throw forgets the hundred.
    setSlider(X.play.angle, 60);
    await waitFor(() => expect(screen.getByTestId("series").children).toHaveLength(0));
  });

  it("says when no speed can hit, and when the ball does not get up to the ring", async () => {
    renderWithProviders(<FreethrowPage />);
    await scene();
    setSlider(X.play.angle, 30);
    await said(`${S.short} ${chance("0")}`);
    expect(screen.getByRole("button", { name: X.play.fit })).toBeDisabled();
    expect(screen.getByText(X.look.below)).toBeInTheDocument();
    // At 30° a throw of 9 m/s still tops out at 3.03 m, two centimetres below the ring.
    setSlider(X.play.speed, 10);
    await waitFor(() => expect(screen.queryByText(X.look.below)).not.toBeInTheDocument());
  });

  it("fits the speed to the angle", async () => {
    renderWithProviders(<FreethrowPage />);
    await scene();
    setSlider(X.play.angle, 50);
    press(X.play.fit);
    await said(`${S.back} ${chance("39")}`);
    expect(sliderText(X.play.speed)).toMatch(/^7\.31/);
  });

  it("throws flatter and faster from the three-point line", async () => {
    renderWithProviders(<FreethrowPage />);
    await scene();
    press(X.play.three);
    await said(`${S.clean} ${chance("41")}`);
    expect(sliderText(X.play.angle)).toMatch(/^55/);
    expect(sliderText(X.play.distance)).toMatch(/^6\.75/);
  });

  it("throws the ball from the hand into the net", { timeout: 180_000 }, async () => {
    renderWithProviders(<FreethrowPage />);
    await scene();
    const height = () => Number(screen.getByTestId("ball").getAttribute("cy"));
    const start = height();
    press(X.play.throw);
    await waitFor(() => expect(height()).toBeLessThan(start - 20), { timeout: 60_000 });
    const across = () => Number(screen.getByTestId("ball").getAttribute("cx"));
    await waitFor(() => expect(across()).toBeGreaterThan(280), { timeout: 60_000 });
  });

  it("sets up the check case of the steady angle", async () => {
    renderWithProviders(<FreethrowPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await said(`${S.clean} ${chance("59")}`);
  });

  it("previews the best throw among a hundred, no controls", async () => {
    renderWithProviders(<FreethrowPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("series").children).toHaveLength(100);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
