/**
 * The page of the code with a hole in it against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; the start read with twelve bytes wrong;
 * the largest blot here and one beyond it; told where it lies, a larger one; level L, a corner, a text of one's
 * own; the line read from two points, given up and misread; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { QrcodePage, QrcodePreview } from "./qrcode-page";

const Q = E.qrcode;
const S = Q.play.status;
const M = Q.line.marks;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The lines beside the drawings, among whatever else the page announces. */
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const code = () => screen.findByRole("img", { name: Q.view_code });
/** Taps point `x`, which stands as `state`. */
const tap = (x: number, state: string) => press(fill(Q.line.point, { x: String(x), state }));

beforeEach(() => {
  mockExperiments();
});

describe("the code with a hole in it", () => {
  it("draws the code, the line and the levels, every equation explained, and reads the text at first", async () => {
    renderWithProviders(<QrcodePage />);
    await code();
    expect(screen.getByRole("group", { name: Q.view_line })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: Q.view_levels })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(statuses()).toContain(fill(S.read, { n: "12", limit: "14" }));
    expect(screen.getByText("staunlabor.app")).toBeInTheDocument();
    expect(screen.getByText(fill(Q.model.intro, { modules: "359" }))).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/experiments\.[a-z]/);
  });

  it("sets the largest blot this place bears, fails beyond it, and bears more once told where it lies", async () => {
    renderWithProviders(<QrcodePage />);
    await code();
    press(Q.play.largest);
    expect(sliderText(Q.play.radius)).toMatch(/^5\.7\b/);
    expect(statuses()).toContain(fill(S.read, { n: "14", limit: "14" }));
    act(() => fireEvent.click(screen.getByRole("switch", { name: Q.play.known })));
    expect(statuses()).toContain(fill(S.read_known, { n: "17", limit: "25" }));
    press(Q.play.largest);
    expect(sliderText(Q.play.radius)).toMatch(/^7\.9\b/);
    expect(statuses()).toContain(fill(S.read_known, { n: "25", limit: "25" }));
    act(() => fireEvent.click(screen.getByRole("switch", { name: Q.play.known })));
    expect(statuses().some((line) => line?.startsWith(S.refused.split("{{")[0]))).toBe(true);
    expect(screen.queryByText("staunlabor.app")).not.toBeInTheDocument();
    press(Q.play.restart);
    expect(statuses()).toContain(fill(S.read, { n: "12", limit: "14" }));
  });

  it("gives up at level L, and at any level without a corner", async () => {
    renderWithProviders(<QrcodePage />);
    await code();
    pick("L");
    expect(statuses().some((line) => line?.startsWith(S.refused.split("{{")[0]))).toBe(true);
    pick("H");
    setSlider(Q.play.x, 3.5);
    setSlider(Q.play.y, 3.5);
    expect(statuses()).toContain(S.corner);
  });

  it("writes a text of the reader's own, plain characters only and fourteen at most", async () => {
    renderWithProviders(<QrcodePage />);
    await code();
    const field = screen.getByLabelText(Q.play.text);
    setSlider(Q.play.radius, 0);
    act(() => fireEvent.change(field, { target: { value: "Grüezi, wie geht es" } }));
    expect(field).toHaveValue("Grezi, wie geh");
    expect(statuses()).toContain(fill(S.read, { n: "0", limit: "14" }));
    act(() => fireEvent.change(field, { target: { value: "" } }));
    expect(statuses()).toContain(S.empty);
  });

  it("reads two numbers from two points, gives up on one, and is misled by four that agree", async () => {
    renderWithProviders(<QrcodePage />);
    await code();
    const right = fill(Q.line.status.read, { a: "3", b: "2" });
    expect(statuses()).toContain(right);
    for (const x of [1, 3, 4, 5]) tap(x, M.right);
    expect(statuses()).toContain(right);
    tap(6, M.right);
    expect(statuses()).toContain(Q.line.status.refused);
    press(Q.line.restart);
    for (const x of [1, 2, 4, 6]) {
      tap(x, M.right);
      tap(x, M.gone);
    }
    expect(statuses()).toContain(fill(Q.line.status.misread, { a: "7", b: "2" }));
  });

  it("sets up the check cases: the 25 lost bytes, and the line left with two points", async () => {
    renderWithProviders(<QrcodePage />);
    await code();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    expect(cases).toHaveLength(6);
    act(() => fireEvent.click(cases[4]));
    expect(statuses()).toContain(fill(S.read_known, { n: "25", limit: "25" }));
    act(() => fireEvent.click(cases[5]));
    expect(statuses()).toContain(fill(Q.line.status.read, { a: "4", b: "4" }));
  });

  it("previews the code under its blot, no controls", async () => {
    renderWithProviders(<QrcodePreview paused />);
    expect(await code()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
