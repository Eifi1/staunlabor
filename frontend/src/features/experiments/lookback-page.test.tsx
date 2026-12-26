/**
 * The page of the telescope that looks into the past against the engine's defaults (`src/test/experiments.ts`): the three
 * drawings, every equation explained; the buttons and the slider; the light on its way, moving off and coming nearer; the
 * clock; a check case's "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LookbackPage, LookbackPreview } from "./lookback-page";

const X = E.lookback;
const P = X.play;

/** The page's hard spaces as plain ones: the texts carry both. */
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
/** The kit's stat tiles have status regions of their own, so all of them are read. */
const status = () =>
  plain(
    screen
      .getAllByRole("status")
      .map((element) => element.textContent)
      .join(" "),
  );
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
const look = () => screen.findByRole("img", { name: X.view_look });
const press = (name: string) =>
  act(() => void fireEvent.click(screen.getByRole("button", { name: (found) => plain(found) === plain(name) })));
const field = (name: string) => screen.getByRole("textbox", { name });
/** Types a value into a slider's number field. */
const type = (name: string, value: string) =>
  act(() => {
    fireEvent.change(field(name), { target: { value } });
    fireEvent.blur(field(name));
  });
const WAY = `${P.way} (%)`;

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("how far back one can see", () => {
  it("opens with the Andromeda galaxy, three drawings, every equation explained", async () => {
    renderWithProviders(<LookbackPage />);
    const drawn = await look();
    for (const name of [X.view_way, X.view_horizon]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(
      fill(P.status.arrived, { name: X.targets.andromeda, travel: `2.5 ${X.units.time.million}` }),
    );
    // Already the genus Homo, not yet Homo sapiens.
    expect(plain(drawn.textContent)).toContain(`${X.scene.already} ${X.events.homo}`);
    expect(plain(drawn.textContent)).toContain(`${X.scene.not_yet} ${X.events.sapiens}`);
  });

  it("looks at the Moon and at the oldest light by their buttons", async () => {
    renderWithProviders(<LookbackPage />);
    const drawn = await look();
    press(X.targets.moon);
    expect(status()).toContain(fill(P.status.arrived, { name: X.targets.moon, travel: "1.28 s" }));
    // Nothing on the line is younger than the Moon's light.
    expect(plain(drawn.textContent)).not.toContain(X.scene.not_yet);
    press(X.targets.glow);
    expect(status()).toContain(
      fill(P.status.arrived, { name: X.targets.glow, travel: `13.8 ${X.units.time.billion}` }),
    );
    expect(plain(drawn.textContent)).toContain(`${X.scene.not_yet} ${X.events.earth}`);
    expect(plain(drawn.textContent)).not.toContain(X.scene.already);
  });

  it("goes to a thing by its number, and stays within the fifteen", async () => {
    renderWithProviders(<LookbackPage />);
    await look();
    type(P.target, "2");
    expect(status()).toContain(fill(P.status.arrived, { name: X.targets.sun, travel: "8.32 min" }));
    type(P.target, "40");
    expect(field(P.target)).toHaveValue("15");
  });

  it("shows the oldest light moving away first and coming nearer later", async () => {
    renderWithProviders(<LookbackPage />);
    await look();
    press(X.targets.glow);
    const [away, nearer] = [P.status.recedes, P.status.nears].map((line) => plain(line).split("{{light}}")[1]);
    type(WAY, "10");
    expect(status()).toContain(away);
    type(WAY, "60");
    expect(status()).toContain(nearer);
    press(X.targets.andromeda);
    expect(field(WAY)).toHaveValue("100.0");
    type(WAY, "10");
    expect(status()).toContain(nearer);
  });

  it("lets the light fly to us once more, and stops as it arrives", async () => {
    // Frames of a tenth of a second at most, handed out by the test.
    const waiting = new Map<number, FrameRequestCallback>();
    let id = 0;
    let now = 0;
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      waiting.set(++id, callback);
      return id;
    });
    vi.stubGlobal("cancelAnimationFrame", (gone: number) => void waiting.delete(gone));
    const frames = (count: number) => {
      for (let k = 0; k < count; k++) {
        now += 50;
        const due = [...waiting.values()];
        waiting.clear();
        act(() => due.forEach((callback) => callback(now)));
      }
    };
    renderWithProviders(<LookbackPage />);
    await look();
    press(PLAY.start);
    frames(20);
    expect(status()).toContain(plain(P.status.nears).split("{{light}}")[1]);
    type(WAY, "99");
    press(PLAY.run);
    frames(20);
    expect(status()).toContain(
      fill(P.status.arrived, { name: X.targets.andromeda, travel: `2.5 ${X.units.time.million}` }),
    );
  }, 60_000);

  it("sets the thing and the moment of a check case up", async () => {
    renderWithProviders(<LookbackPage />);
    await look();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => void fireEvent.click(buttons[5]));
    expect(field(P.target)).toHaveValue("15");
    expect(field(WAY)).toHaveValue("29.4");
  });

  it("previews the thing in the telescope, no controls", async () => {
    renderWithProviders(<LookbackPreview paused />);
    expect(await look()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
