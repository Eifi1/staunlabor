"""The engine of one heart in three views against what its page states.

Every figure in the page's sentences is asserted here: the arrow at 60° with the whole spike in lead II and half of it in I and
III, nothing in I and 87 % in II and III at 90°, the spike of 90 ms; 120° read instead of 60° with the arms' cables swapped, and
which directions keep that a secret; the four stages of the ventricles as Klabunde has them; the third lead out of the two
others; and the checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import ecg_arrow, ecg_figures, ecg_leads, ecg_potentials
from staunlabor.domain.experiments import electrocardiogram as e

pytestmark = pytest.mark.unit

PAGE = e.Setup()
AXES = range(-180, 181, 5)
TIMES = (0.0, 110.0, 230.0, 253.0, 272.0, 292.0, 500.0, 1000.0)


def _cos(degrees: float) -> float:
    return math.cos(math.radians(degrees))


def test_the_page_starts_along_lead_two_with_half_the_spike_in_the_others():
    assert (PAGE.axis_deg, PAGE.cables) == (60.0, "right")
    f = ecg_figures(PAGE)
    assert f.shares == pytest.approx((0.5, 1.0, 0.5))
    assert f.read_deg == pytest.approx(60)
    assert f.spike_ms == 90


def test_at_ninety_degrees_lead_one_cancels_and_the_others_show_87_percent():
    one, two, three = ecg_figures(e.Setup(90.0)).shares
    assert one == pytest.approx(0, abs=1e-12)
    assert [f"{100 * share:.0f}" for share in (two, three)] == ["87", "87"]
    # The curve itself is not flat: it goes up and down.
    beat = [ecg_leads(e.Setup(90.0), t)[0] for t in range(200, 320)]
    assert max(beat) > 0.2
    assert min(beat) < -0.2


@pytest.mark.parametrize("axis", AXES)
def test_each_lead_shows_the_arrows_shadow(axis: int):
    setup = e.Setup(float(axis))
    assert ecg_figures(setup).shares == pytest.approx([_cos(axis - lead) for lead in (0, 60, 120)])
    for t in TIMES:
        x, y = ecg_arrow(setup, t)
        size, alpha = math.hypot(x, y), math.degrees(math.atan2(y, x))
        assert ecg_leads(setup, t) == pytest.approx([size * _cos(alpha - lead) for lead in (0, 60, 120)], abs=1e-12)


@pytest.mark.parametrize("cables", e.PLUGS)
def test_one_and_three_make_two_however_the_cables_hang(cables: e.Cables):
    for axis in AXES:
        for t in TIMES:
            one, two, three = ecg_leads(e.Setup(float(axis), cables), t)
            assert one + three == pytest.approx(two, abs=1e-12)


def test_the_potentials_add_up_to_naught_and_the_leads_are_their_differences():
    right, left, leg = ecg_potentials(PAGE, 253.0)
    assert right + left + leg == pytest.approx(0, abs=1e-12)
    assert ecg_leads(PAGE, 253.0) == pytest.approx((left - right, leg - right, leg - left))


@pytest.mark.parametrize("axis", AXES)
def test_the_direction_is_read_back_from_two_leads(axis: int):
    f = ecg_figures(e.Setup(float(axis)))
    assert f.off_deg == pytest.approx(0, abs=1e-9)
    assert -180 < f.read_deg <= 180


def test_swapped_arms_turn_60_into_120_and_hide_only_at_90_up_and_down():
    f = ecg_figures(e.Setup(60.0, "arms"))
    assert f.read_deg == pytest.approx(120)
    assert f.shares == pytest.approx((-0.5, 0.5, 1.0))
    # Lead I upside down, II and III in each other's place, at every moment.
    for t in TIMES:
        one, two, three = ecg_leads(PAGE, t)
        assert ecg_leads(e.Setup(60.0, "arms"), t) == pytest.approx((-one, three, two), abs=1e-12)
    hidden = [axis for axis in range(-179, 181) if ecg_figures(e.Setup(float(axis), "arms")).off_deg < 1e-6]
    assert hidden == [-90, 90]


def test_every_other_swap_misreads_the_page_too():
    read = {cables: ecg_figures(e.Setup(60.0, cables)).read_deg for cables in e.PLUGS}
    assert read == {
        "right": pytest.approx(60),
        "arms": pytest.approx(120),
        "right_leg": pytest.approx(-120),
        "left_leg": pytest.approx(0, abs=1e-9),
    }


def test_the_spike_follows_klabundes_four_stages():
    # Away from the septum to the person's right, to the tip, to the left arm, back up; six waves, four of them the spike.
    assert (len(e.WAVES), e.SPIKE) == (6, (1, 5))
    directions = [math.degrees(math.atan2(y, x)) for x, y in (ecg_arrow(PAGE, t) for t in (228.0, 252.0, 276.0, 297.0))]
    assert abs(directions[0]) > 120
    assert 45 < directions[1] < 90
    assert -30 < directions[2] < 45
    assert -135 < directions[3] < -60


def test_the_first_and_the_last_wave_point_the_spikes_way():
    for t in (110.0, 500.0):
        x, y = ecg_arrow(PAGE, t)
        assert abs(math.degrees(math.atan2(y, x)) - 60) < 10
        assert math.hypot(x, y) < 0.3 * ecg_figures(PAGE).longest_mv


def test_the_longest_arrow_comes_in_the_middle_of_the_spike():
    f = ecg_figures(PAGE)
    assert f.longest_ms == 253
    assert f.longest_mv == pytest.approx(math.hypot(*ecg_arrow(PAGE, 253.0)), rel=1e-6)


@pytest.mark.parametrize("axis", [-180.1, 181.0, math.nan, math.inf])
def test_a_direction_off_the_circle_is_refused(axis: float):
    with pytest.raises(ValueError, match="-180 to 180 degrees"):
        e.Setup(axis)


def test_unknown_cables_and_moments_outside_the_beat_are_refused():
    with pytest.raises(ValueError, match="right, arms, right_leg, left_leg"):
        e.Setup(60.0, "legs")  # type: ignore[arg-type]
    for t in (-1.0, 1000.5, math.nan):
        with pytest.raises(ValueError, match="a beat lasts 1000 ms"):
            ecg_leads(PAGE, t)


def test_its_checks_hold():
    found = {r.key: r for r in results("ecg")}
    assert list(found) == ["along", "across", "sum", "read", "swapped", "lasts"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{found['sum'].expected:.3f}" == "0.766"
    assert found["read"].expected == pytest.approx(-25)
    assert found["swapped"].expected == pytest.approx(120)
    assert [key for key, r in found.items() if r.derived] == ["swapped"]
