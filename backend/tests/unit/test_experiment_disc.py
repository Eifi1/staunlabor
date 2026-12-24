"""Why a cloud becomes a disc: the engine against the physics it stands on and the figures its page states.

Every figure in the page's sentences is asserted here: the first cloud after a round and after ten; a cloud that goes round
half and half, one with bumps that lose nothing, and one that all goes one way; the spin that stays whatever the bumps do;
Brahic's ten collisions; two clumps that stick at 45 degrees; the planets' tilts, Jupiter's and the sun's shares; the
refusals; the checks.
"""

from __future__ import annotations

import math
from functools import cache

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import disc_figures
from staunlabor.domain.experiments import star_birth_disc as engine

pytestmark = pytest.mark.unit

#: The sun's equator against the earth's orbit, degrees (NASA, Sun Fact Sheet, "Obliquity to ecliptic").
SUN_TILT_DEG = 7.25
#: When Kant and Laplace published (Wikipedia, "Nebular hypothesis").
NEBULA = {"Kant": 1755, "Laplace": 1796}


@cache
def _after(share_pct: int = 80, bounce: float = 0.0, seed: int = 1, rounds: float = 0) -> engine.State:
    """The cloud after so many rounds; nobody changes what it gives back."""
    return engine.later(
        engine.cloud(engine.Setup(share_pct, bounce, seed)), bounce, round(rounds * engine.STEPS_A_ROUND)
    )


def _shown(share_pct: int = 80, bounce: float = 0.0, seed: int = 1, rounds: float = 0) -> engine.DiscFigures:
    return disc_figures(engine.Setup(share_pct, bounce, seed), _after(share_pct, bounce, seed, rounds))


def _whole(state: engine.State, axis: int) -> float:
    """The spin of those circling about one axis."""
    i, j = ((1, 2), (2, 0), (0, 1))[axis]
    return sum(c[i] * c[j + 3] - c[j] * c[i + 3] for c in state.clumps)


def _motion(clumps: list[list[float]]) -> float:
    return sum(c[3] ** 2 + c[4] ** 2 + c[5] ** 2 for c in clumps) / 2


def test_the_cloud_is_a_shell_of_circles_through_any_plane():
    clumps = _after().clumps
    assert len(clumps) == engine.CLUMPS == 800
    for x, y, z, u, v, w in clumps:
        r = math.sqrt(x * x + y * y + z * z)
        assert 0.5 - 1e-9 <= r <= 1 + 1e-9
        assert x * u + y * v + z * w == pytest.approx(0, abs=1e-9)
        assert u * u + v * v + w * w == pytest.approx(1 / r)


@pytest.mark.parametrize("share_pct", [50, 60, 80, 100])
def test_so_many_go_one_way_and_the_spins_across_the_axis_cancel(share_pct):
    state = _after(share_pct)
    assert _shown(share_pct).same_way == pytest.approx(share_pct / 100)
    assert _whole(state, 0) == pytest.approx(0, abs=1e-9)
    assert _whole(state, 1) == pytest.approx(0, abs=1e-9)


def test_half_and_half_has_no_spin_and_the_page_gives_no_share_of_it():
    assert _after(50).start_spin == pytest.approx(0, abs=1e-9)
    f = _shown(50)
    assert (f.spin, f.swallowed_spin, f.left_spin) == (None, None, None)


def test_the_first_cloud_becomes_a_disc():
    start, one, ten = (_shown(rounds=n) for n in (0, 1, 10))
    assert f"{start.angle_deg:.0f}" == "29"
    assert (one.left, f"{one.angle_deg:.0f}", f"{one.same_way:.0%}") == (241, "16", "97%")
    assert (ten.left, ten.swallowed, ten.flung) == (125, 659, 16)
    assert (f"{ten.angle_deg:.1f}", f"{ten.same_way:.0%}", f"{ten.bumps_each:.0f}") == ("4.8", "100%", "16")
    assert f"{ten.swallowed / engine.CLUMPS:.0%}" == "82%"
    assert (f"{ten.swallowed_spin:.0%}", f"{ten.left_spin:.0%}") == ("51%", "44%")


@pytest.mark.parametrize("seed", [2, 5])
def test_other_clouds_end_as_discs_too(seed):
    f = _shown(seed=seed, rounds=10)
    assert 3.5 < f.angle_deg < 5
    assert f.same_way > 0.99
    assert 0.8 < f.swallowed / engine.CLUMPS < 0.87
    assert 0.5 < f.swallowed_spin < 0.63


def test_fewer_than_ten_bumps_each_flatten_it_considerably_as_brahic_found():
    one = _shown(rounds=1)
    assert f"{one.bumps_each:.0f}" == "7"
    assert one.angle_deg < 0.6 * _shown().angle_deg


def test_half_and_half_never_becomes_a_disc():
    f = _shown(50, rounds=10)
    assert (f.left, f"{f.angle_deg:.0f}") == (28, "35")
    assert f.swallowed / engine.CLUMPS > 0.95


def test_bumps_that_lose_nothing_make_no_disc():
    f = _shown(bounce=1.0, rounds=10)
    assert (f"{f.angle_deg:.0f}", f.flung, f.heat) == ("32", 372, 0.0)
    # In between, the more a bump gives back, the thicker what is left.
    angles = [_shown(bounce=k, rounds=10).angle_deg for k in (0.0, 0.3, 0.5, 1.0)]
    assert angles == sorted(angles)


def test_all_one_way_leaves_the_largest_and_thinnest_disc():
    f = _shown(100, rounds=10)
    assert f.left == 247 > _shown(rounds=10).left
    assert f"{f.angle_deg:.1f}" == "2.4"


@pytest.mark.parametrize(("share_pct", "bounce"), [(80, 0.0), (100, 0.0), (80, 1.0)])
def test_the_whole_spin_stays(share_pct, bounce):
    assert _shown(share_pct, bounce, rounds=10).spin == pytest.approx(1, abs=1e-9)


def test_a_bump_keeps_momentum_and_spin_and_takes_the_stated_energy():
    for bounce in (0.0, 0.4, 1.0):
        a, b = [0.7, 0.0, 0.1, 0.2, 1.1, 0.3], [0.73, 0.03, 0.08, -0.5, 0.2, 0.6]
        before = [list(a), list(b)]
        speed = engine.bump(a, b, bounce)
        assert (1 - bounce**2) / 4 * speed**2 == pytest.approx(_motion(before) - _motion([a, b]))
        for k in (3, 4, 5):
            assert a[k] + b[k] == pytest.approx(before[0][k] + before[1][k])
        for axis in range(3):
            old, new = (engine.State(pair, 0.0, 0.0) for pair in (before, [a, b]))
            assert _whole(new, axis) == pytest.approx(_whole(old, axis))
        # What is left of the closing speed; bumped again, a pair that parts is let go.
        gap = [b[k] - a[k] for k in range(3)]
        parting = sum(d * (b[k + 3] - a[k + 3]) for k, d in enumerate(gap)) / math.hypot(*gap)
        assert parting == pytest.approx(bounce * speed, abs=1e-12)


def test_clumps_apart_or_parting_do_not_bump():
    here = [0.7, 0.0, 0.0, 1.0, 1.0, 0.0]
    for other in ([0.7, 0.07, 0.0, 0.0, 0.0, 0.0], [0.7, 0.05, 0.05, 0.0, 0.0, 0.0], [0.65, 0.0, 0.0, 0.0, 0.0, 0.0]):
        assert engine.bump(here, other, 0.0) is None
    assert here[3:] == [1.0, 1.0, 0.0]


def test_a_clump_alone_stays_on_its_circle():
    clump = [1.0, 0.0, 0.0, 0.0, 0.6, 0.8]
    state = engine.later(engine.State([clump], 0.6, 0.5), 0.0, engine.STEPS_A_ROUND)
    assert state.clumps[0] == pytest.approx(clump, abs=2e-3)
    assert _whole(state, 2) == pytest.approx(0.6, abs=1e-12)
    # The cloud it came from is as it was.
    assert clump == [1.0, 0.0, 0.0, 0.0, 0.6, 0.8]


def test_the_energy_given_off_comes_from_falling():
    # Three times the motion there was at the start: the fall towards the middle pays.
    assert f"{_shown(rounds=10).heat:.1f}" == "3.0"


def test_two_that_stick():
    m = engine.meeting(45.0)
    assert (f"{m.speed:.0%}", f"{m.size:.0%}") == ("71%", "50%")
    assert engine.meeting(0.0) == engine.Meeting(1.0, 1.0)


def test_two_that_stick_first_fly_a_stretched_orbit():
    # At the old distance with 0.71 of the circle's speed (GM and the distance are 1): the orbit's half length from the
    # energy, how stretched it is from the spin.
    m = engine.meeting(45.0)
    half = 1 / (2 - m.speed**2)
    stretched = math.sqrt(1 - m.speed**2 / half)
    assert half * (1 + stretched) == pytest.approx(1)
    assert half * (1 - stretched) == pytest.approx(1 / 3)
    # The circle with the same spin, √r', is what is left once it is rounded off.
    assert math.sqrt(m.size) == pytest.approx(m.speed)


def test_what_the_page_quotes():
    assert SUN_TILT_DEG == 7.25
    assert f"{engine.solar().tilts['earth']:.1f}" == "1.6"
    assert NEBULA == {"Kant": 1755, "Laplace": 1796}


def test_the_solar_system():
    s = engine.solar()
    assert {name: f"{tilt:.1f}" for name, tilt in s.tilts.items()} == {
        "mercury": "6.3",
        "venus": "2.2",
        "earth": "1.6",
        "mars": "1.7",
        "jupiter": "0.3",
        "saturn": "0.9",
        "uranus": "1.0",
        "neptune": "0.7",
    }
    assert (f"{s.sun_mass:.2%}", f"{s.sun_spin:.1%}") == ("99.87%", "0.6%")
    assert (f"{s.spins['jupiter']:.0%}", f"{s.spins['saturn']:.0%}") == ("61%", "25%")
    assert sum(s.spins.values()) + s.sun_spin == pytest.approx(1)


def test_what_it_refuses():
    for share in (49, 101, 80.5):
        with pytest.raises(ValueError, match="50 to 100"):
            engine.Setup(share_pct=share)
    for bounce in (-0.1, 1.1, math.nan):
        with pytest.raises(ValueError, match="gives back"):
            engine.Setup(bounce=bounce)
    for seed in (-1, 2**32):
        with pytest.raises(ValueError, match="32 bits"):
            engine.Setup(seed=seed)
    for steps in (-1, 6001):
        with pytest.raises(ValueError, match="6000 steps"):
            engine.later(_after(), 0.0, steps)
    for tilt in (-1, 91, math.nan):
        with pytest.raises(ValueError, match="90 degrees"):
            engine.meeting(tilt)


def test_the_checks_hold():
    found = results("disc")
    assert [r.key for r in found] == ["jupiter", "sun", "mercury", "round", "spin", "meeting"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    shown = {r.key: r.measured for r in found}
    assert f"{shown['jupiter']:.1f}" == "61.1"
    assert (f"{shown['round']:.1f}", f"{shown['spin']:.3f}") == ("28.8", "0.263")
    # The step's own figures: the mean of the root of r over the shell, a half for the tilts, 0.8 less 0.2.
    shell = (3 / 3.5) * (1 - 0.5**3.5) / (1 - 0.5**3)
    assert f"{shell:.3f}" == "0.893"
    assert f"{shell * 0.5 * 0.6:.3f}" == "0.268"
    # Brahic's steepest orbits at the start, 0.5 rad.
    assert f"{math.degrees(0.5):.0f}" == "29"
