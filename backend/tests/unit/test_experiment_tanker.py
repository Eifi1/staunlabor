"""The milk drives on (the page ``tanker``): the figures its texts state, the run against what must hold of any milk in a tank (its amount,
its momentum, its beat, where it comes to rest), how little the pieces and the slot matter, the refusals and the checks."""

import json
import math
import re
from dataclasses import replace
from itertools import product
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import tank_sloshing as engine
from staunlabor.domain.experiments.tank_sloshing import Run, Setup, figures, rest, run

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/tanker"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()
FILLS = [k / 20 for k in range(2, 20)]


@pytest.fixture(scope="module")
def page() -> Run:
    return run(PAGE)


def _farthest(done: Run) -> float:
    return max(frame.shift_m for frame in done.frames)


def test_half_full_shifts_the_most_at_every_braking() -> None:
    for brake, chambers in product((1, 3, 6), (1, 4)):
        moved = {fill: rest(Setup(fill, brake, 50, chambers)).moved_tm for fill in FILLS}
        assert max(moved, key=lambda fill: moved[fill]) == 0.5
        # The air's side of it: a filling and its mirror shift the same.
        for fill in FILLS[:-1]:
            assert moved[fill] == pytest.approx(moved[round(1 - fill, 2)], rel=1e-6)


def test_the_figures_of_the_start(page: Run) -> None:
    f, settled = figures(PAGE), rest(PAGE)
    assert f"{f.mass_t:.1f} {f.solid_kn:.0f} {f.period_s:.1f} {f.stop_s:.1f}" == "12.2 37 5.4 4.6"
    assert f"{settled.shift_m:.2f} {settled.moved_tm:.1f}" == "1.52 18.6"
    pushes = [frame.push_kn for frame in page.frames]
    assert f"{page.peak_kn:.0f} {pushes.index(page.peak_kn) * engine.FRAME_S:.1f}" == "67 1.3"
    # At first next to nothing, and all along the braking forward.
    assert pushes[1] < 0.05 * f.solid_kn and min(pushes[:47]) >= 0
    # The lorry stands from picture 47 on: soon after, the milk pushes it on, later back.
    after = pushes[48:]
    assert f"{max(after):.0f} {min(after):.0f}" == "27 -20"
    assert after.index(max(after)) < after.index(min(after)) and after.index(max(after)) < 5


def test_the_push_grows_with_the_mass_but_a_full_tank_does_not_overshoot() -> None:
    peaks = [run(replace(PAGE, fill=fill)).peak_kn for fill in (0.1, 0.3, 0.5, 0.7, 0.9)]
    assert peaks == sorted(peaks) and f"{peaks[-1]:.0f}" == "138"
    full = run(replace(PAGE, fill=1.0))
    assert f"{full.peak_kn:.0f}" == "73" and full.peak_kn == pytest.approx(2 * figures(PAGE).solid_kn)
    assert full.frames[47].push_kn < full.peak_kn and all(f.push_kn == 0 and f.shift_m == 0 for f in full.frames[48:])
    assert rest(replace(PAGE, fill=1.0)).moved_tm == 0 and figures(replace(PAGE, fill=1.0)).period_s is None


def test_a_little_milk_far_is_as_much_as_much_milk_hardly() -> None:
    low, high = rest(replace(PAGE, fill=0.1)), rest(replace(PAGE, fill=0.9))
    assert f"{low.moved_tm:.1f} {high.moved_tm:.1f} {low.shift_m:.2f} {high.shift_m:.2f}" == "6.8 6.8 2.77 0.31"


def test_four_chambers_shift_far_less() -> None:
    four = replace(PAGE, chambers=4)
    assert f"{rest(four).moved_tm:.1f}" == "1.4"
    assert figures(four).period_s == pytest.approx((figures(PAGE).period_s or 0) / 4)
    assert _farthest(run(four)) < _farthest(run(PAGE)) / 4


def test_the_tilt_reaches_the_roof_and_bares_the_floor() -> None:
    slope = PAGE.brake_m_s2 / engine.G
    assert f"{math.degrees(math.atan(slope)):.0f} {slope * engine.LENGTH_M:.1f}" == "17 2.3"
    assert f"{math.degrees(math.atan(5 / engine.G)):.2f}" == "27.01"
    middle, reach = rest(PAGE).middle_m, slope * engine.LENGTH_M / 2
    assert f"{2 * engine.RADIUS_M:.2f}" == "2.03"
    assert middle + reach > 2 * engine.RADIUS_M and middle - reach < 0


@pytest.mark.parametrize("setup", [PAGE, Setup(0.9, 6, 30, 1), Setup(0.1, 6, 30, 1), Setup(0.3, 2, 20, 3)])
def test_no_milk_is_lost_and_the_walls_take_its_momentum(setup: Setup) -> None:
    chamber = engine._Chamber(setup)
    start, t, pushed = sum(chamber.sections), 0.0, 0.0
    stop = figures(setup).stop_s
    while t < stop + 2:
        dt, push = chamber.step(1.0, stop - t, setup.brake_m_s2)
        t += dt
        pushed += push
    assert sum(chamber.sections) == pytest.approx(start, rel=1e-4)
    # What the braking gave the milk, seen from the lorry, less what the walls took is what still flows.
    gained = start * chamber.dx * setup.speed_km_h / 3.6
    assert pushed + sum(chamber.flows) * chamber.dx == pytest.approx(gained, rel=1e-3)


def test_a_gentle_braking_swings_about_the_rest_in_merians_beat() -> None:
    """The milk of the least braking, deep and well below the roof: its centre is farthest forward after half a beat."""
    s = Setup(0.5, 1.0, 80, 4)
    shifts = [frame.shift_m for frame in run(s).frames]
    beat = figures(s).period_s or 0
    assert shifts.index(max(shifts[:12])) * engine.FRAME_S == pytest.approx(beat / 2, abs=0.1)
    whole = shifts[: round(5 * beat / engine.FRAME_S)]
    assert sum(whole) / len(whole) == pytest.approx(rest(s).shift_m, rel=0.05)


@pytest.mark.parametrize(("name", "value"), [("CELLS", 192), ("SLOT_M_S", 60.0)])
def test_pieces_and_slot_change_little(monkeypatch: pytest.MonkeyPatch, page: Run, name: str, value: float) -> None:
    monkeypatch.setattr(engine, name, value)
    engine._table.cache_clear()
    other = run(PAGE)
    monkeypatch.undo()
    engine._table.cache_clear()
    assert other.peak_kn == pytest.approx(page.peak_kn, rel=0.1)
    assert _farthest(other) == pytest.approx(_farthest(page), rel=0.01)


def test_the_beat_agrees_with_the_study() -> None:
    """At 40, 60 and 80 % of the height; the texts name the three numbers beside the study's 0.16, 0.21 and 0.26."""
    shares = [engine._section(h * 2 * engine.RADIUS_M) / engine.SECTION_M2 for h in (0.4, 0.6, 0.8)]
    assert [f"{1 / (figures(replace(PAGE, fill=f)).period_s or 1):.2f}" for f in shares] == ["0.16", "0.21", "0.27"]


def test_the_run_ends_ten_seconds_after_the_stop(page: Run) -> None:
    f = figures(PAGE)
    assert f.end_s == f.stop_s + 10 and len(page.frames) == math.ceil(f.end_s / engine.FRAME_S) + 1
    assert all(len(frame.levels_m) == engine.CELLS for frame in page.frames)
    assert all(0 <= level <= 2 * engine.RADIUS_M for frame in page.frames for level in frame.levels_m)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"fill": 0.09}, r"fill must be 0\.1 to 0\.95, or 1"),
        ({"fill": 0.97}, r"fill must be 0\.1 to 0\.95, or 1"),
        ({"brake_m_s2": 6.1}, "brake_m_s2 must be 1 to 6"),
        ({"speed_km_h": math.nan}, "speed_km_h must be 20 to 80"),
        ({"chambers": 5}, "chambers must be 1, 2, 3 or 4"),
    ],
)
def test_a_setting_out_of_bounds_is_refused(change: dict[str, float], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)  # type: ignore[arg-type]


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_the_engines_figures(code: str) -> None:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words = json.loads(text)["experiments"]["tanker"]
    point = "," if code in ("es", "fr", "it", "hu") else "."
    stated = {
        ("model", "tilt"): ["3", "17", "7.55", "2.3"],
        ("model", "moved"): ["18.6", "1"],
        ("model", "swap"): ["10", "90"],
        ("model", "push"): ["1.3", "67", "37", "90", "138"],
        ("model", "beat"): ["5.4", "4.6", "50"],
        ("model", "after"): ["27", "20"],
        ("model", "chambers"): ["1.4", "18.6"],
        # The year of the report (R. D. Ervin, M. Barnes, A. Wolfe, "Liquid Cargo Shifting and the Stability of Cargo Tank Trucks").
        ("model", "real"): ["1985"],
        ("computed", "pieces"): ["7.55", "2.03", "96"],
        ("computed", "roof"): ["0.1"],
        ("computed", "tested"): ["40", "60", "80", "0.16", "0.21", "0.27", "0.26", "10", "1"],
        ("sweet", "caption"): ["3"],
        ("sweet", "mirror"): ["6.8", "18.6"],
        ("sweet", "price"): ["73"],
        ("play", "hint"): ["10"],
        ("play", "caption"): ["2"],
        ("play", "fill_hint"): ["100"],
    }
    for (part, key), numbers in stated.items():
        # The 2 and 3 of "m/s²" are raised, the t of "t·m" no digit: only figures are found.
        found = set(re.findall(rf"\d+(?:\{point}\d+)?", words[part][key]))
        assert found == {n.replace(".", point) for n in numbers}, f"{part}.{key}"


def test_the_checks_hold() -> None:
    shown = results("tanker")
    assert [r.key for r in shown] == ["low", "middle", "high", "full", "balance", "swap"]
    for r in shown:
        assert r.deviation <= r.tolerance, r.key
    assert [f"{r.expected:.3g}" for r in shown] == ["0.16", "0.21", "0.26", "0", "36.7", "15.3"]
