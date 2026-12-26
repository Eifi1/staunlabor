"""The engine of the Sun that has already set, against the physics its page states.

Every figure in the page's sentences is asserted here: the lift of 34.5′ at the horizon against the Sun's 32′; the Sun flattened to
26.8′; 3 min 22 s at 47° and 2.3 minutes at the equator, 7.9 and 20.1 minutes at 60° and 65° in midsummer; the days at 66° and 67°;
the latitudes from which the Sun is seen all night, 64 km apart; the eight minutes the light travels; Bennett's formula against
Wikipedia's list and against rays followed through the standard atmosphere.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import green_flash, sunsetlate_figures
from staunlabor.domain.experiments import horizon_refraction as engine
from staunlabor.domain.experiments.sextant_sight import HALF_SUN_MIN, MILE_KM

pytestmark = pytest.mark.unit

PAGE = engine.Setup()


def _at(latitude: float, season: str = "equinox", air: float = 10.0) -> engine.SunsetFigures:
    return sunsetlate_figures(engine.Setup(latitude_deg=latitude, season=season, air_c=air))


def test_the_air_lifts_the_sun_by_more_than_its_own_width():
    f = sunsetlate_figures(PAGE)
    assert f"{f.lift_arcmin:.1f}" == "34.5" and 2 * HALF_SUN_MIN == 32
    # As the image touches the sea, the Sun's upper edge is truly 2.5′ below the horizon.
    assert f"{f.touch_arcmin:.1f}" == "-18.5" and f"{f.touch_arcmin + HALF_SUN_MIN:.1f}" == "-2.5"
    assert f"{f.gone_arcmin:.1f}" == "-50.5"
    # So it is at every temperature the page offers, and would no longer be at 33 °C.
    assert all(_at(47, air=air).touch_arcmin < -HALF_SUN_MIN for air in range(-40, 31))
    assert engine.lift_arcmin(0.0, 33.0) < 32


def test_the_lower_edge_is_lifted_more_so_the_sun_is_flat():
    f = sunsetlate_figures(PAGE)
    assert f"{f.tall_arcmin:.1f}" == "26.8"
    assert f"{engine.lift_arcmin(f.tall_arcmin, 10.0):.1f}" == "29.3"
    # A sixth of its width, and what is seen there truly stands where the upper edge does.
    assert 5 < 32 / (32 - f.tall_arcmin) < 6.5
    assert f.tall_arcmin - engine.lift_arcmin(f.tall_arcmin, 10.0) == pytest.approx(f.touch_arcmin + 16, abs=1e-9)
    for true in (-60.0, -20.0, 0.0, 40.0):
        seen = engine.seen_arcmin(true, -40.0)
        assert seen - engine.lift_arcmin(seen, -40.0) == pytest.approx(true, abs=1e-9)


def test_bennett_s_formula_is_wikipedia_s_list_but_for_the_horizon():
    for degrees, listed in ((10, 5.3), (5, 9.9), (2, 18.4)):
        assert engine.lift_arcmin(60.0 * degrees, 10.0) == pytest.approx(listed, abs=0.2)
    assert 35.4 - engine.lift_arcmin(0.0, 10.0) < 1


def test_rays_through_the_standard_atmosphere_are_lifted_as_much():
    """The page ``greenflash`` follows light through air of 15 °C at the sea: 33.0′ and 27.7′ against Bennett's 33.9′ and 28.3′."""
    n = green_flash.refractivity(550.0)
    for seen in (0.0, 30.0):
        ray = green_flash.ray(seen, 0.0, 0.05, n)
        assert ray is not None
        assert ray.refraction_arcmin == pytest.approx(engine.lift_arcmin(seen, 15.0), rel=0.03)


def test_the_image_goes_later_the_more_aslant_the_sun_sinks():
    f = sunsetlate_figures(PAGE)
    assert f.late_min is not None and f.sinking_min is not None
    assert round(60 * f.late_min) == 3 * 60 + 22
    assert f"{f.late_min:.1f}" == "3.4" and f"{f.longer_min:.1f}" == "6.7" and f"{f.sinking_min:.1f}" == "3.1"
    # As it touches the sea the Sun has truly been gone for 15 seconds.
    since = engine.since_min(PAGE, f.touch_arcmin)
    assert since is not None and round(60 * since) == 15
    late = [_at(latitude, season).late_min for latitude, season in ((0, "equinox"), (60, "summer"), (65, "summer"))]
    assert [f"{v:.1f}" for v in late if v is not None] == ["2.3", "7.9", "20.1"]
    # The morning gains as much.
    assert f.longer_min == pytest.approx(2 * f.late_min, rel=1e-12)
    # Each degree colder lifts it more: 41.9′ at −40 °C, 32.2′ at 30 °C.
    assert f"{_at(47, air=-40).lift_arcmin:.1f}" == "41.9" and f"{_at(47, air=30).lift_arcmin:.1f}" == "32.2"


def test_near_the_polar_circle_one_sunset_or_the_other_does_not_come():
    summer, winter = _at(66, "summer"), _at(67, "winter")
    # At 66° in midsummer the Sun truly goes below the horizon at midnight, but is seen all night.
    assert summer.gone_arcmin < summer.midnight_arcmin < -HALF_SUN_MIN and summer.late_min is None
    # At 67° in midwinter it does not truly rise at noon, and is seen.
    assert winter.gone_arcmin < winter.noon_arcmin < -HALF_SUN_MIN and winter.late_min is None
    assert winter.longer_min > 60 and summer.longer_min > 60
    assert f"{summer.midnight_arcmin / 60:.1f}" == "-0.6" and f"{winter.noon_arcmin / 60:.1f}" == "-0.4"
    # One degree on, both agree again: up all night at 67°, down all day at 68°.
    assert _at(67, "summer").midnight_arcmin > -HALF_SUN_MIN and _at(68, "winter").noon_arcmin < winter.gone_arcmin
    assert _at(68, "winter").longer_min == 0 and _at(67, "summer").longer_min == 0
    assert engine.since_min(engine.Setup(latitude_deg=67.0, season="winter"), -30.0) is None


def test_the_midnight_sun_is_seen_64_km_further_south():
    f = sunsetlate_figures(PAGE)
    assert f"{f.all_night_deg:.1f}" == "65.7" and f"{f.all_night_airless_deg:.1f}" == "66.3"
    # A minute of latitude is a nautical mile.
    assert f"{60 * (f.all_night_airless_deg - f.all_night_deg) * MILE_KM:.0f}" == "64"


def test_the_light_s_eight_minutes_move_the_sun_by_a_ninetieth_of_its_width():
    """8 min 19 s for the mean distance; the Sun moves 360° among the stars in a year of 365.25 days."""
    travel_s = 149_597_870.7 / 299_792.458
    assert 8 * 60 < travel_s < 9 * 60
    arcsec = 360 * 3600 * travel_s / (365.25 * 86_400)
    assert f"{arcsec:.0f}" == "20" and 90 < 32 * 60 / arcsec < 96


def test_shackleton_s_sun_was_lifted_over_four_times_as_much():
    """2° 37′ on the Endurance expedition, as Wikipedia quotes him; the page names it as what the formula does not know."""
    assert 4 < (2 * 60 + 37) / sunsetlate_figures(PAGE).lift_arcmin < 5


def test_the_engine_refuses_what_the_page_cannot_set():
    for latitude in (-1.0, 71.0, math.nan):
        with pytest.raises(ValueError, match="0 to 70 degrees"):
            engine.Setup(latitude_deg=latitude)
    for air in (-41.0, 31.0, math.nan):
        with pytest.raises(ValueError, match="-40 to 30 degrees"):
            engine.Setup(air_c=air)
    with pytest.raises(ValueError, match="equinox, summer or winter"):
        engine.Setup(season="spring")


def test_the_six_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("sunsetlate")}
    assert list(found) == ["depth", "flat", "cold", "all_night", "equator", "sixty"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.key for r in found.values() if r.derived] == ["equator", "sixty"]
    assert f"{found['depth'].measured:.1f}" == "50.5" and f"{found['flat'].measured:.1f}" == "5.2"
    assert f"{found['cold'].expected:.2f}" == "38.57"
    whole = math.floor(found["all_night"].measured)
    assert whole == 65 and f"{60 * (found['all_night'].measured - whole):.0f}" == "43"
    assert f"{found['equator'].expected:.2f}" == "2.30" and f"{found['sixty'].expected:.2f}" == "7.89"
