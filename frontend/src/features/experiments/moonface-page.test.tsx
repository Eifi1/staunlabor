/**
 * The page of the Moon's one face against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the scene,
 * the chart and the trick, every equation explained; a Moon that turns too fast at first, the clock standing; the end, where it turns
 * once a round; one that turns too slowly; Iapetus and Himalia, which the model does not lock; the check cases' "Set it up"; time
 * running; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MoonfacePage, MoonfacePreview } from "./moonface-page";

const P = E.moonface;
const S = P.play.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The page's own line, by its text: the kit's tiles have status regions, too. */
const said = (line: string, values: Record<string, string>) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((el) => plain(el.textContent ?? ""))).toContain(plain(fill(line, values))),
  );
const after = (n: string, unit: "years" | "million" | "billion" | "trillion") => fill(P.time[unit], { n });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** A moon's button, whichever role the kit's group gives it. */
const choose = (name: string) =>
  act(() => fireEvent.click(screen.queryByRole("radio", { name }) ?? screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: P.view_scene });
const START = { moon: P.play.moons.moon, when: S.start, ratio: "54.6", lock: after("20.8", "million") };

beforeEach(() => {
  mockExperiments();
});

describe("the Moon's one face", () => {
  it("draws the scene, the chart and the trick, every equation explained, too fast at first", async () => {
    renderWithProviders(<MoonfacePage />);
    const view = await scene();
    expect(view.querySelectorAll("[marker-end]")).toHaveLength(1);
    // A curve for each of the four moons.
    expect(screen.getByRole("img", { name: P.view_chart }).querySelectorAll("polyline")).toHaveLength(4);
    expect(screen.getByRole("img", { name: P.view_rounds })).toBeInTheDocument();
    // Two in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await said(S.fast, START);
  });

  it("goes to the end, where the Moon turns once a round and nothing pulls any more", async () => {
    renderWithProviders(<MoonfacePage />);
    const view = await scene();
    press(P.play.end);
    await said(S.locked, {
      moon: P.play.moons.moon,
      when: fill(S.after, { time: after("20.8", "million") }),
      turn: `27.3 ${P.time.days}`,
    });
    expect(view).toHaveTextContent(P.scene.always);
    expect(view.querySelectorAll("[marker-end]")).toHaveLength(0);
  });

  it("drives on a moon that turns too slowly", async () => {
    renderWithProviders(<MoonfacePage />);
    await scene();
    setSlider(P.play.turn, "48");
    // The far left of a logarithmic track.
    fireEvent.change(screen.getByRole("textbox", { name: `${P.play.distance} (×)` }), { target: { value: "0.1" } });
    fireEvent.blur(screen.getByRole("textbox", { name: `${P.play.distance} (×)` }));
    await said(S.slow, { moon: P.play.moons.moon, when: S.start, ratio: "0.43", lock: after("7.0", "years") });
  });

  it("says that Iapetus is locked though the model does not manage it, and that Himalia still turns", async () => {
    renderWithProviders(<MoonfacePage />);
    await scene();
    choose(P.play.moons.iapetus);
    press(P.play.end);
    const end = fill(S.after, { time: after("4.5", "billion") });
    await said(S.iapetus, {
      moon: P.play.moons.iapetus,
      when: end,
      ratio: "64.3",
      lock: after("7.5", "billion"),
    });
    choose(P.play.moons.himalia);
    await said(S.late, { moon: P.play.moons.himalia, when: S.start, ratio: "496.6", lock: after("221", "trillion") });
    press(P.play.end);
    await said(S.unlocked, {
      moon: P.play.moons.himalia,
      when: end,
      ratio: "496.6",
      turn: "12.0 h",
      lock: after("221", "trillion"),
    });
  });

  it("sets up the check case of Titan", async () => {
    renderWithProviders(<MoonfacePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await said(S.locked, {
      moon: P.play.moons.titan,
      when: fill(S.after, { time: after("656,000", "years") }),
      turn: `15.9 ${P.time.days}`,
    });
  });

  it("lets time run once asked", { timeout: 180_000 }, async () => {
    renderWithProviders(<MoonfacePage />);
    const view = await scene();
    expect(view).toHaveTextContent("54.6");
    press("Run");
    await waitFor(() => expect(view).not.toHaveTextContent("54.6"), { timeout: 60_000 });
  });

  it("stands once the reader is in the field its clock moves, or the next frame would type over him", async () => {
    renderWithProviders(<MoonfacePage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.run })));
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
    act(() => screen.getByRole("textbox", { name: `${P.play.gone} (%)` }).focus());
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
  });

  it("previews the braked Moon, no controls", async () => {
    renderWithProviders(<MoonfacePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
