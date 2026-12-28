"""The fuel that carries the fuel: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import rocketequation as checks
from staunlabor.domain.experiments import rocket_equation as engine
from staunlabor.domain.experiments import rocketequation_figures

PAGE = engine.Setup()
#: What the page takes from D. Pettit, "The Tyranny of the Rocket Equation" (NASA, 2012), as he has it.
PETTIT_EXHAUST = {"solid": "3.0", "kerosene": "3.1", "hydrogen": "4.5", "nuclear": "8.3"}
PETTIT_SHARES = {"saturn": "85 %", "soyuz": "91 %", "can": "94 %", "payload": "4 %", "tank": "96 %"}


def test_nearly_nine_tenths_of_a_rocket_for_orbit_are_fuel():
    assert (PAGE.speed_km_s, PAGE.exhaust_km_s) == (9.7, 4.5)
    f = rocketequation_figures(PAGE)
    assert f"{f.fuel_t:.1f} {f.left_t:.1f} {f.launch_t:.1f}" == "88.4 11.6 8.6"
    assert f.fuel_t + f.left_t == pytest.approx(100, rel=1e-12)
    # Most of the fuel carries other fuel: were none carried along, 11.6 t could be sped up with far less than half of it.
    alone = f.left_t * PAGE.speed_km_s / PAGE.exhaust_km_s
    assert f"{alone:.0f}" == "25" and alone < f.fuel_t / 2


def test_the_first_km_a_second_costs_most_and_the_ninth_little():
    parts = engine.slices(PAGE)
    assert [f"{part.fuel_t:.1f}" for part in parts] == [
        "19.9",
        "16.0",
        "12.8",
        "10.2",
        "8.2",
        "6.6",
        "5.3",
        "4.2",
        "3.4",
        "1.9",
    ]
    assert [part.to_km_s for part in parts] == [1, 2, 3, 4, 5, 6, 7, 8, 9, 9.7]
    # Every whole step takes the same share of what there still is.
    shares = [(a.left_t - b.left_t) / a.left_t for a, b in pairwise(parts[:9])]
    assert shares == pytest.approx([1 - math.exp(-1 / 4.5)] * 8, rel=1e-12)
    f = engine.figures(PAGE)
    assert math.fsum(part.fuel_t for part in parts) == pytest.approx(f.fuel_t, rel=1e-12)
    assert parts[-1].left_t == pytest.approx(f.left_t, rel=1e-12)
    whole = engine.slices(engine.Setup(speed_km_s=5.0))
    assert len(whole) == 5 and whole[-1].to_km_s == 5.0
    assert [part.to_km_s for part in engine.slices(engine.Setup(speed_km_s=0.5))] == [0.5]


def test_the_second_half_of_the_fuel_brings_far_more_than_the_first():
    f = engine.figures(PAGE)
    assert f"{f.half_km_s:.1f} {9.7 - f.half_km_s:.1f} {f.half_km_s:.2f} {f.fuel_t / 2:.1f}" == "2.6 7.1 2.63 44.2"
    # Three quarters through, as on the preview's picture: a third of the rocket and half of the speed.
    late = engine.moment(PAGE, 0.75)
    assert f"{late.left_t:.0f} {late.speed_km_s:.1f}" == "34 4.9"


def test_each_further_km_a_second_multiplies_the_launch_mass():
    f = engine.figures(PAGE)
    assert f"{f.more_pct:.0f}" == "25"
    more = engine.figures(replace(PAGE, speed_km_s=10.7))
    assert more.launch_t / f.launch_t == pytest.approx(1 + f.more_pct / 100, rel=1e-12)
    # Twice the speed: the ratio squared.
    twice = engine.figures(replace(PAGE, speed_km_s=19.4))
    assert twice.launch_t == pytest.approx(f.launch_t**2, rel=1e-12)


def test_the_burn_against_momentum_step_by_step():
    # m dv = −u dm by the midpoint, 20 000 equal pieces of fuel.
    f = engine.figures(PAGE)
    piece, mass, speed = f.fuel_t / 20_000, 100.0, 0.0
    for k in range(1, 20_001):
        speed += 4.5 * piece / (mass - piece / 2)
        mass -= piece
        if k % 5000 == 0:
            now = engine.moment(PAGE, k / 20_000)
            assert (now.left_t, now.speed_km_s) == pytest.approx((mass, speed), rel=1e-7)
    assert speed == pytest.approx(9.7, rel=1e-7)
    start = engine.moment(PAGE, 0.0)
    assert (start.left_t, start.speed_km_s) == (100.0, 0.0)


def test_the_energy_in_the_exhaust():
    f = engine.figures(PAGE)
    assert f"{f.jet_mj_kg:.1f}" == "10.1"
    # A kilogram at 4500 m/s, in joules.
    assert f.jet_mj_kg * 1e6 == pytest.approx(0.5 * 4500**2, rel=1e-12)
    assert engine.figures(replace(PAGE, exhaust_km_s=9.0)).jet_mj_kg == 4 * f.jet_mj_kg


def test_the_largest_world_one_piece_can_leave():
    f = engine.figures(PAGE)
    assert engine.LEAST_LEFT_PCT == 4 and engine.ESCAPE_KM_S == 11.186
    assert (
        f"{f.fastest_km_s:.1f} {f.widest_radii:.1f} {f.fastest_km_s:.2f} {f.widest_radii:.2f}" == "14.5 1.3 14.48 1.29"
    )
    # At that speed 4 t of the 100 are left, 25 t at launch for each.
    edge = engine.figures(replace(PAGE, speed_km_s=f.fastest_km_s))
    assert (edge.left_t, edge.launch_t) == pytest.approx((4, 25), rel=1e-12)
    # The escape speed from the masses: G·M/R² = 9.82 m/s² at 6371 km, and in proportion to the radius at one density.
    assert math.sqrt(2 * 9.82 * 6.371e6) / 1000 == pytest.approx(engine.ESCAPE_KM_S, rel=1e-3)


def test_pettits_own_radius_does_not_follow_from_his_numbers():
    # 9680 km against his 6670 km, "50% larger": more than the equation gives with his 96 per cent and 4.5 km/s.
    assert f"{9680 / 6670:.2f}" == "1.45"
    assert engine.figures(PAGE).widest_radii < 1.3 < 9680 / 6670


def test_the_buttons_goals():
    assert engine.GOALS == {"moon": 2.4, "mars": 5.0, "orbit": 9.7, "earth": 11.2}
    # Wikipedia's escape speeds, to a tenth as the slider steps.
    assert [f"{v:.1f}" for v in (2.38, 5.03, engine.ESCAPE_KM_S)] == ["2.4", "5.0", "11.2"]
    left = {name: f"{engine.figures(engine.Setup(speed_km_s=v)).left_t:.1f}" for name, v in engine.GOALS.items()}
    assert left == {"moon": "58.7", "mars": "32.9", "orbit": "11.6", "earth": "8.3"}


def test_what_the_check_cases_say_in_words():
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    digits = (1, 1, 1, 1, 2, 2)
    spelt = [f"{c.measured():.{d}f}" for c, d in zip(checks.CASES, digits, strict=True)]
    assert spelt == ["88.4", "67.1", "83.1", "26.1", "2.63", "1.29"]
    assert [c.expected() for c in checks.CASES[:4]] == [88.4, 67.1, 83.0, 26.0]
    # Hippke's 350 s, times his 9.81 m/s².
    assert checks.CASES[3].setting["exhaust_km_s"] == pytest.approx(350 * 9.81 / 1000, rel=1e-12)


def test_the_figures_stand_in_the_text_as_the_sources_and_the_engine_have_them():
    root = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/rocketequation"
    text = json.loads((root / "de-CH.json").read_text(encoding="utf-8"))["experiments"]["rocketequation"]
    said = {
        ("play", "exhaust_hint"): tuple(f"{v} km/s" for v in PETTIT_EXHAUST.values()),
        ("play", "speed_hint"): ("9.7 km/s",),
        ("play", "fastest"): (f"{engine.LEAST_LEFT_PCT:.0f} %",),
        ("model", "power"): ("4.5 km/s", "25 %"),
        ("model", "jet"): ("10.1 MJ", "4.5 km/s"),
        # Wikipedia's years.
        ("model", "history"): ("1903", "1810", "1912", "1920"),
        ("sweet", "answer"): ("19.9 t", "3.4 t", "2.6 km/s", "7.1 km/s"),
        ("sweet", "real"): tuple(PETTIT_SHARES[k] for k in ("saturn", "soyuz", "can", "payload")),
        ("sweet", "planet"): (PETTIT_SHARES["tank"], "14.5 km/s", "1.3-mal"),
        # Hippke 2018: up to ten Earth masses.
        ("sweet", "others"): ("zehn Erdmassen", "um die Hälfte"),
    }
    for (part, key), figures in said.items():
        words = text[part][key].replace("\u00a0", " ")
        for figure in figures:
            assert figure in words, (part, key, figure)


@pytest.mark.parametrize(
    "wrong",
    [
        {"speed_km_s": 0.4},
        {"speed_km_s": 20.1},
        {"speed_km_s": math.nan},
        {"exhaust_km_s": 1.9},
        {"exhaust_km_s": 9.1},
    ],
)
def test_what_is_no_rocket_is_refused(wrong):
    with pytest.raises(ValueError):
        replace(PAGE, **wrong)


@pytest.mark.parametrize("used", [-0.01, 1.01, math.nan])
def test_the_fuel_used_up_is_a_share(used):
    with pytest.raises(ValueError):
        engine.moment(PAGE, used)
