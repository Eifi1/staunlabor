"""The engine of Mercury's turning orbit against the physics its page states.

Every figure in the page's sentences is asserted here: the planets' shares, 277, 154, 91 and 10, together 532 arcseconds a century
against the measured 575.3; the 43.1 left over and Einstein's 43.0; 0.104 arcseconds a lap and 415 laps; Vulcan's 3.3 Mercuries;
the 1.1 the sum lies above the older observed value; the pulls in billionths of the sun's; 2.8 and 0.2 mm on a circle of one metre. One planet's share is stepped through a lap by
Newton's law, the refusals follow, and the checks with what their sources say.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import perihelion as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import mercury_perihelion as engine
from staunlabor.domain.experiments import perihelion_figures, perihelion_place, perihelion_pulls

pytestmark = pytest.mark.unit

PAGE = engine.Causes()
NONE = engine.Causes(venus=False, jupiter=False, earth=False, others=False)
EINSTEIN = replace(PAGE, einstein=True)


def test_the_planets_leave_43_arcseconds_a_century():
    f = perihelion_figures(PAGE)
    assert [f"{share:.0f}" for share in (f.venus, f.jupiter, f.earth, f.others, f.total)] == [
        "277",
        "154",
        "91",
        "10",
        "532",
    ]
    assert (f"{f.left:.1f}", f.outcome) == ("43.1", "short")
    assert f"{engine.MEASURED:.1f}" == "575.3"


def test_einstein_s_share_fills_the_gap_to_a_seventh_of_an_arcsecond():
    f = perihelion_figures(EINSTEIN)
    assert (f"{f.einstein:.1f}", f"{f.total:.1f}", f"{f.left:.1f}", f.outcome) == ("43.0", "575.2", "0.1", "einstein")
    alone = perihelion_figures(replace(NONE, einstein=True))
    assert f"{alone.lap_arcsec:.3f}" == "0.104"
    # 415 laps a century, of 88 days each.
    assert (
        f"{alone.total / alone.lap_arcsec:.0f}" == "415" and f"{36525 / (alone.total / alone.lap_arcsec):.0f}" == "88"
    )


def test_the_sum_lies_above_the_older_observed_value_and_the_gap_is_there_all_the_same():
    observed, error = 574.10, 0.65
    above = perihelion_figures(EINSTEIN).total - observed
    assert f"{above:.1f}" == "1.1" and error < above < 2 * error
    assert f"{observed - perihelion_figures(PAGE).total:.0f}" == "42"


def test_vulcan_would_have_to_weigh_3_3_mercuries_21_million_kilometres_out():
    assert engine.VULCAN_M == 21e9
    per_mercury = perihelion_figures(replace(NONE, vulcan=1.0)).total
    assert f"{perihelion_figures(PAGE).left / per_mercury:.1f}" == "3.3"
    outcomes = {k: perihelion_figures(replace(PAGE, vulcan=k / 10)).outcome for k in range(61)}
    assert [k for k, outcome in outcomes.items() if outcome == "vulcan"] == [33]
    assert outcomes[32] == "short" and outcomes[34] == outcomes[60] == "over"


def test_with_nothing_but_the_sun_the_ellipse_stays():
    f = perihelion_figures(NONE)
    assert (f.total, f.lap_arcsec, f.round_years, f.outcome) == (0, 0, None, "still")


def test_a_sum_fits_only_with_einstein_or_vulcan_and_einstein_alone_needs_every_planet():
    for switches in itertools.product((True, False), repeat=5):
        causes = engine.Causes(*switches[:4], 0.0, switches[4])
        fits = abs(perihelion_figures(causes).left) <= engine.FITS
        assert fits == all(switches)


def test_the_turning_is_a_hair_s_breadth_and_a_full_round_takes_225_000_years():
    f = perihelion_figures(EINSTEIN)
    assert f"{1000 * math.radians(engine.MEASURED / 3600):.1f}" == "2.8"
    assert f"{1000 * math.radians(f.einstein / 3600):.1f}" == "0.2"
    assert f"{engine.MEASURED / 3600:.2f}" == "0.16"
    assert f.round_years is not None and round(f.round_years, -3) == 225_000
    # Enlarged 50 000 times: 19 degrees a lap with every cause, 1.4 with Einstein's alone.
    assert f"{f.lap_arcsec / 3600 * 50_000:.0f}" == "19"


def test_the_extra_pull_towards_the_sun_falls_off_outwards_for_the_planets_and_for_einstein():
    rows = perihelion_pulls(25)
    near, far = rows[0], rows[-1]
    assert (f"{near[0]:.0f}", f"{far[0]:.0f}") == ("46", "70")
    assert (f"{near[1]:.0f}", f"{far[1]:.0f}") == ("-270", "-1132")
    assert (f"{near[2]:.0f}", f"{far[2]:.0f}") == ("116", "50")
    for one, next_ in itertools.pairwise(rows):
        assert next_[0] > one[0] and next_[1] < one[1] and next_[2] < one[2]


def test_an_extra_pull_that_is_the_same_share_everywhere_turns_nothing():
    """The mean of −P·cos ν over the round is naught for a constant P: a sun a little heavier."""
    n = 48
    assert math.fsum(math.cos(math.tau * (k + 0.5) / n) for k in range(n)) == pytest.approx(0, abs=1e-14)


def _stepped_arcsec(heavier: float) -> float:
    """Venus's ring, ``heavier`` times as heavy, added to the sun's pull: Mercury stepped through one lap by Newton's law,
    and how far the eccentricity vector then points beside the start."""
    venus = engine.PLANETS["venus"]
    ring = engine._ring(venus)
    e = engine.MERCURY.e

    def pull(x: float, y: float) -> tuple[float, float]:
        r = math.hypot(x, y)
        out, on = engine._pull(ring, venus.gm_km3_s2 * heavier, math.atan2(y, x))
        return (-(1 - out) * x - on * y) / r**3, (-(1 - out) * y + on * x) / r**3

    # In half long axes, and in units of time in which a lap takes 2π.
    state = [1 - e, 0.0, 0.0, math.sqrt((1 + e) / (1 - e))]

    def slope(s: list[float]) -> list[float]:
        ax, ay = pull(s[0], s[1])
        return [s[2], s[3], ax, ay]

    steps = 1200
    h = math.tau / steps
    for _ in range(steps):
        a = slope(state)
        b = slope([s + h / 2 * k for s, k in zip(state, a, strict=True)])
        c = slope([s + h / 2 * k for s, k in zip(state, b, strict=True)])
        d = slope([s + h * k for s, k in zip(state, c, strict=True)])
        state = [s + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4) for s, k1, k2, k3, k4 in zip(state, a, b, c, d, strict=True)]
    x, y, vx, vy = state
    spin = x * vy - y * vx
    r = math.hypot(x, y)
    return math.degrees(math.atan2(-vx * spin - y / r, vy * spin - x / r)) * 3600


def test_venus_s_share_is_the_one_newton_s_law_finds_step_by_step():
    alone = perihelion_figures(replace(NONE, venus=True))
    heavier = 100.0
    # The steps' own error is what they find without Venus.
    found = (_stepped_arcsec(heavier) - _stepped_arcsec(0.0)) / heavier
    assert found == pytest.approx(alone.lap_arcsec, rel=2e-3)


def test_mercury_runs_on_its_ellipse_and_the_ellipse_turns_evenly():
    start = perihelion_place(19.0, 0.0)
    assert (start.x, start.y, start.turn_deg, start.years) == (pytest.approx(1 - engine.MERCURY.e), 0.0, 0.0, 0.0)
    far = perihelion_place(0.0, 0.5)
    assert far.x == pytest.approx(-1 - engine.MERCURY.e) and far.y == pytest.approx(0, abs=1e-12)
    assert perihelion_place(0.0, 12.0).years * 365.25 / 12 == pytest.approx(87.969, abs=1e-3)
    later = perihelion_place(30.0, 3.0)
    assert later.turn_deg == pytest.approx(90)
    assert later.x == pytest.approx(0, abs=1e-12) and later.y == pytest.approx(1 - engine.MERCURY.e)


@pytest.mark.parametrize("vulcan", [-0.1, 6.1, math.nan])
def test_a_vulcan_out_of_bounds_is_refused(vulcan):
    with pytest.raises(ValueError, match="0 to 6 Mercuries"):
        engine.Causes(vulcan=vulcan)


def test_places_and_pulls_that_make_no_sense_are_refused():
    with pytest.raises(ValueError, match="is a number"):
        perihelion_place(math.nan, 1.0)
    with pytest.raises(ValueError, match="from naught"):
        perihelion_place(1.0, -0.5)
    with pytest.raises(ValueError, match="nearest and the farthest"):
        perihelion_pulls(1)


def test_the_checks_say_what_their_tiles_say():
    checked = {r.key: r for r in results("perihelion")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    said = {
        "venus": "277.86",
        "jupiter": "153.58",
        "planets": "532.30",
        "einstein": "42.98",
        "total": "575.31",
        "lap": "0.10",
    }
    assert {key: f"{r.expected:.2f}" for key, r in checked.items()} == said
    assert f"{checked['lap'].expected:.4f}" == "0.1035"


def test_the_sources_have_the_figures_the_page_takes_from_them():
    said = {case.key: " ".join(source.quote for source in case.sources) for case in checks.CASES}
    assert "277.856 ± 0.68" in said["venus"] and "153.584" in said["jupiter"]
    # The sun's flattening the page leaves out: 0.03 arcseconds.
    assert "0.0286 oblateness" in said["planets"] and "532.3035" in said["planets"]
    assert "575.3100 ± 0.0015" in said["total"] and "574.10 ± 0.65" in said["total"]
    # What Le Verrier found in 1859; how long Vulcan was looked for, and where; what the earth's turning axis adds.
    assert "1859" in said["einstein"] and "by 38″" in said["einstein"]
    assert "21 million kilometres" in said["total"] and "and 1908" in said["total"] and "1915" in said["total"]
    assert "general precession of the equinoxes 5025.645" in said["venus"]
