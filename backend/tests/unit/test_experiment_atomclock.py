"""The clock whose pendulums are all alike: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: 0.546 s of waiting for 36.5 cm
of toss beside the institute's 0.545, a fringe 0.92 Hz wide by the formula and 0.91 with flashes
of 10 ms, 80 Hz with one flash, 88 times as wide; the neighbour 1.8 Hz away, 17 µs a day; what
chance leaves open after a toss and a day; the Swiss list's sums; the height's share. The closed
shares are held against the two-state equations stepped through the flashes, the errors against
the clock's own scatter.
"""

from __future__ import annotations

import cmath
import math
import statistics
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import atomclock_figures
from staunlabor.domain.experiments import atomic_clock as a

pytestmark = pytest.mark.unit

PAGE = a.Setup()
ONE = a.Setup(flashes=1)
YEAR_S = 365.25 * a.DAY_S
#: Planck's age of the universe (Wikipedia, "Age of the universe", read 2026-12-23), years.
UNIVERSE_YEARS = 13.8e9
#: METAS-FOC2's shifts of November 2020, 10⁻¹⁵ (BIPM, "Operation of the METAS-FOC2 primary
#: frequency standard in 2020"): magnetic field, height, motion, heat, light from the source,
#: Ramsey pulling, end-to-end, collisions, light from the detection; their total as printed; and
#: the total uncertainties of that year's four contributions to International Atomic Time.
SWISS_SHIFTS = (24.02, 59.72, -0.01, -16.67, -0.16, 0.05, 2.17, -0.29, -0.10)
SWISS_HEIGHT, SWISS_TOTAL = 59.72, 68.72
SWISS_UNCERTAINTY = (1.44, 1.42, 1.40, 1.40)


def _stepped(offset_hz: float, flashes: list[tuple[float, float]]) -> float:
    """The share changed, the two-state equations stepped (Runge–Kutta) through pieces of
    ``(strength in rad/s, seconds)`` in the frame that turns with the microwave."""
    delta = 2 * math.pi * offset_hz
    low, high = 1 + 0j, 0j

    def rate(x: complex, y: complex, b: float) -> tuple[complex, complex]:
        return -0.5j * (delta * x + b * y), -0.5j * (b * x - delta * y)

    for b, seconds in flashes:
        if b == 0:
            low, high = low * cmath.exp(-0.5j * delta * seconds), high * cmath.exp(0.5j * delta * seconds)
            continue
        steps, h = 400, seconds / 400
        for _ in range(steps):
            k1 = rate(low, high, b)
            k2 = rate(low + h / 2 * k1[0], high + h / 2 * k1[1], b)
            k3 = rate(low + h / 2 * k2[0], high + h / 2 * k2[1], b)
            k4 = rate(low + h * k3[0], high + h * k3[1], b)
            low += h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0])
            high += h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])
    return abs(high) ** 2


def test_the_page_starts_as_braunschweigs_fountain_a_little_off():
    assert (PAGE.flashes, PAGE.height_cm, PAGE.atoms, PAGE.offset_hz) == (2, 36.5, 10_000, 0.3)
    # 1.00 m at the top, the box 63.5 cm up, the counting beam 30 cm.
    assert a.BOX_M + PAGE.height_cm / 100 == pytest.approx(1.0) and a.COUNT_M == 0.30
    assert a.CAESIUM_HZ == 9_192_631_770


def test_the_cloud_is_away_for_half_a_second_and_four_times_as_high_only_twice_as_long():
    assert f"{a.waiting_s(36.5):.3f}" == "0.546"
    assert a.waiting_s(80) == pytest.approx(2 * a.waiting_s(20))
    up, down, counted = a.passes_s(36.5)
    assert down - up == pytest.approx(a.waiting_s(36.5))
    for at, height in ((up, a.BOX_M), (down, a.BOX_M), (counted, a.COUNT_M), ((up + down) / 2, 1.0)):
        assert a.cloud_m(36.5, at) == pytest.approx(height)
    assert a.cloud_m(36.5, 0) == 0 == a.cloud_m(36.5, a.CYCLE_S)
    # Even the highest toss is counted before the next one flies.
    assert a.passes_s(a.MOST_HEIGHT_CM)[2] < a.CYCLE_S


def test_a_flash_of_10_ms_is_about_the_clouds_way_through_the_box():
    # At the box the cloud flies 2.7 m/s: 10 ms are 2.7 cm of way.
    assert f"{a.GRAVITY * a.waiting_s(36.5) / 2:.1f}" == "2.7"


@pytest.mark.parametrize("offset", [-4.7, -0.9, 0.0, 0.3, 0.5, 1.83, 5.0, 40.0])
def test_both_closed_shares_are_the_two_state_equations_stepped(offset):
    tau = a.FLASH_S
    assert a.one_flash(offset) == pytest.approx(_stepped(offset, [(math.pi / tau, tau)]), abs=1e-8)
    waiting = a.waiting_s(36.5)
    half = math.pi / 2 / tau
    stepped = _stepped(offset, [(half, tau), (0.0, waiting - tau), (half, tau)])
    assert a.two_flashes(offset, waiting) == pytest.approx(stepped, abs=1e-8)


def test_the_fringe_is_092_hz_by_the_formula_and_091_with_the_flashes_length():
    waiting = a.waiting_s(36.5)
    assert f"{1 / (2 * waiting):.2f}" == "0.92" and f"{a.width_hz(PAGE):.2f}" == "0.91"
    assert f"{1 / waiting:.1f}" == "1.8" == f"{atomclock_figures(PAGE).neighbour_hz:.1f}"
    assert a.share(PAGE, a.width_hz(PAGE) / 2) == pytest.approx(0.5, abs=1e-9)
    # Whole turns of lead: all; half a turn: none; for flashes far shorter than the wait.
    assert a.share(PAGE, 0) == pytest.approx(1)
    assert a.share(PAGE, 1 / waiting) > 0.99 and a.share(PAGE, 1 / (2 * waiting)) < 0.001
    # A ten-billionth of the caesium's pitch.
    assert a.width_hz(PAGE) / a.CAESIUM_HZ == pytest.approx(1e-10, rel=0.02)


def test_the_hints_three_places_all_almost_none_and_almost_all_again():
    # What the hint above the play promises at 36.5 cm, and that one flash hardly tells them apart.
    assert a.share(PAGE, 0) == pytest.approx(1)
    assert a.share(PAGE, 0.9) < 0.01 and a.share(PAGE, 1.8) > 0.99
    assert f"{1.8 * a.waiting_s(PAGE.height_cm):.2f}" == "0.98"  # about one turn of lead
    assert all(a.share(ONE, hz) > 0.99 for hz in (0, 0.9, 1.8))


def test_one_flash_is_88_times_as_wide_and_16_times_even_if_it_lasted_the_whole_wait():
    assert f"{a.width_hz(ONE):.0f}" == "80"
    assert f"{a.width_hz(ONE) / a.width_hz(PAGE):.0f}" == "88"
    assert a.share(ONE, 40) == pytest.approx(0.5, abs=0.002)
    # A flash's width goes with one over its length; two hard flashes give half of that.
    assert f"{a.width_hz(ONE) * a.FLASH_S / 0.5:.1f}" == "1.6"
    # Over the page's whole window at least 99 of 100 atoms change.
    assert min(a.share(ONE, hz / 10) for hz in range(-50, 51)) > 0.99


def test_chance_leaves_3e13_after_a_toss_and_14e16_after_a_day():
    f = atomclock_figures(PAGE)
    assert f"{f.toss_error:.1e}" == "3.2e-13" and f"{f.day_error:.1e}" == "1.4e-15"
    # Wynands and Weyers' 1/(π·Q·√N), for hard flashes.
    hard = 1 / (math.pi * a.CAESIUM_HZ * 2 * a.waiting_s(36.5) * math.sqrt(10_000))
    assert f.toss_error == pytest.approx(hard, rel=0.01)
    assert f"{atomclock_figures(ONE).toss_error / f.toss_error:.0f}" == "91"
    assert a.toss_error(replace(PAGE, atoms=40_000)) == pytest.approx(f.toss_error / 2)
    assert a.error_after(PAGE, 4 * a.DAY_S) == pytest.approx(f.day_error / 2)
    # 10⁻¹⁵ since the Big Bang: a good seven minutes.
    assert f"{1e-15 * UNIVERSE_YEARS * YEAR_S / 60:.1f}" == "7.3"


@pytest.mark.parametrize("atoms", [100, 10_000, 5_000_000])
def test_the_clocks_readings_scatter_as_chance_says(atoms):
    s = replace(PAGE, atoms=atoms)
    track = a.regulate(s, 3000, 5)[a.SETTLING + 1 :]
    # A pair is two tosses.
    expected = a.toss_error(s) * a.CAESIUM_HZ / math.sqrt(2)
    assert statistics.pstdev(track) == pytest.approx(expected, rel=0.06)
    assert abs(statistics.fmean(track)) < 3.5 * expected / math.sqrt(len(track))


def test_the_clock_finds_the_middle_from_within_a_width_and_a_neighbour_from_beyond():
    width, apart = a.width_hz(PAGE), atomclock_figures(PAGE).neighbour_hz
    assert apart == pytest.approx(1 / a.waiting_s(36.5), rel=0.006)
    for start, settled in ((0.3, 0), (-0.85, 0), (0.85, 0), (1.0, 1), (-1.0, -1), (1.8, 1), (5.0, 3)):
        assert (abs(start) < width) == (settled == 0)
        track = a.regulate(replace(PAGE, offset_hz=start), 200, a.EXHIBIT_SEED)
        assert track[0] == start
        mean = statistics.fmean(track[a.SETTLING + 1 :])
        assert mean == pytest.approx(settled * apart, abs=0.004)
    # Clearly closer than a width is enough for the smallest cloud too; at the very edge chance decides.
    few = replace(PAGE, atoms=100, offset_hz=0.75)
    for seed in range(20):
        assert abs(statistics.fmean(a.regulate(few, 200, seed)[a.SETTLING + 1 :])) < 0.1
    # A neighbour's 1.8 Hz are 17 µs a day.
    assert f"{apart / a.CAESIUM_HZ * a.DAY_S * 1e6:.0f}" == "17"
    # With a single flash there is one hump only.
    lonely = a.regulate(replace(ONE, offset_hz=5.0, atoms=5_000_000), 200, 1)
    assert abs(statistics.fmean(lonely[a.SETTLING + 1 :])) < 0.02


def test_a_toss_counts_whole_atoms_the_same_for_the_same_seed():
    few = replace(PAGE, atoms=100)
    assert a.ask(few, 0.3, 4) == a.ask(few, 0.3, 4)
    assert a.ask(few, 0.3, 4) * 100 == pytest.approx(round(a.ask(few, 0.3, 4) * 100))
    for s in (few, PAGE):
        found = [a.ask(s, 0.3, seed) for seed in range(2000)]
        p = a.share(s, 0.3)
        assert statistics.fmean(found) == pytest.approx(p, abs=4 * math.sqrt(p * (1 - p) / s.atoms / 2000))
        assert statistics.pstdev(found) == pytest.approx(math.sqrt(p * (1 - p) / s.atoms), rel=0.06)


def test_the_swiss_list_adds_up_and_its_height_is_547_metres():
    assert sum(SWISS_SHIFTS) == pytest.approx(SWISS_TOTAL, abs=0.02)
    assert f"{SWISS_HEIGHT * 1e-15 / a.redshift(1):.0f}" == "547"
    assert f"{a.redshift(1):.2e}" == "1.09e-16"
    assert len(SWISS_UNCERTAINTY) == 4 and f"{statistics.fmean(SWISS_UNCERTAINTY):.1f}" == "1.4"


@pytest.mark.parametrize(
    "wrong",
    [
        {"flashes": 0},
        {"flashes": 3},
        {"flashes": True},
        {"height_cm": 4.9},
        {"height_cm": 101.0},
        {"height_cm": math.nan},
        {"atoms": 0},
        {"atoms": 1.5},
        {"atoms": a.MOST_ATOMS + 1},
        {"offset_hz": 5.1},
        {"offset_hz": math.nan},
    ],
)
def test_a_setup_that_cannot_be_is_refused(wrong):
    with pytest.raises(ValueError):
        a.Setup(**wrong)


def test_a_run_that_cannot_be_is_refused():
    for pairs in (0, a.MOST_PAIRS + 1, True, 1.5):
        with pytest.raises(ValueError):
            a.regulate(PAGE, pairs, 1)  # type: ignore[arg-type]
    for seed in (-1, 2**32, True, 0.5):
        with pytest.raises(ValueError):
            a.ask(PAGE, 0.0, seed)  # type: ignore[arg-type]


def test_the_check_cases_hold_and_say_what_their_words_say():
    cases = {case.key: case for case in results("atomclock")}
    assert list(cases) == ["toss", "width", "one", "two", "chance", "height"]
    assert f"{2 * math.sqrt(2 * 0.365 / 9.81):.3f}" == "0.546"
    assert f"{1 / (2 * 0.545):.3f}" == "0.917"
    assert f"{100 * cases['one'].expected:.1f}" == "99.0"
    assert f"{100 * cases['two'].expected:.1f}" == "43.0" and cases["two"].measured < 0.5
    assert f"{1 / math.pi * 0.917 / 9_192_631_770 * math.sqrt(1.6 / 5_000_000):.1e}" == "1.8e-14"
    assert f"{cases['chance'].measured:.1e}" == "1.8e-14"
    assert f"{cases['height'].measured:.2e}" == "1.09e-19"
    assert f"{9.807 * 0.001 / 299_792_458**2:.2e}" == "1.09e-19"
