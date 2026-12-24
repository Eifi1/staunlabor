"""The click at the dark exit: the engine against the physics its page states, and every figure in its prose."""

from __future__ import annotations

import cmath
import itertools
import math
from collections import Counter

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import mach_zehnder as m
from staunlabor.domain.experiments import twoways_figures

OPEN = m.Setup()
BLOCKED = m.Setup(blocked="two")


def _by_matrices(s: m.Setup) -> tuple[float, float, float]:
    """The photon's state carried through Elitzur and Vaidman's equations 9 and 10, mirrors and all: state 1 goes to
    the right, state 2 up, and every reflection brings an i."""
    a, b = math.sqrt(s.through_pct / 100), math.sqrt(1 - s.through_pct / 100)
    right, up = complex(a), 1j * b
    hit = 0.0
    if s.blocked == "one":
        hit, right = abs(right) ** 2, 0j
    if s.blocked == "two":
        hit, up = abs(up) ** 2, 0j
    up *= cmath.exp(1j * math.radians(s.phase_deg))
    right, up = 1j * up, 1j * right
    return abs(b * right + 1j * a * up) ** 2, abs(b * up + 1j * a * right) ** 2, hit


def test_the_shares_are_those_of_the_paper_s_equations_for_every_mirror_phase_and_way():
    for through, phase, way in itertools.product((50.0, 63.0, 80.0, 95.0), (0.0, 37.0, 90.0, 180.0, 301.0), m.WAYS):
        s = m.Setup(through, phase, way)  # type: ignore[arg-type]
        c = m.chances(s)
        assert (c.exit_one, c.exit_two, c.hit) == pytest.approx(_by_matrices(s), abs=1e-12)
        assert c.exit_one + c.exit_two + c.hit == pytest.approx(1, abs=1e-12)


def test_with_both_ways_free_and_equal_exit_2_is_dark_whatever_the_mirrors():
    for through in (50.0, 70.0, 95.0):
        f = twoways_figures(m.Setup(through_pct=through))
        assert f.exit_two == 0 and f.dark and f.found is None and f.photons is None
        assert f.exit_one == pytest.approx(1, abs=1e-12)
    assert all(m.photon(OPEN, m.EXHIBIT_SEED, i) == "exit_one" for i in range(5000))


def test_way_2_later_moves_the_photons_to_exit_2_by_the_sine_squared():
    for deg in range(0, 361, 15):
        f = twoways_figures(m.Setup(phase_deg=float(deg)))
        assert f.exit_two == pytest.approx(math.sin(math.radians(deg / 2)) ** 2, abs=1e-12)
        assert f.dark == (deg in (0, 360))
    # At half a wavelength every photon; at a sixth of one as many as with a way blocked.
    assert twoways_figures(m.Setup(phase_deg=180.0)).exit_two == pytest.approx(1)
    assert twoways_figures(m.Setup(phase_deg=60.0)).exit_two == pytest.approx(0.25)
    for through in (0.5, 0.8):
        f = twoways_figures(m.Setup(through_pct=100 * through, phase_deg=100.0))
        assert f.exit_two == pytest.approx(4 * through * (1 - through) * math.sin(math.radians(50)) ** 2)
    # Half a wavelength of green light, 500 nm: a quarter of a thousandth of a millimetre.
    green_mm = 500e-6
    assert green_mm / 2 == pytest.approx(1 / 4000)


def test_one_way_blocked_a_half_hits_and_a_quarter_comes_to_each_exit_at_every_phase():
    for way, deg in itertools.product(("one", "two"), (0.0, 60.0, 180.0)):
        f = twoways_figures(m.Setup(phase_deg=deg, blocked=way))  # type: ignore[arg-type]
        assert (f.hit, f.exit_one, f.exit_two) == pytest.approx((0.5, 0.25, 0.25))
        # A click at exit 2 only tells something where that exit is dark without the thing.
        assert (f.found is not None) == (deg == 0)
    f = twoways_figures(m.Setup(through_pct=80.0, blocked="two"))
    assert (f.hit, f.exit_one, f.exit_two) == pytest.approx((0.2, 0.64, 0.16))


def test_the_numbers_of_the_two_ways_cancel_at_exit_2_and_a_half_is_left_without_one():
    a, b = m.amplitudes(OPEN), m.amplitudes(BLOCKED)
    assert (a.second_one, a.second_two[0]) == (0.5, -0.5) and (a.first_one, a.first_two[0]) == (0.5, 0.5)
    assert b.second_one == 0.5 and b.second_two[0] == 0 and b.second_one**2 == 0.25
    assert m.amplitudes(m.Setup(blocked="one")).second_one == 0


def test_sent_until_decided_a_third_is_found_unhit_and_never_a_half():
    f = twoways_figures(BLOCKED)
    assert f.found == pytest.approx(1 / 3) and f.photons == pytest.approx(4 / 3)
    most = twoways_figures(m.Setup(through_pct=95.0, blocked="two"))
    assert most.found is not None and most.photons is not None
    assert f"{100 * most.found:.0f}" == "49" and f"{most.photons:.0f}" == "10"
    shares = [twoways_figures(m.Setup(through_pct=float(t), blocked="two")).found or 0 for t in range(50, 96)]
    assert all(low < high < 0.5 for low, high in itertools.pairwise(shares))
    assert all(share == pytest.approx(t / (100 + t)) for t, share in zip(range(50, 96), shares, strict=True))
    # Kwiat and others 1999: up to 73 % with their other method, more than this one can ever reach.
    assert max(shares) < 0.5 < 0.73
    # In way 1 the thing stands where most photons go: of a hundred rounds not even five find it unhit.
    assert (twoways_figures(m.Setup(through_pct=95.0, blocked="one")).found or 1) < 0.05


def test_rounds_played_with_photons_drawn_end_as_the_formula_says():
    found = rounds = 0
    for i in range(40_000):
        end = m.photon(BLOCKED, 7, i)
        rounds += end != "exit_one"
        found += end == "exit_two"
    assert found / rounds == pytest.approx(1 / 3, abs=0.01)
    assert 40_000 / rounds == pytest.approx(4 / 3, abs=0.02)


def test_five_photons_at_exit_1_leave_one_case_in_1024():
    assert (1 / twoways_figures(BLOCKED).exit_one) ** 5 == pytest.approx(1024)


def test_the_page_s_first_hundred_photons_are_an_even_draw():
    ends = Counter(m.photon(BLOCKED, m.EXHIBIT_SEED, i) for i in range(100))
    assert ends == {"hit": 50, "exit_one": 25, "exit_two": 25}
    # The seed was chosen so; another gives other numbers.
    assert Counter(m.photon(BLOCKED, m.EXHIBIT_SEED + 1, i) for i in range(100)) != ends


def test_the_real_dark_exit_still_gets_one_photon_in_a_hundred_at_a_contrast_of_98_percent():
    # Grangier, Roger and Aspect 1986: V = (most − least)/(most + least) > 98 %, the two exits together 1.
    contrast = 0.98
    assert (1 - contrast) / 2 == pytest.approx(0.01)


def test_the_engine_refuses_what_is_no_set_up_and_no_photon():
    for through in (49.9, 95.1, math.nan):
        with pytest.raises(ValueError, match="lets through 50 to 95 %"):
            m.Setup(through_pct=through)
    for phase in (-1.0, 361.0, math.nan):
        with pytest.raises(ValueError, match="0 to 360 degrees"):
            m.Setup(phase_deg=phase)
    with pytest.raises(ValueError, match="in way one"):
        m.Setup(blocked="both")  # type: ignore[arg-type]
    for index in (-1, m.MOST_PHOTONS, True, 0.5):
        with pytest.raises(ValueError, match="a photon has a number"):
            m.photon(OPEN, 1, index)  # type: ignore[arg-type]
    for seed in (-1, 2**32, 0.5):
        with pytest.raises(ValueError, match="32 bits"):
            m.photon(OPEN, seed, 0)  # type: ignore[arg-type]


def test_every_check_holds_and_only_the_mean_of_the_photons_is_derived():
    found = {r.key: r for r in results("twoways")}
    assert list(found) == ["dark", "quarter", "third", "almost", "turn", "photons"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [key for key, r in found.items() if r.derived] == ["photons"]
    # The words of the checks: the share counted, to a tenth of a percent.
    assert f"{100 * found['quarter'].measured:.1f}" == "24.8"
