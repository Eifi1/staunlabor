"""The Moon's one face (the page ``moonface``): the figures its texts state, the sixth power of the distance, the moons that lock and
the one that does not, the status line's cases, the refusals and the check cases."""

import json
import math
from dataclasses import replace
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import moonface as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import tidal_locking as engine
from staunlabor.domain.experiments.tidal_locking import AGE_A, BODIES, Setup, figures

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/moonface"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
THIRD = dict(
    zip(CODES, ("ein Drittel", "a third", "un tercio", "au tiers", "un terzo", "harmad", "三分之一"), strict=True)
)
PAGE = Setup()
#: Levison and others 2011, section 3: Iapetus from 16 hours with their nominal Q/|k₂| of about 10⁵, years.
PAPERS_IAPETUS_A, PAPERS_NOMINAL = 36e9, 1e5
#: Wikipedia, "Moon", the caption of the picture of the Archean sky: "around 4 billion years ago … At that time the Moon orbited the
#: Earth at a third of its current distance". Years, and the share of today's distance.
EARLY_A, EARLY_DISTANCE = 4e9, 1 / 3


def test_the_page_starts_with_a_moon_that_turns_55_times_a_round_and_locks_after_20_8_million_years() -> None:
    shown = figures(PAGE)
    assert (shown.state, shown.turn_h, shown.time_a, shown.lift_km) == ("fast", 12, 0, 0)
    assert f"{shown.ratio:.1f} {shown.round_d:.1f} {shown.lock_a / 1e6:.1f}" == "54.6 27.3 20.8"
    assert shown.again_h == pytest.approx(1 / (1 / 12 - 1 / (24 * shown.round_d)))


def test_locked_the_moon_turns_once_a_round_and_shows_one_side() -> None:
    shown = figures(replace(PAGE, gone=1))
    assert (shown.state, shown.ratio, shown.again_h) == ("locked", 1, None)
    assert shown.turn_h == pytest.approx(24 * shown.round_d)
    # Not even a thousandth of the path.
    assert f"{shown.lift_km:.0f}" == "341"
    assert shown.lift_km / shown.distance_km < 0.001


def test_the_spin_runs_down_evenly() -> None:
    ratios = [figures(replace(PAGE, gone=k / 10)).ratio for k in range(11)]
    steps = [a - b for a, b in pairwise(ratios)]
    assert steps == pytest.approx([steps[0]] * 10)


def test_the_time_grows_with_the_sixth_power_of_the_distance() -> None:
    third = figures(replace(PAGE, distance=EARLY_DISTANCE)).lock_a
    assert f"{third:.0f}" == "26336"
    assert round(third, -2) == 26_300
    assert figures(PAGE).lock_a / third == pytest.approx(790, rel=0.002)
    assert figures(replace(PAGE, distance=2)).lock_a / figures(PAGE).lock_a == pytest.approx(64, rel=0.02)


def test_the_brake_is_the_papers_equation_worked_out_by_the_torque() -> None:
    # The torque on the bulge, (3/2)·(k₂/Q)·G·M²·R⁵/a⁶, over the moment of inertia, 0.4·m·R².
    for name, b in BODIES.items():
        shown = figures(Setup(name))
        torque = 1.5 * shown.give * engine.G * b.planet_kg**2 * b.radius_m**5 / b.distance_m**6
        slower = 2 * math.pi / 43200 - 2 * math.pi / (86400 * shown.round_d)
        assert shown.lock_a == pytest.approx(slower / (torque / (0.4 * b.mass_kg * b.radius_m**2)) / engine.YEAR_S)


def test_the_other_moons_give_way_by_the_rule_for_a_ball_of_ice_or_rock() -> None:
    assert figures(PAGE).give == 0.0011
    for name in ("titan", "iapetus", "himalia"):
        b = BODIES[name]
        density = b.mass_kg / (4 / 3 * math.pi * b.radius_m**3)
        gravity = engine.G * b.mass_kg / b.radius_m**2
        k2 = 1.5 / (1 + 19 * b.rigidity / (2 * density * gravity * b.radius_m))
        assert figures(Setup(name)).give == pytest.approx(k2 / 100)
    # The bodies' own figures: Iapetus 1.09 g/cm³, Himalia about 140 km across.
    iapetus = BODIES["iapetus"]
    assert f"{iapetus.mass_kg / (4 / 3 * math.pi * iapetus.radius_m**3):.0f}" == "1089"
    assert BODIES["himalia"].radius_m == 70_000
    # Saturn is almost a hundred times as heavy as the earth.
    assert 95 < BODIES["titan"].planet_kg / BODIES["moon"].planet_kg < 96


def test_titan_locks_iapetus_does_not_quite_and_himalia_by_far_not() -> None:
    titan, iapetus, himalia = (figures(Setup(name)) for name in ("titan", "iapetus", "himalia"))
    assert f"{titan.lock_a:.0f} {iapetus.lock_a / 1e9:.1f} {himalia.lock_a / 1e12:.0f}" == "655821 7.5 221"
    assert f"{himalia.round_d:.0f}" == "248"
    end = figures(Setup("iapetus", gone=1))
    assert (end.state, end.time_a) == ("unlocked", AGE_A)
    # The estimate may be out by a factor of ten: Iapetus lies well within that.
    assert AGE_A < iapetus.lock_a < 10 * AGE_A
    assert himalia.lock_a > 10 * AGE_A
    assert figures(Setup("himalia", gone=1)).turn_h == pytest.approx(12, rel=1e-4)


def test_the_paper_has_iapetus_locked_later_still_as_it_assumes_a_weaker_brake() -> None:
    here = figures(Setup("iapetus", turn_h=16))
    assert f"{here.lock_a / 1e9:.1f}" == "5.6"
    assert 3.6e5 * PAPERS_NOMINAL == PAPERS_IAPETUS_A
    assert here.give > 1 / PAPERS_NOMINAL
    # The page's own strength of the brake with the paper's k₂/Q comes near the paper's time.
    assert here.lock_a * here.give * PAPERS_NOMINAL == pytest.approx(PAPERS_IAPETUS_A, rel=0.12)


def test_a_moon_that_starts_too_slowly_is_driven_and_its_path_narrows() -> None:
    slow = Setup(distance=0.1, turn_h=48)
    assert figures(slow).state == "slow"
    assert figures(slow).ratio < figures(replace(slow, gone=0.5)).ratio < 1
    assert figures(replace(slow, gone=0.5)).lift_km < 0
    assert figures(replace(slow, gone=1)).state == "locked"


def test_every_status_the_page_words_has_a_setting() -> None:
    # Too slow only where the moon locks in time, so the line about the solar system's age may say "too fast".
    grid = [
        Setup(moon, d, h, g)
        for moon in BODIES
        for d in (0.1, 0.2, 0.5, 1.0, 2.0, 3.0)
        for h in (4.0, 12.0, 48.0)
        for g in (0.0, 0.5, 1.0)
    ]
    assert {figures(s).state for s in grid} == {"fast", "slow", "locked", "unlocked"}
    assert all(figures(s).lock_a < AGE_A for s in grid if figures(s).state == "slow")
    assert all(figures(s).ratio > 1 for s in grid if figures(s).state == "unlocked")


def test_wikipedias_two_formulas_do_not_agree_and_the_page_uses_neither_as_it_stands() -> None:
    # 6·a⁶Rμ/(m·M²)·10¹⁰ years, against the long formula with k₂ ≪ 1, Q = 100 and 12 h: some 37 in place of 6.
    spin = 2 * math.pi / 43200
    factor = spin * 0.4 * 100 * 76 * math.pi / (3 * 9 * engine.G**2) / engine.YEAR_S / 1e10
    assert factor == pytest.approx(36.6, abs=0.1)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"moon": "phobos"}, "no such moon"),
        ({"distance": 0.09}, "0.1 to 3 times"),
        ({"distance": math.nan}, "0.1 to 3 times"),
        ({"turn_h": 3.9}, "4 to 48 hours"),
        ({"turn_h": 48.1}, "4 to 48 hours"),
        ({"gone": -0.1}, "0 to 1"),
        ({"gone": 1.1}, "0 to 1"),
    ],
)
def test_it_refuses_what_lies_beyond_the_page(change: dict[str, object], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_the_checks_hold_and_have_the_values_the_page_states() -> None:
    held = {r.key: r for r in results("moonface")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert [r.key for r in held.values() if r.derived] == ["time"]
    said = {
        "month": "27.28",
        "titan": "15.95",
        "iapetus": "394758.10",
        "sixth": "64.08",
        "himalia": "7.78",
        "time": "20.83",
    }
    assert {key: f"{r.measured:.2f}" for key, r in held.items()} == said


def test_the_sources_have_the_numbers_the_page_tells() -> None:
    quotes = " ".join(source.quote for case in checks.CASES for source in case.sources)
    for told in (
        "27.321661 d",
        "15.945448 days",
        "from 16 h",
        "79.3 days",
        "3.6 × 10⁵",
        "nominally 36 Gyr",
        "nominal Q/|k₂| (∼ 10⁵)",
        "1 g cm⁻³",
        "7 h 46 m 55",
        "0.0011",
    ):
        assert told in quotes, told
    assert f"{7 + 46 / 60 + 55 / 3600:.4f}" == "7.7819"


def test_the_words_have_the_figures_in_every_language() -> None:
    for code in CODES:
        own = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]
        words, reads = own["moonface"], own["checks"]["cases"]["moonface"]["iapetus"]["reads"]
        point = "." if code in ("de-CH", "en", "zh") else ","
        model = " ".join(words["model"].values()).replace("\u00a0", " ")
        for told in (f"27{point}3", f"7{point}8", "790", "64", "200"):
            assert told in model, (code, told)
        assert ("2080" if code == "zh" else f"20{point}8") in model, code
        assert ("26,300" if code in ("en", "zh") else "26 300") in model, code
        assert ("75 亿" if code == "zh" else f"7{point}5") in model, code
        assert ("360 亿" if code == "zh" else f"{PAPERS_IAPETUS_A / 1e9:.0f}") in words["model"]["sure"], code
        assert ("360 亿" if code == "zh" else f"{PAPERS_IAPETUS_A / 1e9:.0f}") in reads, code
        assert ("56 亿" if code == "zh" else f"5{point}6") in reads, code
        hint = words["play"]["distance_hint"]
        assert ("40 亿" if code == "zh" else f"{EARLY_A / 1e9:.0f}") in hint and THIRD[code] in hint, code
        assert "340" in words["computed"]["lift"], code
