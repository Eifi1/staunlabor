"""The gaps that Jupiter sweeps against what their page states.

Every figure in the page's sentences is asserted here: Jupiter's year, the four places, the meetings half a
round apart, the real asteroids counted at the gaps and beside them; the page's run of 10,000 years, three of
121 bodies out, at 2.49, 2.50 and 2.51 au after 5750, 4500 and 5300 years, all others below 0.27; the same
body with its ellipse the other way round, with a rounder path, without Jupiter and with twice its mass; the
run against a Runge-Kutta solution of the equation of motion; the refusals; and the checks' figures.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.kirkwood import CASES
from staunlabor.domain.experiments import kirkwood_gaps as k

pytestmark = pytest.mark.unit


def run(setup: k.Setup, years: int, *places: float) -> k.Swarm:
    """The bodies that start at ``places``, in the page's run."""
    swarm = k.begin(setup)
    swarm = replace(swarm, bodies=tuple(swarm.bodies[k.body_of(a)] for a in places))
    while swarm.years < years:
        swarm = k.leap(swarm, setup.mass)
    return swarm


@pytest.fixture(scope="module")
def whole() -> k.Swarm:
    """The page's own run to its end, all 121 bodies: some twenty seconds, once."""
    swarm = k.begin(k.Setup())
    while swarm.years < k.RUN_YEARS:
        swarm = k.leap(swarm, 1.0)
    return swarm


def test_the_gaps_stand_where_the_rounds_are_in_simple_proportion():
    assert f"{k.jupiter_year():.2f}" == "11.86"
    assert [f"{k.resonance_au(p, q):.2f}" for p, q in k.GAPS] == ["2.50", "2.82", "2.96", "3.28"]
    f = k.figures(k.Setup(), k.begin(k.Setup()))
    assert f"{f.period_years:.2f}" == "3.95" and f"{f.ratio:.2f}" == "3.00"
    assert f"{f.meeting_deg:.0f}" == "180"
    assert f"{abs(k.resonance_au(3, 1) - 2.5):.4f}" == "0.0005"
    assert f"{k.JUPITER_AU:.2f}" == "5.20" and f"{1 / k.JUPITER_MASS:.0f}" == "1047"
    # Half a round each time: two places. At 2.60 au 197 degrees: the meetings wander all the way round.
    beside = k.figures(k.Setup(follow_au=2.6), k.begin(k.Setup()))
    assert f"{beside.ratio:.2f}" == "2.83" and f"{beside.meeting_deg:.0f}" == "197"
    places = sorted(n * beside.meeting_deg % 360 for n in range(24))
    assert max(b - a for a, b in zip(places, [*places[1:], places[0] + 360], strict=True)) < 30


def test_hardly_a_real_asteroid_goes_round_three_times_to_jupiter_s_once():
    assert len(k.COUNTS) == 150 and sum(k.COUNTS) == 857_193
    real = {a: k.figures(k.Setup(follow_au=a), k.begin(k.Setup())).real for a in (2.4, 2.5, 2.6, 2.7, 2.82, 3.1, 3.28)}
    assert real[2.5] == 554 and real[2.6] == 24_870
    assert 44 < real[2.6] / real[2.5] < 46
    assert real[3.28] == 143 and real[3.1] == 23_573
    # The one bin from 2.82 to 2.83 au, and those a few hundredths before and behind it.
    assert k.COUNTS[82] == 388 and k.COUNTS[79] == 8431 and k.COUNTS[86] == 5284
    # From 2.95 to 2.96 au a dip, not an empty place.
    assert k.COUNTS[95] == 1582 and k.COUNTS[97] == 5941


def test_in_ten_thousand_years_the_page_s_run_empties_three_to_one_alone(whole: k.Swarm):
    assert len(whole.bodies) == 121 and k.RUN_YEARS == 10_000
    lost = {(k.FIRST_HUNDREDTH + i) / 100: b.lost for i, b in enumerate(whole.bodies) if b.lost is not None}
    assert lost == {2.49: 5750, 2.5: 4500, 2.51: 5300}
    assert max(b.top_e for b in whole.bodies if b.lost is None) < 0.27
    f = k.figures(k.Setup(), whole)
    assert f.lost == f.lost_gap == 3 and f.lost_year == 4500
    assert f"{f.top_e:.2f}" == "0.33" and f.near_au <= k.MARS_FAR_AU
    assert f"{k.MARS_FAR_AU:.2f}" == "1.67" and f"{1 - k.MARS_FAR_AU / 2.5:.2f}" == "0.33"
    # The neighbour a tenth of an au on swings, from 0.15 to 0.22, and stays.
    assert f"{whole.bodies[k.body_of(2.6)].top_e:.2f}" == "0.22"
    # Carried on past the page's end it falls back, by 25,000 years to where it began.
    assert f"{run(k.Setup(), 25_000, 2.6).bodies[0].e:.2f}" == "0.15"
    # The eleven bodies counted as round 3:1.
    assert k.GAP_LAST - k.GAP_FIRST + 1 == 11
    # The other gaps swing no wider than that by much, and keep their bodies: Saturn and time are missing.
    assert all(whole.bodies[k.body_of(a)].top_e < 0.26 for a in (2.82, 2.96, 3.28))


def test_it_depends_on_how_the_ellipse_lies_and_how_long_it_is():
    same = run(k.Setup(side="same"), k.RUN_YEARS, 2.49, 2.5, 2.51)
    assert [b.lost for b in same.bodies] == [None] * 3
    assert f"{same.bodies[1].top_e:.2f}" == "0.23"
    rounder = run(k.Setup(start_e=0.05), k.RUN_YEARS, 2.49, 2.5, 2.51)
    assert [b.lost for b in rounder.bodies] == [None] * 3
    twice = run(k.Setup(mass=2.0), k.RUN_YEARS, 2.47, 2.48, 2.49, 2.5, 2.51, 2.52, 2.53, 2.54)
    assert [b.lost is not None for b in twice.bodies] == [False, *[True] * 6, False]
    assert twice.bodies[3].lost == 2300
    # Long paths near the inner edge reach Mars without any gap: a rim, not a lane.
    inner = run(k.Setup(start_e=0.2), k.RUN_YEARS, 2.1, 2.15, 2.16)
    assert [b.lost for b in inner.bodies] == [4300, 10_000, None]
    assert k.figures(k.Setup(), k.begin(k.Setup())).lost == 0


def test_without_jupiter_nothing_changes():
    still = run(k.Setup(mass=0.0), 2000, 2.1, 2.5, 3.3)
    assert all(b.e == pytest.approx(0.15, abs=1e-10) and b.lost is None for b in still.bodies)


def _slope(s: list[float]) -> list[float]:
    """The equation of motion of a body and of Jupiter, both seen from the Sun."""
    x, y, u, v, p, q, a, b = s
    r3, d3, j3 = math.hypot(x, y) ** 3, math.hypot(p - x, q - y) ** 3, math.hypot(p, q) ** 3
    sun, m = 4 * math.pi**2, k.JUPITER_MASS
    return [
        u,
        v,
        sun * (-x / r3 + m * ((p - x) / d3 - p / j3)),
        sun * (-y / r3 + m * ((q - y) / d3 - q / j3)),
        a,
        b,
        -sun * (1 + m) * p / j3,
        -sun * (1 + m) * q / j3,
    ]


@pytest.mark.parametrize("place", [2.1, 2.5, 3.3])
def test_the_steps_follow_the_equation_of_motion(place: float):
    """Fifty years by Runge and Kutta's rule in steps of a two-hundredth of a year."""
    swarm = k.begin(k.Setup())
    body = swarm.bodies[k.body_of(place)]
    s = [body.x, body.y, body.u, body.v, *swarm.jupiter]
    h = 1 / 200
    for _ in range(50 * 200):
        k1 = _slope(s)
        k2 = _slope([a + h / 2 * b for a, b in zip(s, k1, strict=True)])
        k3 = _slope([a + h / 2 * b for a, b in zip(s, k2, strict=True)])
        k4 = _slope([a + h * b for a, b in zip(s, k3, strict=True)])
        s = [a + h / 6 * (b + 2 * c + 2 * d + e) for a, b, c, d, e in zip(s, k1, k2, k3, k4, strict=True)]
    after = run(k.Setup(), 50, place)
    assert after.jupiter == pytest.approx(s[4:], abs=1e-6)
    path = k.path_of(after.bodies[0])
    truth = k.path_of(k.Body(*s[:4], e=0.0, top_e=0.0))
    assert path.a_au == pytest.approx(truth.a_au, abs=1e-4)
    assert (path.ex, path.ey) == pytest.approx((truth.ex, truth.ey), abs=1e-4)


def _turned(body: k.Body) -> float:
    """How far the ellipse has turned from where it lay, its nearest point on the far side, in degrees."""
    path = k.path_of(body)
    return math.degrees(math.atan2(-path.ey, -path.ex))


def test_a_plain_leapfrog_turns_the_ellipse_by_its_own_error():
    """The body of 3.15 au for 400 years: twenty leapfrog steps a year, no Jupiter, against the page's run."""
    body = k.begin(k.Setup()).bodies[k.body_of(3.15)]
    x, y, u, v = body.x, body.y, body.u, body.v
    h = 1 / 20
    for _ in range(400 * 20):
        x, y = x + h / 2 * u, y + h / 2 * v
        pull = h * k.SUN / math.hypot(x, y) ** 3
        u, v = u - pull * x, v - pull * y
        x, y = x + h / 2 * u, y + h / 2 * v
    alone = _turned(replace(body, x=x, y=y, u=u, v=v))
    pulled = _turned(run(k.Setup(), 400, 3.15).bodies[0])
    assert (f"{alone:.0f}", f"{pulled:.0f}") == ("-22", "24")
    assert _turned(run(k.Setup(mass=0.0), 400, 3.15).bodies[0]) == pytest.approx(0, abs=1e-6)


@pytest.mark.parametrize("steps", [3, 10])
def test_the_same_three_drop_out_with_longer_and_shorter_steps(steps: int, monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setattr(k, "STEPS_YEAR", steps)
    swarm = run(k.Setup(), k.RUN_YEARS, 2.48, 2.49, 2.5, 2.51, 2.52, 3.15)
    assert [b.lost is not None for b in swarm.bodies] == [False, True, True, True, False, False]


def test_a_path_that_reaches_jupiter_s_nearest_point_is_out_too():
    far = k.begin(k.Setup())
    far = replace(far, bodies=(k.Body(-2.0, 0.0, 0.0, -math.sqrt(k.SUN * 1.5 / 2.0), 0.5, 0.5),))
    path = k.path_of(far.bodies[0])
    assert path.a_au * (1 + path.e) > k.JUPITER_NEAR_AU and path.a_au * (1 - path.e) > k.MARS_FAR_AU
    assert k.leap(far, 1.0).bodies[0].lost == 50


def test_refuses_what_the_page_cannot_ask():
    for bad in (-0.1, 0.21, math.nan):
        with pytest.raises(ValueError, match=r"0 to 0\.2"):
            k.Setup(start_e=bad)
    with pytest.raises(ValueError, match="same side"):
        k.Setup(side="up")
    for bad in (-1.0, 2.1, math.inf):
        with pytest.raises(ValueError, match="2 times its mass"):
            k.Setup(mass=bad)
    for bad in (2.09, 3.31, 2.505, math.nan):
        with pytest.raises(ValueError, match=r"2\.10 to 3\.30"):
            k.Setup(follow_au=bad)


def test_the_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("kirkwood")}
    assert list(found) == ["year", "three_one", "two_one", "meetings", "alone", "mars"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['three_one'].measured:.3f}" == "2.500" and f"{found['two_one'].measured:.3f}" == "3.277"
    assert f"{found['meetings'].measured:.1f}" == "179.9"
    assert f"{found['mars'].expected:.3f}" == "0.334" and f"{found['mars'].measured:.3f}" == "0.335"
    # What the page says of the real gap is the review's: quiet for long, then a surge; cleared in millions of years.
    words = " ".join(s.quote for s in CASES[-1].sources)
    assert "more than 100,000 years" in words and "about 0.35" in words and "a few million years" in words
