"""The jet breaks into drops: the engine against the physics its page states.

Asserted here is every figure of the page's prose: the page's stream of 2 mm and half a metre a second, 1.6 mL/s, smooth for 17 cm and
144 ms, then 185 drops of 2.5 mm a second; ripples of 0.45 Å grown twenty-two million times; the ripple 2.7 radii long at the tap and 20
where it breaks; the threshold of 6.28 and the fastest of 9.01 radii; the skin saved; the push of a thousandth of a millimetre; the
students' bottle, whose stream broke sooner; and 19 cm with the ripple's inertia.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results, tapbeads
from staunlabor.domain.experiments import plateau_rayleigh as engine

pytestmark = pytest.mark.unit

PAGE = engine.Stream()
PUSHED = replace(PAGE, mode="push")
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/tapbeads"
#: Kooij and others: "We measured the breakup length in 158 separate experiments".
EXPERIMENTS = 158
#: Where the growth chart ends, in radii (``CHART.to`` in ``tapbeads-views.tsx``).
CHART_TO = 250


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_page_names_as_many_experiments_as_the_paper(code):
    text = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["tapbeads"]
    assert str(EXPERIMENTS) in text["model"]["start"]


def test_the_longest_ripple_at_a_break_stays_on_the_chart():
    """The sliders' corner: the thickest and slowest stream, the longest push, just high enough not to be overtaken."""
    corner = engine.Stream(0.0025, 0.4, 1.0, mode="push", wave_radii=20.0, ripple_m=3.45e-5)
    f = engine.figures(corner)
    assert f.kind == "pushed" and f"{f.stretched:.0f}" == "244"
    assert f.stretched < CHART_TO


def test_the_page_s_stream_is_smooth_for_a_hand_s_length_and_then_185_drops_a_second():
    f = engine.figures(PAGE)
    assert f.kind == "own"
    assert f"{f.flow_ml_s:.1f}" == "1.6"
    assert f"{f.weber:.1f}" == "3.4"
    assert f"{100 * f.break_m:.0f}" == "17"
    assert f"{1000 * f.break_s:.0f}" == "144"
    assert f"{1000 * f.width_m:.1f}" == "1.0"
    assert f"{f.drops_per_s:.0f}" == "185"
    assert f"{1000 * f.drop_m:.1f}" == "2.5"
    assert f"{100 * f.saved:.0f}" == "39"


def test_its_ripples_start_under_half_an_angstrom_and_grow_twenty_two_million_times():
    f = engine.figures(PAGE)
    assert f"{1e10 * f.thermal_m:.2f}" == "0.45"
    assert f"{f.efolds:.1f}" == "16.9"
    assert f"{0.001 / f.thermal_m / 1e6:.0f}" == "22"
    assert f"{1000 * f.efold_s:.1f}" == "10.8"


def test_the_ripple_that_wins_was_too_short_to_grow_at_the_tap_until_the_fall_stretched_it():
    f = engine.figures(PAGE)
    assert f"{f.wave:.1f}" == "2.7" and f"{f.stretched:.0f}" == "20"
    assert engine.growth(f.wave) == 0
    assert f.wave < f.threshold < f.stretched


def test_the_stream_looks_smooth_for_fourteen_of_its_seventeen_centimetres():
    """The ripple is a twentieth of the radius high only in the last 3 cm."""
    grown = engine.course(PAGE)
    f = engine.figures(PAGE)
    step = f.break_s / (len(grown) - 1)
    first = next(n for n, share in enumerate(grown) if share > math.log(0.05)) * step
    fallen = PAGE.speed_m_s * first + engine.G0 * first**2 / 2
    assert f"{100 * fallen:.0f}" == "14"
    assert grown[0] == pytest.approx(-f.efolds) and grown[-1] == 0
    assert grown == sorted(grown)


def test_only_a_ripple_longer_than_the_circumference_grows_and_nine_radii_fastest():
    f = engine.figures(PAGE)
    assert f"{f.threshold:.2f}" == "6.28" and f"{f.fastest:.2f}" == "9.01"
    assert engine.growth(6.28) == 0 < engine.growth(6.29)
    # Wikipedia's ka ≈ 0.697.
    assert f"{2 * math.pi / f.fastest:.3f}" == "0.697"
    best = engine.growth(f.fastest)
    assert f"{best:.3f}" == "0.343"
    assert all(engine.growth(0.1 * n) <= best for n in range(1, 400))


def test_a_slight_ripple_costs_skin_below_the_threshold_and_saves_some_above_it():
    """``ΔA/A = −(1 − x²)·s²/4`` at the same volume, against the area summed along one ripple."""
    s, rings = 0.01, 4000
    for radii in (4.0, 5.0, 9.0, 15.0):
        x = 2 * math.pi / radii
        base = 1 / math.sqrt(1 + s * s / 2)
        turns = [2 * math.pi * (n + 0.5) / rings for n in range(rings)]
        skin = (
            sum(base * (1 + s * math.cos(t)) * math.sqrt(1 + (base * s * x * math.sin(t)) ** 2) for t in turns) / rings
        )
        assert skin - 1 == pytest.approx(-(1 - x * x) * s * s / 4, rel=1e-3)
        assert (skin < 1) == (radii > engine.THRESHOLD)


def test_drops_have_less_skin_from_four_and_a_half_radii_on():
    """Between 4.5 and 6.28 radii the drops would have less skin, but no slight ripple leads there."""

    def saved(radii: float) -> float:
        r = (0.75 * radii) ** (1 / 3)
        return 1 - 4 * math.pi * r * r / (2 * math.pi * radii)

    assert saved(4.5) == pytest.approx(0, abs=1e-12)
    assert f"{100 * saved(9.01):.0f}" == "21"
    f = engine.figures(PAGE)
    assert f.saved == pytest.approx(saved(f.stretched), rel=1e-9)


def test_the_drop_holds_the_water_of_one_wave():
    for stream in (PAGE, PUSHED, replace(PAGE, speed_m_s=2.0)):
        f = engine.figures(stream)
        assert f.drops_per_s * math.pi * f.drop_m**3 / 6 * 1e6 == pytest.approx(f.flow_ml_s, rel=1e-12)
        # And the flow is the same where the stream breaks.
        speed = stream.speed_m_s + engine.G0 * f.break_s
        assert math.pi * f.width_m**2 / 4 * speed * 1e6 == pytest.approx(f.flow_ml_s, rel=1e-12)


def test_a_push_of_a_thousandth_of_a_millimetre_halves_the_way_and_six_radii_are_best_in_falling_water():
    f = engine.figures(PUSHED)
    assert f.kind == "pushed" and f"{100 * f.break_m:.1f}" == "7.8"
    assert f"{f.drops_per_s:.0f}" == "56" and f"{1000 * f.drop_m:.1f}" == "3.8"
    ways = {w: engine.figures(replace(PUSHED, wave_radii=float(w))).break_m for w in range(3, 13)}
    assert min(ways, key=ways.__getitem__) == 6
    assert f"{100 * ways[6]:.1f}" == "5.4"


def test_a_push_too_long_or_too_weak_is_overtaken_by_the_water_s_own_ripples():
    own = engine.figures(PAGE)
    for change in ({"wave_radii": 15.0}, {"ripple_m": 1e-9}):
        f = engine.figures(replace(PUSHED, **change))
        assert f.kind == "own" and f.break_m == own.break_m and f.wave == own.wave


def test_a_faster_or_thicker_stream_stays_whole_for_longer_and_a_slow_thin_one_drips():
    reached = [engine.figures(replace(PAGE, speed_m_s=v)).break_m for v in (0.4, 0.5, 1.0, 2.0)]
    assert reached == sorted(reached)
    assert f"{100 * reached[-1]:.0f}" == "45"
    assert engine.figures(replace(PAGE, speed_m_s=2.0)).kind == "whole"
    thick = [engine.figures(replace(PAGE, diameter_m=d)).break_m for d in (0.001, 0.0015, 0.002, 0.0025)]
    assert thick == sorted(thick)
    thin = engine.figures(engine.Stream(diameter_m=0.001, speed_m_s=0.4))
    assert thin.kind == "drips" and thin.weber < engine.JETTING


def test_a_bottle_with_a_hole_broke_its_stream_far_sooner_than_heat_alone_would():
    """Paisie and Sergiu, J. Emerg. Investig. 6 (2023), table 1.1: radius 1.16 mm, 12.26 cm of water over the hole, whole for 14.2 cm.
    The speed is Torricelli's for that head. A ripple of 1 to 10 µm at the hole would do what they saw."""
    bottle = engine.Stream(diameter_m=0.00232, speed_m_s=math.sqrt(2 * engine.G0 * 0.1226), height_m=1.0)
    measured = 0.142
    assert f"{100 * engine.figures(bottle).break_m:.0f}" == "52"
    small = engine.figures(replace(bottle, mode="push", ripple_m=1e-6)).break_m
    large = engine.figures(replace(bottle, mode="push", ripple_m=1e-5)).break_m
    assert large < measured < small
    assert f"{100 * small:.0f}" == "19" and f"{100 * large:.0f}" == "12"
    assert engine.RIPPLE_M[0] < 1e-6 and 1e-6 / engine.thermal_m() > 20_000


def test_with_the_ripple_s_own_inertia_it_is_19_cm():
    full = next(case for case in tapbeads.CASES if case.key == "stretched").expected()
    assert f"{100 * full:.0f}" == "19"


def test_the_sum_s_steps_and_the_tried_lengths_are_fine_enough(monkeypatch):
    coarse = engine.figures(PAGE)
    monkeypatch.setattr(engine, "STEP", 0.02)
    fine = engine.figures(PAGE)
    assert coarse.break_m == pytest.approx(fine.break_m, rel=1e-3)
    assert abs(coarse.wave - fine.wave) <= 0.11
    monkeypatch.setattr(engine, "STEP", 0.1)
    # Every tenth from one radius on, without the coarse look before.
    streams = (PAGE, engine.Stream(0.001, 2.0), engine.Stream(0.0025, 0.4))
    quick = [engine.figures(stream) for stream in streams]
    monkeypatch.setattr(engine, "TRIED", (10, 95, 1))
    assert [engine.figures(stream) for stream in streams] == quick


@pytest.mark.parametrize(
    "bad",
    [
        {"diameter_m": 0.0009},
        {"diameter_m": math.nan},
        {"speed_m_s": 0.39},
        {"speed_m_s": 2.1},
        {"height_m": 1.01},
        {"mode": "shaken"},
        {"wave_radii": 2.9},
        {"ripple_m": 0.0},
        {"ripple_m": 2e-4},
    ],
)
def test_it_refuses_what_the_page_cannot_set(bad):
    with pytest.raises(ValueError, match=r"stream|speed|fall|alone|ripple"):
        engine.Stream(**bad)


def test_a_ripple_without_a_length_is_refused():
    for radii in (0.0, -1.0, math.inf):
        with pytest.raises(ValueError, match="length"):
            engine.growth(radii)


def test_the_checks_hold_and_come_close_as_their_words_say():
    found = {r.key: r for r in results("tapbeads")}
    assert len(found) == 6
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [k for k, r in found.items() if r.derived] == ["stretched"]
    assert f"{1000 * found['whole'].expected:.0f}" == "60"
    assert f"{found['drop'].measured / 0.002:.2f}" == "1.89"
    # The Ohnesorge number in the legend of that law, for 1 mm of water.
    assert f"{1.0016e-3 / math.sqrt(engine.WATER_KG_M3 * 0.001 * engine.WATER_N_M):.3f}" == "0.004"
