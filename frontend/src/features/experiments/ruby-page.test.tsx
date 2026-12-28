/**
 * The page of the red ruby against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the stone, its light
 * and the two drawings of the text, every equation explained; the ruby at first, the emerald, the stone without chromium and the black one;
 * another crystal bringing its own field; the lamp; the check cases' "Set it up"; the preview. The numbers themselves are held to the engine
 * by `simulate.test.ts`.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RubyPage, RubyPreview } from "./ruby-page";

const P = E.ruby;
const S = P.play.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const share = (red: string, lamp: string) => S.share.replace("{{red}}", red).replace("{{lamp}}", lamp);
/** The page's own line, by its text: the kit's tiles have status regions, too. */
const said = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((el) => plain(el.textContent ?? ""))).toContain(plain(line)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const stone = () => screen.findByRole("img", { name: P.view_stone });
const START = `${S.crimson} ${share("92", "31")}`;
const EMERALD = `${S.green} ${share("6", "31")}`;

beforeEach(() => {
  mockExperiments();
});

describe("why the ruby is red", () => {
  it("draws the stone, its light and the text's two drawings, every equation explained, a ruby at first", async () => {
    renderWithProviders(<RubyPage />);
    const drawn = await stone();
    // Three rings, a thousand places, ten of them with chromium.
    expect(drawn.querySelectorAll("polygon")).toHaveLength(3);
    expect(drawn.querySelectorAll("circle")).toHaveLength(1010);
    expect(plain(screen.getByRole("img", { name: P.view_spectrum }).textContent ?? "")).toContain("556 nm");
    // In the background, folded: it has no role yet, so it is found by its label.
    expect(plain(screen.getByLabelText(P.view_levels).textContent ?? "")).toContain("2.05 eV");
    expect(screen.getByRole("img", { name: P.view_ribbon })).toHaveTextContent(P.play.lights.bulb);
    // Two in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await said(START);
  });

  it("turns green as an emerald, and red again", async () => {
    renderWithProviders(<RubyPage />);
    await stone();
    press(P.play.emerald);
    await said(EMERALD);
    expect(sliderText(P.play.field)).toMatch(/^2\.05/);
    press(P.play.ruby);
    await said(START);
  });

  it("is colourless without chromium and almost black with too much of it", async () => {
    renderWithProviders(<RubyPage />);
    const drawn = await stone();
    press(P.play.clear);
    await said(S.none);
    expect(drawn.querySelectorAll("circle")).toHaveLength(1000);
    setSlider(P.play.amount, 20);
    setSlider(P.play.thick, 10);
    setSlider(P.play.field, 2.05);
    await said(S.dark);
  });

  it("sets up the check case half way, and the lamp shifts its light", async () => {
    renderWithProviders(<RubyPage />);
    await stone();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await said(`${S.violet} ${share("31", "31")}`);
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.play.lights.bulb })));
    await said(`${S.violet} ${share("62", "44")}`);
  });

  it("brings the crystal's own field along", async () => {
    renderWithProviders(<RubyPage />);
    await stone();
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.play.hosts.beryl })));
    await said(EMERALD);
  });

  it("previews the stone, no controls", async () => {
    renderWithProviders(<RubyPreview paused />);
    expect(await stone()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
