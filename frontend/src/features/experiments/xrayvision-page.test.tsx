/**
 * Why bones show in an X-ray, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the film,
 * the atoms and the trick's chart, every equation explained; every line of the status with a setting that gives it; the button for the
 * clearest energy; a new draw that changes no figure; a check case by "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { XrayvisionPage, XrayvisionPreview } from "./xrayvision-page";

const X = E.xrayvision;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const film = () => screen.findByRole("img", { name: X.view_film });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(line));
const missing = (bone: string, swapped: string) => fill(P.status.missing, { bone, swapped });

beforeEach(() => {
  mockExperiments();
});

describe("why bones show in an X-ray", () => {
  it("draws the film, the atoms and the trick, every equation explained", async () => {
    renderWithProviders(<XrayvisionPage />);
    await film();
    expect(screen.getByRole("img", { name: X.view_atoms })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(`${missing("63", "27")} ${fill(P.status.clear, { times: "4.6" })}`);
  });

  it("brings the two bones close with hard rays, and buries them in the grain with few", async () => {
    renderWithProviders(<XrayvisionPage />);
    await film();
    setSlider(P.energy, 100);
    says(`${missing("16", "12")} ${fill(P.status.clear, { times: "1.3" })}`);
    setSlider(P.limb, 20);
    says(`${missing("16", "12")} ${P.status.grainy}`);
  });

  it("says that too few very soft rays get through to make a picture", async () => {
    renderWithProviders(<XrayvisionPage />);
    await film();
    setSlider(P.energy, 15);
    says(P.status.empty);
    setSlider(P.limb, 2);
    says(`${missing(">99.9", "97")} ${fill(P.status.clear, { times: "2.9" })}`);
  });

  it("goes to the clearest energy for the thickness", async () => {
    renderWithProviders(<XrayvisionPage />);
    await film();
    press(P.best);
    expect(sliderText(P.energy)).toMatch(/^32\b/);
    expect(screen.getByRole("button", { name: P.best })).toBeDisabled();
    setSlider(P.limb, 20);
    press(P.best);
    expect(sliderText(P.energy)).toMatch(/^45\b/);
  });

  it("draws another film from the same figures", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.25);
    renderWithProviders(<XrayvisionPage />);
    const before = (await film()).innerHTML;
    press(P.again);
    expect((await film()).innerHTML).not.toBe(before);
    says(`${missing("63", "27")} ${fill(P.status.clear, { times: "4.6" })}`);
    vi.restoreAllMocks();
  });

  it("sets up the bone at 60 keV", async () => {
    renderWithProviders(<XrayvisionPage />);
    await film();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(P.energy)).toMatch(/^60\b/);
    says(`${missing("32", "17")} ${fill(P.status.clear, { times: "2.5" })}`);
  });

  it("previews the film, no controls", async () => {
    renderWithProviders(<XrayvisionPreview />);
    expect(await film()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
