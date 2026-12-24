/**
 * The crater's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; 40 m of iron and its
 * 1.2 km; the three real craters; a small stone that bursts in the air; the film and its way
 * out; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CraterPage, CraterPreview } from "./crater-page";

const X = E.crater;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const wide = (body: string, crater: string, times: string) => fill(P.status.wide, { body, crater, times });
const range = (least: string, most: string) => fill(P.status.range, { least, most });
const told = (...lines: string[]) => screen.findByText(lines.join(" "));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_crater });

const ARIZONA = [wide("40 m", "1.2 km", "29"), range("810 m", "1.5 km"), P.status.bowl];

beforeEach(() => mockExperiments());

describe("a crater far bigger than its stone", () => {
  it("draws the crater, the rule and the trick, every equation explained, 40 m of iron at first", async () => {
    renderWithProviders(<CraterPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_tnt })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(await told(...ARIZONA)).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: P.likes.arizona })).toBeChecked();
  });

  it("caves in for the big ones, and is fewer times as wide", async () => {
    renderWithProviders(<CraterPage />);
    await scene();
    choose(P.likes.ries);
    expect(await told(wide("1.75 km", "24 km", "14"), range("16 km", "32 km"), P.status.caved)).toBeInTheDocument();
    choose(P.likes.chicxulub);
    expect(await told(wide("18 km", "186 km", "10"), range("122 km", "248 km"), P.status.caved)).toBeInTheDocument();
  });

  it("says that a small stone mostly bursts in the air", async () => {
    renderWithProviders(<CraterPage />);
    await scene();
    choose(P.stuffs.stone);
    const stone = [wide("40 m", "820 m", "21"), range("570 m", "1.1 km"), P.status.bowl];
    expect(await told(...stone, P.status.breaks)).toBeInTheDocument();
    choose(P.likes.ries);
    expect(await screen.findByText(new RegExp(P.status.caved))).not.toHaveTextContent(P.status.breaks);
  });

  it("lets the stone strike, and goes to the end when asked or when another is chosen", async () => {
    renderWithProviders(<CraterPage />);
    await scene();
    press(P.strike);
    press(P.skip);
    expect(screen.getByRole("button", { name: P.strike })).toBeInTheDocument();
    press(P.strike);
    choose(P.stuffs.ice);
    expect(await screen.findByRole("button", { name: P.strike })).toBeInTheDocument();
  });

  it("sets a check case up, its whole impact", async () => {
    renderWithProviders(<CraterPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(await told(wide("50 m", "1.6 km", "31"), range("1.1 km", "2 km"), P.status.bowl)).toBeInTheDocument();
    expect(sliderText(P.speed)).toMatch(/^12\.8\b/);
  });

  it("previews the crater, without a control", async () => {
    renderWithProviders(<CraterPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
