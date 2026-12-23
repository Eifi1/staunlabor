/**
 * The page "Where is the electron?" against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`): the cloud, the distances and the trick, every
 * equation explained; looks added one by one and by the hundred; a true sentence for every
 * one of the twenty clouds; the state's three numbers kept within each other; the slice;
 * the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { OrbitalsPage, OrbitalsPreview } from "./orbitals-page";
import { useTried } from "./tried";

const M = E.orbitals;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const cloud = () => screen.findByRole("img", { name: M.view_cloud });
/** The figure tile with this label. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
/** One of the state's three numbers. */
const choose = (group: string, name: string) =>
  act(() => fireEvent.click(within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name })));
const looks = (n: string) => press(fill(M.play.count, { n }));
const many = (n: string) => fill(S.many, { n });
const shell = (pm: string) => fill(S.shell, { pm });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("where the electron is", () => {
  it("draws the cloud, the distances and the trick, every equation explained", async () => {
    renderWithProviders(<OrbitalsPage />);
    await cloud();
    for (const name of [M.view_chart, M.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(`${many("10")} ${S.few}`);
    expect(tile(M.play.likeliest_tile)).toContain("52.9");
    expect(tile(M.play.ninety_tile)).toContain("141");
    expect(tile(M.play.energy_tile)).toContain("13.61");
  });

  it("adds one look or a hundred, goes to ten thousand, and starts again at none", async () => {
    renderWithProviders(<OrbitalsPage />);
    await cloud();
    press(M.play.one);
    await says(`${many("11")} ${S.few}`);
    press(M.play.hundred);
    await says(`${many("111")} ${S.few}`);
    looks("10,000");
    await says(`${many("10,000")} ${S.ball}`);
    expect(tile(M.play.inside_tile)).toContain(fill(M.play.inside_note, { n: "32" }));
    expect(tile(M.play.mean_tile)).toContain("79.2");
    expect(tile(M.play.mean_tile)).toContain(fill(M.play.mean_note, { n: "79.4" }));
    expect(screen.getByRole("button", { name: M.play.one })).toBeDisabled();
    press("Start again");
    await says(S.none);
    expect(tile(M.play.mean_tile)).toContain("—");
  });

  it("names the shape and the empty shells of every state, and keeps l and m within n", async () => {
    renderWithProviders(<OrbitalsPage />);
    await cloud();
    looks("1,000");
    const seen = `${many("1,000")} `;
    const [step, shape, turning] = [M.play.step, M.play.shape, M.play.turning];
    choose(step, "2");
    await says(`${seen}${S.ball} ${shell("106")} ${S.see_slice}`);
    choose(shape, "1 (p)");
    await says(`${seen}${S.dumbbell}`);
    choose(turning, "1");
    await says(`${seen}${S.ring}`);
    choose(step, "4");
    await says(`${seen}${S.ring} ${fill(S.shells, { n: "2", pm: "293 and 766" })} ${S.see_slice}`);
    choose(shape, "3 (f)");
    await says(`${seen}${S.three_rings}`);
    choose(turning, "0");
    await says(`${seen}${S.lobes_rings}`);
    choose(turning, "2");
    await says(`${seen}${S.two_rings}`);
    choose(turning, "3");
    // Step 3 has no l = 3: the shape and the turning come down to the largest it has.
    choose(step, "3");
    await says(`${seen}${S.ring}`);
    choose(turning, "0");
    await says(`${seen}${S.lobes_ring}`);
    choose(step, "1");
    await says(`${seen}${S.ball}`);
  });

  it("cuts the cloud open, and says what a slice and a look from above do to the shape", async () => {
    renderWithProviders(<OrbitalsPage />);
    await cloud();
    looks("1,000");
    choose(M.play.step, "2");
    act(() => fireEvent.click(screen.getByRole("radio", { name: M.play.slice })));
    await says(`${many("1,000")} ${S.ball} ${shell("106")}`);
    expect(sliderText(M.play.tilt)).toMatch(/^0/);
    const caption = screen.getByText(/thin slice/).textContent ?? "";
    const [, n, all] = /, ([\d,]+) of ([\d,]+) looks/.exec(caption) ?? [];
    expect(all).toBe("1,000");
    // A slab of six hundredths of half the picture to each side holds some of them, not most.
    expect(Number(n)).toBeGreaterThan(50);
    expect(Number(n)).toBeLessThan(400);
    choose(M.play.shape, "1 (p)");
    await says(`${many("1,000")} ${S.dumbbell}`);
    choose(M.play.turning, "1");
    await says(`${many("1,000")} ${S.ring} ${S.cut}`);
    act(() => fireEvent.click(screen.getByRole("radio", { name: M.play.whole })));
    setSlider(M.play.tilt, "90");
    await says(`${many("1,000")} ${S.ring}`);
    choose(M.play.turning, "0");
    await says(`${many("1,000")} ${S.dumbbell} ${S.above}`);
  });

  it("sets up the dumb-bell of its check case with the ten thousand looks it was counted from", async () => {
    renderWithProviders(<OrbitalsPage />);
    await cloud();
    press(M.play.one);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await says(`${many("10,000")} ${S.dumbbell}`);
    expect(tile(M.play.likeliest_tile)).toContain("211.7");
    act(() => fireEvent.click(buttons[1]));
    await says(`${many("10,000")} ${S.ball}`);
    expect(tile(M.play.mean_tile)).toContain("79.2");
  });

  it("previews the cloud alone, no controls", async () => {
    renderWithProviders(<OrbitalsPreview paused />);
    expect(await cloud()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
