"""The Moon brakes the day: the engine against the physics its page states.

Every figure in the page's sentences is asserted here: today's turn, distance
and rates; one store of angular momentum, 17 % of it the earth's; the two
meetings at 4.9 hours and 47.2 days; the close approach 1.54 billion years ago
at today's friction; the rocks' 21.9 hours and 400 days; the friction that lets
the Moon be as old as it is; the heat and the tidal lengthening; the refusals
and the checks' words. The sources' own figures stand beside them.
"""

from __future__ import annotations

import json
import math
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import moonbrake, results
from staunlabor.domain.experiments import lunar_recession as e
from staunlabor.domain.experiments import moonbrake_figures as figures

pytestmark = pytest.mark.unit

NOW = figures(e.Setup())
ROCKS = figures(e.Setup(-e.ROCKS_GA, e.ROCKS_FRICTION))
NEAR, FAR = e.meetings()

#: Other models' time until turn and month are equal, billions of years (Wikipedia, "Lunar distance":
#: "models predict that 50 billion years would be required").
OTHERS_LOCK_GA = 50
#: When the oceans will likely vaporize, billions of years (Wikipedia, "Tidal acceleration").
OCEANS_GA = (1, 1.5)
#: The eclipses of Stephenson, Morrison and Hohenkerk 2016: from 720 BC (the year -719) to AD 2015.
ECLIPSES = (-719, 2015)


def _words() -> dict:
    path = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/en.json"
    return json.loads(path.read_text(encoding="utf-8"))["experiments"]["moonbrake"]["model"]


def test_today():
    assert NOW.state == "today"
    assert NOW.distance_km == pytest.approx(384_399)
    assert round(NOW.gap_km) == 376_291
    # 23 h 56 min against the stars; from noon to noon a year has 365.26 days of 24 hours.
    assert divmod(round(NOW.turn_h * 60), 60) == (23, 56)
    assert round(NOW.turn_h, 2) == 23.93
    assert round(NOW.days_a_year, 2) == 365.26
    assert round(NOW.month_d, 1) == 27.3
    assert NOW.recession_cm_a == pytest.approx(3.83)
    assert round(NOW.longer_ms_cy, 1) == 2.1
    assert round(NOW.heat_tw, 1) == 3.2
    assert round(NOW.to_moon_tw, 2) == 0.12
    # Of what the turning loses, 1/27 goes to the Moon: as one turn to one round.
    assert (NOW.heat_tw + NOW.to_moon_tw) / NOW.to_moon_tw == pytest.approx(NOW.month_d * 24 / NOW.turn_h)
    # Of 100 parts of the angular momentum 17 are the earth's.
    assert round(100 * NOW.earth_share) == 17


def test_the_published_figures_beside_todays():
    # Stephenson et al. 2016: 2.3 ± 0.1 ms a century by the tides with the sun's, 1.78 ± 0.03 measured.
    assert NOW.longer_ms_cy < 2.3 - 0.1
    assert NOW.longer_ms_cy > 1.78 + 0.03
    assert f"eclipses of the past {round(ECLIPSES[1] - ECLIPSES[0], -2)} years" in _words()["torque_numbers"]
    # Wikipedia: 3.64 TW of heat with the sun's tides and the others; the page's is the Moon's alone.
    assert 3.0 < NOW.heat_tw < 3.64


def test_what_the_earth_loses_the_moon_gains():
    total = e.total_l()
    for at, friction in ((-4.42, 0.2), (-1.5, 1.0), (-0.62, 0.515), (0.0, 1.5), (4.5, 1.0), (16.0, 1.0)):
        a = e.distance_m(e.Setup(at, friction))
        assert e.inertia() * e.earth_rate(a) + e.orbit_l(a) == pytest.approx(total, rel=1e-12)
    # The rates agree with it: the turn's lengthening worked out from a step of the distance.
    later = figures(e.Setup(1e-4))
    grown_ms = (later.turn_h - NOW.turn_h) * 3600 * 1000 / 1e3
    assert grown_ms == pytest.approx(NOW.longer_ms_cy, rel=1e-3)
    grown_cm = (later.distance_km - NOW.distance_km) * 1e5 / 1e5
    assert grown_cm == pytest.approx(NOW.recession_cm_a, rel=1e-3)


def test_the_two_meetings():
    assert round(NEAR / 1e5) == 146
    assert round(FAR / 1e6) == 554
    for a in (NEAR, FAR):
        assert e.earth_rate(a) == pytest.approx(e.moon_rate(a), rel=1e-9)
    assert round(2 * math.pi / e.earth_rate(NEAR) / 3600, 1) == 4.9
    assert round(2 * math.pi / e.earth_rate(FAR) / 86400, 1) == 47.2
    # Between them the earth turns faster than the Moon goes round, outside them more slowly.
    for a in (0.9 * NEAR, 1.001 * FAR):
        assert e.earth_rate(a) < e.moon_rate(a)
    for share in (0.05, 0.3, 1.0, 1.4):
        assert e.earth_rate(share * e.DISTANCE_M) > e.moon_rate(share * e.DISTANCE_M)
    assert round(FAR / e.DISTANCE_M, 2) == 1.44


def test_the_turn_as_long_as_the_month_comes_after_the_sun():
    locked = figures(e.Setup(16.0))
    assert locked.state == "locked"
    assert round(locked.lock_ga, 1) == 15.1
    assert round(locked.turn_h / 24, 1) == round(locked.month_d, 1) == 47.2
    assert round(100 * locked.earth_share, 1) == 0.4
    assert (locked.recession_cm_a, locked.longer_ms_cy, locked.heat_tw, locked.to_moon_tw) == (0, 0, 0, 0)
    # The page's button and check case stand just past it; at any friction set it comes after the sun.
    assert figures(e.Setup(15.1)).state == "locked"
    assert figures(e.Setup(15.0)).state == "future"
    assert figures(e.Setup(0.0, e.FRICTION[1])).lock_ga > 2 * e.SUN_GA
    # Others' models take longer still; the oceans go long before either.
    assert OCEANS_GA[1] < e.SUN_GA < NOW.lock_ga < OTHERS_LOCK_GA
    end = _words()["end"]
    assert f"in {NOW.lock_ga:.1f} billion years; other models arrive at {OTHERS_LOCK_GA}." in end
    assert "in {} to {} billion years the stronger sun".format(*OCEANS_GA) in end
    # When the sun is likely a red giant a turn takes a good two days.
    assert round(figures(e.Setup(e.SUN_GA)).turn_h) == 52


def test_todays_friction_cannot_always_have_been():
    assert round(e.span_ga(), 2) == 1.54
    before = figures(e.Setup(-1.55))
    assert before.state == "contact"
    assert round(-before.contact_ga, 2) == 1.54
    assert (before.recession_cm_a, before.longer_ms_cy, before.heat_tw, before.to_moon_tw) == (None,) * 4
    assert round(before.turn_h, 1) == 4.9
    # As old as the Moon is: at most 35 % of today's friction on average.
    assert round(100 * e.span_ga() / e.MOON_AGE_GA) == 35
    just = figures(e.Setup(-4.42, 0.35))
    assert just.state == "contact" and round(-just.contact_ga, 2) == 4.41
    assert round(-just.contact_ga, 1) == round(e.MOON_AGE_GA, 1) == 4.4
    # At weak friction the reckoning starts at the Moon's birth, far out.
    assert round(100 * figures(e.Setup(e.FIRST_GA, 0.3)).share) == 74
    assert figures(e.Setup(-4.42, 0.345)).state == "past"
    assert figures(e.Setup(-4.42, 0.355)).state == "contact"


def test_the_rocks_of_620_million_years_ago():
    assert ROCKS.state == "past"
    assert round(ROCKS.share, 3) == e.ROCKS_SHARE
    # 400 ± 7 days a year, 21.9 ± 0.4 hours from noon to noon (G. E. Williams 2000).
    assert round(ROCKS.days_a_year) == 397
    noon_h = e.YEAR_D * 24 / ROCKS.days_a_year
    assert abs(noon_h - 21.9) < 0.4
    assert round(noon_h, 1) == 22.1
    assert round(ROCKS.turn_h, 1) == 22.0
    # On average 2.17 cm a year since then, little more than half of today's.
    assert round((1 - ROCKS.share) * e.DISTANCE_M * 100 / (e.ROCKS_GA * 1e9), 2) == 2.17
    assert 0.5 < 2.17 / 3.83 < 0.6
    # At today's friction the same time ago a turn would have taken 20.1 hours.
    assert round(figures(e.Setup(-e.ROCKS_GA)).turn_h, 1) == 20.1


def test_the_moon_goes_out_and_the_turn_grows_all_the_way():
    for friction in (0.2, 0.515, 1.0, 1.5):
        run = [figures(e.Setup(at / 10, friction)) for at in range(-44, 161)]
        for a, b in pairwise(run):
            assert b.distance_km >= a.distance_km
            assert b.turn_h >= a.turn_h
    # The formula against the rate it was integrated from.
    s, step = e.Setup(-1.0), 1e-6
    a = e.distance_m(s)
    slope = (e.distance_m(e.Setup(-1.0 + step)) - a) / (step * 1e9)
    assert slope == pytest.approx(e.RATE_M_A * (e.DISTANCE_M / a) ** 5.5, rel=1e-4)
    assert e.when_ga(a, 1.0) == pytest.approx(-1.0)


@pytest.mark.parametrize("bad", [(-4.5, 1.0), (16.1, 1.0), (math.nan, 1.0), (0.0, 0.1), (0.0, 1.6), (0.0, math.inf)])
def test_refuses_what_it_cannot_reckon(bad):
    with pytest.raises(ValueError, match=r"the time runs|the friction is"):
        e.Setup(*bad)


def test_the_checks_hold_and_their_words_figures():
    found = {r.key: r for r in results("moonbrake")}
    assert list(found) == [c.key for c in moonbrake.CASES]
    assert list(found) == ["meeting", "rocks", "close", "to_moon", "longer", "month"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert round(found["meeting"].measured, 1) == 47.2
    assert round(found["rocks"].measured) == 397
    assert round(found["close"].measured, 2) == 1.54
    assert round(found["to_moon"].measured, 3) == 0.120
    assert round(found["longer"].measured, 2) == 2.09
    assert round(found["month"].measured, 2) == 27.28
