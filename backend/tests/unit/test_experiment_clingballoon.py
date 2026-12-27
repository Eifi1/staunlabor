"""The balloon on the wall: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.clingballoon import CASES
from staunlabor.domain.experiments import clingballoon_figures
from staunlabor.domain.experiments import static_cling as engine

PAGE = engine.Balloon()
#: Wikipedia, "Friction", table of approximate coefficients: dry rubber on concrete, static.
RUBBER_ON_CONCRETE = 1.0
#: Méndez Harper and others 2022: the half-life of the charge on floating grains, days, below 30 % humidity and near 100 %.
DRY_DAYS, DAMP_DAYS = (2, 8), 1


def at(**change: float | str) -> engine.ClingFigures:
    return clingballoon_figures(replace(PAGE, **change))  # type: ignore[arg-type]


def turning(balloon: engine.Balloon, angle: float) -> float:
    """``F·θ`` on the fresh balloon, N."""
    spot = balloon.spot_cm / 100
    pull = engine.pull_n(balloon.density_uc * 1e-6, spot, engine.gap_m(spot, angle), engine.image_share(balloon.wall))
    return pull * angle


def test_the_page_starts_with_a_balloon_that_hangs_on_concrete_for_twelve_minutes():
    f = clingballoon_figures(PAGE)
    assert f.holds and not f.slides
    assert (
        f"{f.pull_mn:.0f} {f.weight_mn:.1f} {f.angle_deg:.1f} {f.last_deg:.0f} {f.lasts_min:.1f}"
        == "124 19.6 9.1 26 12.2"
    )
    # "A good six times its weight."
    assert 6.2 < f.pull_mn / f.weight_mn < 6.5
    assert f"{f.gap_share:.2f}" == "0.56"
    assert PAGE.half_life_min == 30 and engine.RADIUS_M == 0.14


def test_it_falls_with_three_quarters_of_its_charge_and_needs_more_than_twice_its_weight():
    f = clingballoon_figures(PAGE)
    assert f"{100 * 0.5 ** (f.lasts_min / PAGE.half_life_min):.0f}" == "75"
    assert f"{f.least_mn / f.weight_mn:.1f}" == "2.2"


def test_the_share_of_the_image_in_each_wall_and_how_long_each_holds():
    shares = [f"{100 * at(wall=wall).image_share:.0f}" for wall in engine.WALLS]
    assert shares == ["100", "64", "44", "17"]
    assert [f"{at(wall=wall).lasts_min:.1f}" for wall in engine.WALLS] == ["22.0", "12.2", "4.0", "0.0"]
    assert not at(wall="paper").holds


def test_the_wall_pulls_only_from_close_by():
    share = engine.image_share("concrete")
    pulls = [1000 * engine.pull_n(20e-6, 0.07, cm / 100, share) for cm in (1, 5, 10)]
    assert [f"{pull:.0f}" for pull in pulls] == ["127", "33", "12"]
    assert pulls[2] < clingballoon_figures(PAGE).weight_mn < pulls[1]


def test_the_spot_stands_off_the_wall_by_9_mm_and_by_23_when_the_balloon_rolls_off():
    last = math.radians(clingballoon_figures(PAGE).last_deg)
    assert f"{1000 * engine.gap_m(0.07, 0):.0f} {1000 * engine.gap_m(0.07, last):.0f}" == "9 23"


def test_the_mean_gap_is_the_mean_over_a_disc_beside_the_place_of_contact():
    spot, angle = 0.07, 0.3
    points = [
        (r * math.cos(turn), r * math.sin(turn) + engine.RADIUS_M * angle)
        for r in (spot * math.sqrt((k + 0.5) / 200) for k in range(200))
        for turn in (2 * math.pi * k / 60 for k in range(60))
    ]
    mean = sum((x * x + y * y) / (2 * engine.RADIUS_M) for x, y in points) / len(points)
    assert engine.gap_m(spot, angle) == pytest.approx(mean, rel=1e-9)


def test_on_a_slippery_wall_it_slides_at_the_angle_of_friction():
    f = at(friction=0.2)
    assert f.slides and f"{f.lasts_min:.1f} {f.last_deg:.0f}" == "4.1 11"
    assert math.radians(f.last_deg) == pytest.approx(0.2)
    assert f"{100 * 0.5 ** (f.lasts_min / 30):.0f}" == "91"
    assert engine.FRICTION[1] == RUBBER_ON_CONCRETE


def test_as_long_as_it_hangs_the_angle_is_the_weight_over_the_pull_and_grows_ever_faster():
    angles = []
    for minute in range(13):
        f = at(time_min=float(minute))
        assert f.holds and math.radians(f.angle_deg) == pytest.approx(f.weight_mn / f.pull_mn, rel=1e-9)
        angles.append(f.angle_deg)
    steps = [b - a for a, b in itertools.pairwise(angles)]
    assert min(steps) > 0 and steps == sorted(steps)
    assert not at(time_min=12.2).holds


@pytest.mark.parametrize("spot", [3.0, 4.5, 6.0, 7.0, 8.0])
def test_the_tipping_angle_is_the_one_a_search_finds(spot: float):
    balloon = replace(PAGE, spot_cm=spot)
    best = max((k / 1000 for k in range(1, 1001)), key=lambda angle: turning(balloon, angle))
    tip = engine.tipping_angle(spot / 100)
    assert tip == pytest.approx(best, abs=1e-3)
    # The page's chart of the angle ends at 30 degrees.
    assert math.degrees(tip) < 30
    rising = [turning(balloon, tip * k / 50) for k in range(1, 51)]
    assert rising == sorted(rising)


def test_the_sum_over_the_discs_meets_the_wide_sheets_and_the_point_charges():
    # Close by the lost share is the edge's: it vanishes with the distance.
    assert engine.disc_share(0.1) > engine.disc_share(0.2) > engine.disc_share(0.5)
    assert engine.disc_share(0.05) > 0.87
    # From afar pi·a² of sheet pulls like a point: S -> 1/(2h²).
    assert engine.disc_share(60.0) == pytest.approx(1 / (2 * 60.0**2), rel=1e-3)


def test_the_page_looks_far_enough_ahead_for_every_fall():
    longest = clingballoon_figures(
        engine.Balloon(density_uc=25, spot_cm=8, mass_g=1.5, friction=1, half_life_min=120, wall="metal")
    )
    assert longest.lasts_min < engine.AHEAD * 120


def test_the_sliders_stay_below_the_charge_that_sparks():
    sparks = [at(wall=wall).spark_uc for wall in engine.WALLS]
    assert [f"{spark:.0f}" for spark in sparks[:2]] == ["27", "32"]
    assert engine.DENSITY_UC[1] < min(sparks) and engine.SPARK_V_M == 3e6


def test_what_the_page_says_of_the_floating_grains_is_what_their_source_says():
    said = " ".join(source.quote for case in CASES for source in case.sources)
    assert (
        f"For RH < 30%, all particles experienced charge decay over a characteristic half-life, t1/2, of {DRY_DAYS[0]}-{DRY_DAYS[1]} days"
        in said
    )
    assert "seconds to hours reported in several previous works" in said
    # The same abstract page: "This timescale decreased to 1 day or less for RH approaching 100%."
    assert min(DRY_DAYS) > DAMP_DAYS


def test_the_checks_hold():
    found = {result.key: result for result in results("clingballoon")}
    assert list(found) == ["image", "pressure", "far", "spark", "slide", "lasts"]
    assert all(result.deviation <= result.tolerance for result in found.values())
    assert (
        f"{found['image'].measured:.3f} {found['pressure'].measured:.1f} {found['spark'].measured:.1f}"
        == "0.636 22.6 26.6"
    )
    assert (
        f"{1e6 * found['far'].measured:.1f} {found['slide'].measured:.0f} {found['lasts'].measured:.1f}"
        == "7.2 98 12.2"
    )
    assert f"{at(spot_cm=3.0).charge_nc:.1f}" == "56.5"


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"density_uc": 0.9}, "1 to 25 microcoulombs"),
        ({"density_uc": math.nan}, "1 to 25 microcoulombs"),
        ({"spot_cm": 8.1}, "3 to 8 cm"),
        ({"mass_g": 1.4}, "1.5 to 8 g"),
        ({"friction": 1.1}, "0.1 to 1"),
        ({"half_life_min": 1.0}, "2 to 120 minutes"),
        ({"time_min": 60.1}, "two half-lives ahead"),
        ({"time_min": -1.0}, "two half-lives ahead"),
        ({"wall": "velvet"}, "metal, concrete, plastic or paper"),
    ],
)
def test_what_the_engine_refuses(change: dict[str, float | str], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)  # type: ignore[arg-type]
