"""Hot in front, cold behind: the view factor against NIST's whole table and by hand, the fire's size, what each side of a body gains
and loses, and every figure the page's texts give, in all seven languages."""

from __future__ import annotations

import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import bonfire as checks
from staunlabor.domain.experiments import stove_radiation as engine

PAGE = engine.Setup()
SHOWN = engine.figures(PAGE)
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/bonfire"
PAGE_FILE = Path(__file__).parents[3] / "frontend/src/features/experiments/bonfire-page.tsx"

#: NISTIR 6546, §1: "1.4 kW/m2 (450 Btu/h/ft2) for people", HUD's acceptable separation distance from burning liquids and gases.
HUD_W_M2 = 1400
#: Wikipedia, "Thermal radiation", the table after NFPA 921: 2.5 kW/m², "Human skin: burns after prolonged exposure".
NFPA_W_M2 = 2500
#: NIST's data file of the crib: the mean heat from 1326 to 1447 s, the two minutes over which its flux is averaged.
CRIB_MEAN_KW = 377

#: NISTIR 6546, table 3, some of its rows: the way from the cylinder's edge in widths, and the view factor for heights of 0.1 to 1
#: width, of a spot on the ground turned so that it receives the most.
NIST_TABLE = {
    0.1: (0.331, 0.442, 0.481, 0.497, 0.506, 0.510, 0.513, 0.515, 0.517, 0.518),
    0.5: (0.056, 0.107, 0.149, 0.183, 0.208, 0.227, 0.242, 0.253, 0.261, 0.268),
    1.0: (0.020, 0.039, 0.057, 0.074, 0.089, 0.102, 0.114, 0.125, 0.134, 0.141),
    3.0: (0.003, 0.006, 0.009, 0.012, 0.015, 0.017, 0.020, 0.023, 0.025, 0.028),
    10.0: (0.000, 0.001, 0.001, 0.001, 0.001, 0.002, 0.002, 0.002, 0.003, 0.003),
}


def _lying(flame: float, away: float) -> float:
    """The view factor of a cylinder one wide from a spot on the ground that looks straight up."""
    n, r = 400, 0.5
    d = away + r
    total = 0.0
    for k in range(n + 1):
        u = -math.pi / 2 + k * math.pi / n
        psi = math.asin(r * math.sin(u) / d)
        near = d * math.cos(psi) - r * math.cos(u)
        weight = 1 if k in (0, n) else 4 if k % 2 else 2
        total += weight * math.sin(math.atan2(flame, near)) ** 2 / 2 * r * math.cos(u) / (d * math.cos(psi))
    return total * math.pi / n / 3 / math.pi


@pytest.mark.parametrize("away", NIST_TABLE)
def test_the_view_factor_is_nists_table(away: float) -> None:
    # NIST turns the spot to where it receives the most: upright and lying parts add as a right triangle's sides.
    for k, held in enumerate(NIST_TABLE[away], start=1):
        most = math.hypot(engine.view_factor(1.0, k / 10, away, 0.0), _lying(k / 10, away))
        assert most == pytest.approx(held, abs=5.1e-4)


def test_a_spot_above_the_flame_sees_its_lid_and_a_spot_turned_away_nothing() -> None:
    # A disc of the ground's height seen from above it, by brute force over its area: dF = cos θ₁·cos θ₂/(π·s²)·dA.
    n = 300
    total = 0.0
    for i in range(n):
        for j in range(n):
            x, y = (2 * (i + 0.5) / n - 1) * 0.5, (2 * (j + 0.5) / n - 1) * 0.5
            if x * x + y * y < 0.25:
                s2 = (1.5 + x) ** 2 + y * y + 1.5**2
                total += (1.5 + x) * 1.5 / (math.pi * s2 * s2) / n**2
    assert engine.view_factor(1.0, 1e-9, 1.0, 1.5) == pytest.approx(total, rel=2e-3)
    assert engine.view_factor(1.0, 2.7, 5.0, 1.5, math.pi) == 0
    past = math.pi / 2 + math.asin(0.5 / 5.5)
    assert (
        engine.view_factor(1.0, 2.7, 5.0, 1.5, past + 1e-6) == 0 < engine.view_factor(1.0, 2.7, 5.0, 1.5, past - 1e-3)
    )
    assert engine.view_factor(1.0, 2.7, 5.0, 1.5, 0.4) == pytest.approx(
        engine.view_factor(1.0, 2.7, 5.0, 1.5) * math.cos(0.4)
    )


def test_the_flames_shell_sends_out_the_radiated_part() -> None:
    for width in (0.3, 1.0, 3.0):
        f = engine.fire(width)
        shell = math.pi * width * f.flame_m + math.pi * width**2 / 4
        assert f.emissive_kw_m2 * shell == pytest.approx(engine.RADIATED * f.heat_kw)
        assert f.flame_m > width
    # NIST's crib: 396 kW on a square of 22 inches.
    assert pytest.approx(engine.BURN_KW_M2, rel=2e-3) == 396 / 0.5588**2


def test_the_figures_of_the_page() -> None:
    f = SHOWN.fire
    assert (round(f.heat_kw, -1), f"{f.flame_m:.1f}", round(f.emissive_kw_m2)) == (1000, "2.7", 38)
    assert f"{100 * SHOWN.view:.1f}" == "2.9"
    assert (round(SHOWN.arrives_w_m2), round(SHOWN.taken_w_m2)) == (1102, 1080)
    assert (round(SHOWN.air_w_m2), round(SHOWN.glow_w_m2), round(SHOWN.loss_w_m2)) == (98, 161, 259)
    assert (round(SHOWN.front_w_m2), round(SHOWN.back_w_m2)) == (821, -259)
    assert SHOWN.warm_to_deg is not None and round(SHOWN.warm_to_deg) == 76
    assert round(SHOWN.turning_w_m2) == 85
    assert round(engine.taken_w_m2(PAGE, math.pi / 2)) == 24
    assert SHOWN.even_m is not None and f"{SHOWN.even_m:.1f}" == "10.7"
    assert round(engine.SKIN_K - engine.ZERO_C) == 34


def test_twice_as_far_about_a_quarter_arrives_and_wind_calls_one_closer() -> None:
    far = engine.figures(replace(PAGE, distance_m=10.0))
    assert round(far.arrives_w_m2) == 301
    assert 0.25 < far.arrives_w_m2 / SHOWN.arrives_w_m2 < 0.28
    windy = engine.figures(replace(PAGE, wind_m_s=1.0))
    assert round(windy.loss_w_m2) == 458
    assert windy.even_m is not None and f"{windy.even_m:.1f}" == "7.9"


def test_behind_a_board_the_front_is_as_cold_as_the_back() -> None:
    shut = engine.figures(replace(PAGE, board=True))
    assert shut.front_w_m2 == shut.back_w_m2 == shut.turning_w_m2 == SHOWN.back_w_m2
    assert shut.arrives_w_m2 == 0 and shut.warm_to_deg is None and shut.even_m is None
    assert shut.view == SHOWN.view


def test_the_back_never_gains_and_the_front_only_nearer_than_the_even_way() -> None:
    for width in (0.3, 1.0, 3.0):
        for air, wind in ((-20.0, 5.0), (5.0, 0.0), (25.0, 0.0)):
            setup = engine.Setup(width_m=width, air_c=air, wind_m_s=wind)
            even = engine.figures(setup).even_m
            for way in (1.5, 3.0, 8.0, 20.0):
                f = engine.figures(replace(setup, distance_m=way))
                assert f.back_w_m2 == -f.loss_w_m2 < 0
                assert f.front_w_m2 > f.turning_w_m2 > f.back_w_m2
                assert (f.front_w_m2 > 0) == (f.warm_to_deg is not None) == (even is not None and way < even)


def test_a_small_fire_in_a_cold_gale_warms_nobody() -> None:
    lost = engine.figures(engine.Setup(width_m=0.3, distance_m=1.0, air_c=-20.0, wind_m_s=5.0))
    assert lost.even_m is None and lost.warm_to_deg is None and lost.front_w_m2 < 0


def test_still_air_takes_less_than_any_wind_that_counts() -> None:
    assert engine.losses_w_m2(5.0, 0.0)[0] == pytest.approx(3.4 * 28.85)
    assert engine.losses_w_m2(5.0, 0.1) == engine.losses_w_m2(5.0, 0.0)
    assert engine.losses_w_m2(5.0, 2.0)[0] == pytest.approx(10.3 * 2**0.6 * 28.85)
    # Wikipedia: a person of 2 m² at 307 K radiates "approximately 1000 W".
    assert pytest.approx(1000, rel=0.02) == 2 * engine.SKIN_EMISSIVITY * engine.SIGMA * engine.SKIN_K**4


def test_the_round_is_fine_enough() -> None:
    for setup in (PAGE, engine.Setup(width_m=3.0, distance_m=1.0)):
        n = 720
        mean = sum(engine.taken_w_m2(setup, math.pi * (k + 0.5) / n) for k in range(n)) / n
        f = engine.figures(setup)
        assert f.turning_w_m2 + f.loss_w_m2 == pytest.approx(mean, rel=2e-3)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"width_m": 0.29}, "0.3 to 3 m across"),
        ({"width_m": math.nan}, "0.3 to 3 m across"),
        ({"distance_m": 0.99}, "1 to 20 m from the fire"),
        ({"height_m": 1.71}, "0 to 1.7 m above"),
        ({"air_c": 25.1}, "-20 to 25 °C"),
        ({"wind_m_s": 5.1}, "0 to 5 m/s"),
    ],
)
def test_it_refuses_what_the_sliders_do_not_reach(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=re.escape(says)):
        engine.figures(replace(PAGE, **change))


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_case_holds(case: checks.Case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_check_cases_figures() -> None:
    shown = {case.key: (case.expected(), case.measured()) for case in checks.CASES}
    assert round(shown["crib"][1]) == 531 and round(100 * (shown["crib"][1] / 477 - 1)) == 11
    assert f"{shown['flame'][0]:.2f}" == "2.69" and round(1000 * SHOWN.fire.heat_kw) == 997_456
    assert f"{shown['wind'][0]:.1f}" == "450.4"
    assert f"{shown['far'][0]:.2f}" == "7.35"
    assert f"{shown['edge'][0]:.2f}" == "76.12"
    assert f"{SHOWN.loss_w_m2:.2f}/{SHOWN.taken_w_m2:.2f}" == "259.08/1080.13"
    assert f"{SHOWN.loss_w_m2 / SHOWN.taken_w_m2:.4f}" == "0.2399"
    assert f"{shown['turning'][0]:.1f}" == "84.7"


def test_with_the_mean_heat_of_nists_two_minutes_it_is_504(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(engine, "BURN_KW_M2", CRIB_MEAN_KW / 0.5588**2)
    arrives = engine.figures(checks._CRIB_FIRE).arrives_w_m2
    assert (round(arrives), round(100 * (arrives / 477 - 1))) == (504, 6)


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_status_names_the_two_guides_from_which_on_it_speaks(code: str) -> None:
    status = json.loads((WORDS / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["bonfire"]["play"][
        "status"
    ]
    assert f"{HUD_W_M2}" in status["strong"] and "HUD" in status["strong"]
    assert f"{NFPA_W_M2}" in status["burns"] and "NFPA" in status["burns"]
    page = PAGE_FILE.read_text(encoding="utf-8")
    assert f"const GUIDE_W_M2 = {HUD_W_M2};" in page and f"const BURNS_W_M2 = {NFPA_W_M2};" in page


def _texts(tree: object) -> list[str]:
    return [t for v in tree.values() for t in _texts(v)] if isinstance(tree, dict) else [str(tree)]


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_texts_give_these_figures(code: str) -> None:
    said = json.loads((WORDS / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["bonfire"]
    plain = {
        part: " ".join(_texts(said[part])).replace("\u00a0", " ").replace(",", ".")
        for part in ("sweet", "model", "computed")
    }
    for part, figures in {
        "sweet": "1080 259 35 65 76° 24 1102 301 10.7 7.9 85",
        "model": "1270 1000 2.7 38 35 2.9 1102 98 161 259 458 821 477 531 11 396 377 504 6",
        "computed": "64 3.4 10.3 0.6 307 34",
    }.items():
        for figure in figures.split():
            assert re.search(rf"(?<![\d.]){re.escape(figure)}(?![\d])", plain[part]), f"{code} {part}: {figure}"
