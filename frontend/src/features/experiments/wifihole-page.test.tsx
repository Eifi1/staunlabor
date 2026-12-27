/**
 * The page of the dead spot in the room against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained, the phone in the dead spot at first; back to the left;
 * no echoes, no dead spot; two antennas; the loss at both ends; the check cases' "Set it up";
 * the preview.
 *
 * Nothing moves by itself, so no frame has to be waited for.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { WifiholePage, WifiholePreview } from "./wifihole-page";

const X = E.wifihole;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const says = (kind: keyof typeof P.status, level: number, way = "") =>
  plain(P.status[kind].replace("{{level}}", formatNumber(level, 1, "en")).replace("{{way}}", way));
const scene = () => screen.findByRole("img", { name: X.view_patch });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name: plain(name) })));

beforeEach(() => mockExperiments());

describe("the dead spot in the room", () => {
  it("draws patch, line, room and arrows, every equation explained, the phone in the dead spot", async () => {
    renderWithProviders(<WifiholePage />);
    await scene();
    for (const name of [X.view_line, X.view_room, X.view_dead, X.view_strong]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(screen.getByText(says("left", -96.5, "1.5"))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: PLAY.start })).toBeInTheDocument();
    // What the two drawings of arrows add up to, as the caption's text says.
    expect(screen.getByText(plain(X.arrows.sum.replace("{{percent}}", "10")))).toBeInTheDocument();
    expect(screen.getByText(plain(X.arrows.sum.replace("{{percent}}", "189")))).toBeInTheDocument();
  });

  it("has the signal back a little further left, and brings the phone back on restart", async () => {
    renderWithProviders(<WifiholePage />);
    await scene();
    setSlider(P.x, "12.5");
    expect(await screen.findByText(says("holds", -70.4))).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.restart })));
    expect(await screen.findByText(says("left", -96.5, "1.5"))).toBeInTheDocument();
  });

  it("has no dead spot without echoes, nor for the better of two antennas", async () => {
    renderWithProviders(<WifiholePage />);
    await scene();
    pick(P.walls_none);
    expect(await screen.findByText(says("holds", -76.3))).toBeInTheDocument();
    pick(P.walls_all);
    expect(screen.queryByRole("slider", { name: P.apart })).not.toBeInTheDocument();
    pick(P.antennas_two);
    expect(await screen.findByText(says("holds", -77.2))).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: P.apart })).toBeInTheDocument();
  });

  it("breaks off nowhere without the loss and everywhere with the most of it", async () => {
    renderWithProviders(<WifiholePage />);
    await scene();
    setSlider(P.loss, "0");
    expect(await screen.findByText(says("holds", -51.5))).toBeInTheDocument();
    setSlider(P.loss, "70");
    expect(await screen.findByText(says("nowhere", -121.5))).toBeInTheDocument();
  });

  it("sets up the check without walls", async () => {
    renderWithProviders(<WifiholePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(await screen.findByText(says("holds", -31.3))).toBeInTheDocument();
    await waitFor(() => expect(sliderText(P.loss)).toMatch(/^0\b/));
  });

  it("previews the patch, no controls", async () => {
    renderWithProviders(<WifiholePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
