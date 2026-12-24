/**
 * The shooting star's page against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the sky, the charts, every equation explained; the page's crumb burnt up at
 * 96 km; a slower and a flatter one; other material; the check cases' "Set it up", the stone of a metre with its
 * shock wave among them; the flight begun again; and the preview.
 *
 * The page opens with the whole trail, standing still, so no frame has to be waited for.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MeteorPage, MeteorPreview } from "./meteor-page";
import { useTried } from "./tried";

const M = E.meteor;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: M.view_sky });
/** One of the page's status lines is this one. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));
const burnt = (magnitude: string, km: string) => `${fill(S.star, { magnitude })} ${fill(S.burnt, { km })}`;

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the shooting star", () => {
  it("draws the sky and the charts, every equation explained, the crumb burnt up at 96 km", async () => {
    renderWithProviders(<MeteorPage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_wear })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_energy })).toBeInTheDocument();
    // Four in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(burnt("0.2", "96"));
    expect(screen.getByText(fill(M.sky.brightest, { km: "103" }))).toBeInTheDocument();
    expect(screen.getByText(fill(M.sky.gone, { km: "96" }))).toBeInTheDocument();
    expect(screen.getByText("0.1 %")).toBeInTheDocument();
    expect(screen.getByText(fill(M.play.flow.single, { way: "19 cm" }))).toBeInTheDocument();
    expect(sliderText(M.play.diameter)).toMatch(/^5\.00\b/);
  });

  it("lets a crumb of stone come deeper, and a slow one deeper still", async () => {
    renderWithProviders(<MeteorPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: M.play.kinds.stone })));
    await waitFor(() => expect(screen.getByText(fill(M.sky.brightest, { km: "78" }))).toBeInTheDocument());
    setSlider(M.play.speed, "20");
    await waitFor(() => expect(screen.getByText(fill(M.sky.dark, { km: "50" }))).toBeInTheDocument());
  });

  it("sets up the stone of a metre, which goes dark with 22 % left behind a shock wave, and the gram", async () => {
    renderWithProviders(<MeteorPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(`${fill(S.fireball, { magnitude: "−13.2" })} ${fill(S.dark, { km: "11", left: "22" })}`);
    expect(screen.getByText(fill(M.play.flow.shock, { way: "4.1 µm" }))).toBeInTheDocument();
    act(() => fireEvent.click(buttons[5]));
    await says(burnt("−1.8", "83"));
    expect(screen.getByText(fill(M.play.flow.between, { way: "3.2 cm" }))).toBeInTheDocument();
  });

  it("previews the whole trail, no controls", async () => {
    renderWithProviders(<MeteorPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText("0.1 %")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
