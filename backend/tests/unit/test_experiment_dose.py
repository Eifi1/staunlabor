"""The engine of how long the coffee lasts against what its page states.

Every figure in the page's catalogue sentences is asserted here: a cup of 90 mg
in 46.97 litres of body water, its peak after 45 minutes at 1.67 mg/L with 81 of
its 89 milligrams in the body; the day's three cups from 07:00 every six hours,
highest at 19:45 with 2.49 mg/L, at bedtime 1.46 mg/L and 68 mg, half of the last
cup, under a cup of 100 mg only at 20:49; the shares left after one to
six half-lives; the smoker's 23 mg against the non-smoker's 41; the end of a
pregnancy, 155 mg at bedtime, and 31 % more where that day repeats, against 1.6 %
with four hours; a light drinker's 2.33 mg/L; eight cups of 400 mg; the two
exponentials against small Runge–Kutta steps of the two equations themselves; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import caffeine_kinetics as dose
from staunlabor.domain.experiments import dose_figures

pytestmark = pytest.mark.unit

PAGE = dose.Day()
ONE_CUP = dose.Day(cups=1)
AFTERNOON = dose.Day(cups=1, first_h=16.0)
#: The caffeine of drinks, mg a litre: the first column of the table in EFSA's draft opinion of 2015
#: (§3.1; https://www.efsa.europa.eu/sites/default/files/consultation/150115.pdf); and the cups the
#: page takes for them, ml (its own choice: the table has no cups).
EFSA_MG_PER_L = {"coffee": 445, "espresso": 1340, "black tea": 220}
CUP_ML = {"coffee": 200, "espresso": 30, "black tea": 200}
#: The half-lives of a smoker and a non-smoker, and at the end of a pregnancy.
SMOKER_H, NON_SMOKER_H, PREGNANT_H = 3.5, 6.0, 11.5


def _stepped(d: dose.Day, hour: float, steps: int = 20_000) -> tuple[float, float]:
    """The gut and the blood at ``hour``, by classical Runge–Kutta on the two
    equations themselves: ``dA/dt = −ka·A`` and ``dC/dt = ka·A/V − ke·C``, the
    cups put in as they are drunk."""
    ka, ke, water = d.absorb_per_h, dose.break_down_per_h(d), dose.water_l(d)
    cups = [h for h in dose.cup_hours(d) if h <= hour]
    gut, blood, now = 0.0, 0.0, 0.0

    def slopes(a: float, c: float) -> tuple[float, float]:
        return -ka * a, ka * a / water - ke * c

    for drunk in [*cups, hour]:
        dt = (drunk - now) / steps
        for _ in range(steps):
            a1, c1 = slopes(gut, blood)
            a2, c2 = slopes(gut + dt / 2 * a1, blood + dt / 2 * c1)
            a3, c3 = slopes(gut + dt / 2 * a2, blood + dt / 2 * c2)
            a4, c4 = slopes(gut + dt * a3, blood + dt * c3)
            gut += dt / 6 * (a1 + 2 * a2 + 2 * a3 + a4)
            blood += dt / 6 * (c1 + 2 * c2 + 2 * c3 + c4)
        now = drunk
        if drunk < hour:
            gut += dose.REACHES * d.mg
    return gut, blood


def test_the_cups_hold_what_efsas_table_gives():
    cups = {drink: EFSA_MG_PER_L[drink] * CUP_ML[drink] / 1000 for drink in EFSA_MG_PER_L}
    assert f"{cups['espresso']:.0f}" == "40" and f"{cups['black tea']:.0f}" == "44"
    assert cups["coffee"] == pytest.approx(PAGE.mg, abs=1.1)


def test_a_cup_of_90_mg_peaks_after_45_minutes_at_1_67_mg_a_litre():
    f = dose_figures(ONE_CUP)
    assert f"{dose.water_l(ONE_CUP):.2f}" == "46.97" and f"{dose.break_down_per_h(ONE_CUP):.4f}" == "0.1733"
    assert f"{60 * f.peak_h:.0f}" == "45" and f"{f.peak_mg_per_l:.2f}" == "1.67"
    assert f"{dose.REACHES * ONE_CUP.mg:.0f}" == "89"
    assert f"{dose.body_mg(ONE_CUP, ONE_CUP.first_h + f.peak_h):.0f}" == "81"
    # Nothing before the cup, and the level only rises up to the peak, then falls.
    assert dose.blood_mg_per_l(ONE_CUP, ONE_CUP.first_h) == 0.0
    rising = [dose.blood_mg_per_l(ONE_CUP, ONE_CUP.first_h + k * f.peak_h / 8) for k in range(9)]
    falling = [dose.blood_mg_per_l(ONE_CUP, ONE_CUP.first_h + f.peak_h + k) for k in range(8)]
    assert rising == sorted(rising) and falling == sorted(falling, reverse=True)


def test_the_peak_is_the_whole_cup_less_what_is_broken_down_by_then():
    ke, ka = dose.break_down_per_h(ONE_CUP), ONE_CUP.absorb_per_h
    top = math.log(ka / ke) / (ka - ke)
    assert dose.peak_after_cup(ONE_CUP) == pytest.approx(top, rel=1e-12)
    whole = dose.REACHES * ONE_CUP.mg / dose.water_l(ONE_CUP)
    assert dose_figures(ONE_CUP).peak_mg_per_l == pytest.approx(whole * math.exp(-ke * top), rel=1e-12)
    # A faster uptake brings the peak forward and lifts it, never past the whole cup.
    quick = dose_figures(replace(ONE_CUP, absorb_per_h=19.8))
    assert f"{60 * quick.peak_h:.0f}" == "14" and quick.peak_mg_per_l < whole
    assert quick.peak_mg_per_l > dose_figures(ONE_CUP).peak_mg_per_l


def test_three_cups_from_seven_leave_half_the_last_one_at_bedtime():
    f = dose_figures(PAGE)
    assert dose.cup_hours(PAGE) == (7.0, 13.0, 19.0)
    assert f"{f.peak_mg_per_l:.2f}" == "2.49" and f"{f.peak_at_h:.2f}" == "19.75"
    assert f"{f.bed_mg_per_l:.2f}" == "1.46" and f"{f.bed_mg:.0f}" == "68"
    assert f.last_share == 0.5 and PAGE.bed_h - PAGE.first_h - 2 * PAGE.every_h == PAGE.half_life_h
    # Every cup is still in there: the sum is more than the last cup alone.
    assert f.bed_mg > dose.body_mg(dose.Day(cups=1, first_h=19.0), PAGE.bed_h)
    assert f"{3 * PAGE.mg / PAGE.mass_kg:.1f}" == "3.9"


def test_the_body_falls_under_the_hundred_milligrams_that_cost_sleep_at_20_49():
    f = dose_figures(PAGE)
    assert dose.WAKEFUL_MG == 100.0 and f.quiet_h is not None
    assert f"{f.quiet_h:.2f}" == "20.82" and f"{60 * (f.quiet_h % 1):.0f}" == "49"
    assert dose.body_mg(PAGE, f.quiet_h) == pytest.approx(dose.WAKEFUL_MG, rel=1e-9)
    assert dose.body_mg(PAGE, 19.0) > dose.WAKEFUL_MG > dose.body_mg(PAGE, PAGE.bed_h)
    # Two small cups never reach it, and no cups at all leave nothing to fall.
    assert dose_figures(dose.Day(mg=20.0, cups=2)).quiet_h is None
    empty = dose_figures(dose.Day(cups=0))
    assert empty.quiet_h is None and empty.bed_mg == 0.0 and empty.last_share is None
    assert dose_figures(dose.Day(mg=0.0)).peak_mg_per_l == 0.0


def test_what_is_left_halves_with_every_half_life():
    shares = [2**-n for n in range(1, 7)]
    assert [f"{100 * s:.1f}" for s in shares] == ["50.0", "25.0", "12.5", "6.2", "3.1", "1.6"]
    body = [dose.body_mg(AFTERNOON, AFTERNOON.first_h + n * PAGE.half_life_h) for n in range(7)]
    # Once the cup is taken up, every half-life halves what is left, exactly.
    halvings = [b / a for a, b in itertools.pairwise(body[1:])]
    assert halvings == pytest.approx([0.5] * 5, rel=1e-8)
    for n, share in enumerate(shares, start=1):
        # The first four hours are the cup's own: it is counted in the body from
        # the hour it is drunk, but only flows in over the hour after.
        assert body[n] == pytest.approx(share * body[0] * PAGE.absorb_per_h / (PAGE.absorb_per_h - 0.1733), rel=2e-4)


def test_a_smoker_has_23_mg_left_at_bedtime_and_a_non_smoker_41():
    smoker = dose.body_mg(replace(AFTERNOON, half_life_h=SMOKER_H), AFTERNOON.bed_h)
    non_smoker = dose.body_mg(replace(AFTERNOON, half_life_h=NON_SMOKER_H), AFTERNOON.bed_h)
    assert f"{smoker:.0f}" == "23" and f"{non_smoker:.0f}" == "41"
    assert f"{dose.body_mg(AFTERNOON, AFTERNOON.bed_h):.0f}" == "28"
    assert smoker < non_smoker


def test_the_end_of_a_pregnancy_leaves_155_mg_at_bedtime_and_piles_up_by_31_percent():
    f = dose_figures(replace(PAGE, half_life_h=PREGNANT_H))
    assert f"{f.bed_mg:.0f}" == "155" and f"{100 * f.last_share:.0f}" == "79"
    assert f"{100 * (f.settled_bed_mg_per_l / f.bed_mg_per_l - 1):.0f}" == "31"
    # Four hours instead: the same day adds 1.6 % by the next bedtime.
    page = dose_figures(PAGE)
    assert f"{100 * (page.settled_bed_mg_per_l / page.bed_mg_per_l - 1):.1f}" == "1.6"
    # The day repeated is the first day's plus every day before it.
    assert dose.settled_mg_per_l(PAGE, PAGE.bed_h) > page.bed_mg_per_l
    piled = sum(dose.blood_mg_per_l(PAGE, PAGE.bed_h + k * dose.DAY_H) for k in range(3))
    assert dose.settled_mg_per_l(PAGE, PAGE.bed_h) == pytest.approx(piled, rel=1e-5)


def test_a_lighter_body_holds_the_same_cup_in_less_water():
    light = replace(ONE_CUP, mass_kg=50.0)
    assert f"{dose.water_l(light):.2f}" == "33.55"
    assert f"{dose_figures(light).peak_mg_per_l:.2f}" == "2.33"
    assert dose_figures(light).peak_h == dose_figures(ONE_CUP).peak_h
    # The body's milligrams do not care about the water, only the level does.
    assert dose.body_mg(light, 23.0) == pytest.approx(dose.body_mg(ONE_CUP, 23.0), rel=1e-12)


def test_eight_cups_of_400_mg_pile_up_through_the_day():
    many = dose.Day(cups=8, mg=400.0, first_h=7.0, every_h=2.0)
    levels = [dose.blood_mg_per_l(many, 7.0 + 2 * k) for k in range(8)]
    assert levels == sorted(levels) and f"{dose_figures(many).peak_mg_per_l:.1f}" == "24.3"
    # Beyond the hours the day is followed over, a late cup is simply not there yet.
    late = dose.Day(cups=8, mg=400.0, first_h=24.0, every_h=12.0, bed_h=30.0)
    assert dose.cup_hours(late)[-1] > dose.MOST_H and dose.body_mg(late, 23.0) == 0.0
    assert dose_figures(late).bed_mg > 0.0


def test_the_two_exponentials_agree_with_small_steps_of_the_equations():
    for d, hour in ((ONE_CUP, 9.0), (PAGE, 23.0), (replace(PAGE, half_life_h=1.5), 20.0)):
        gut, blood = _stepped(d, hour)
        assert dose.blood_mg_per_l(d, hour) == pytest.approx(blood, rel=1e-9)
        assert dose.body_mg(d, hour) == pytest.approx(gut + blood * dose.water_l(d), rel=1e-9)
    # Right after a cup almost everything is still in the gut.
    gut, blood = _stepped(PAGE, 7.05)
    assert gut > 0.7 * dose.REACHES * PAGE.mg and blood * dose.water_l(PAGE) < 0.3 * dose.REACHES * PAGE.mg


def test_the_engine_refuses_what_no_day_can_be():
    for bad, words in (
        ({"mass_kg": 0.0}, "30 to 200 kg"),
        ({"half_life_h": 20.0}, r"1\.5 to 16 h"),
        ({"volume_l_per_kg": 0.0}, r"0\.3 to 1\.2 L"),
        ({"absorb_per_h": 0.0}, r"0\.5 to 30"),
        ({"cups": -1}, "naught to 8 cups"),
        ({"first_h": 25.0}, "hour 0 to 24"),
        ({"every_h": 0.0}, r"0\.5 to 12 h apart"),
        ({"mg": 401.0}, "naught to 400 mg"),
        ({"bed_h": math.nan}, "hour 12 to 30"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **bad)
    for hour in (-1.0, dose.MOST_H + 1):
        with pytest.raises(ValueError, match="followed from hour 0"):
            dose.blood_mg_per_l(PAGE, hour)
    with pytest.raises(ValueError, match="followed from hour 0"):
        dose.body_mg(PAGE, math.inf)


def test_the_six_checks_hold():
    found = results("dose")
    assert [r.key for r in found] == ["plasma", "peak", "cmax", "bedtime", "smoker", "repeats"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, True, False, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("dose")}
    plasma = found["plasma"]
    assert plasma.expected == 6.0 and f"{plasma.measured:.2f}" == "2.49"
    assert f"{100 * plasma.deviation:.0f}" == "58" and f"{100 * plasma.tolerance:.0f}" == "67"
    peak = found["peak"]
    assert peak.expected == 1.25 and f"{60 * peak.measured:.0f}" == "45"
    assert f"{100 * peak.deviation:.0f}" == "40" and f"{100 * peak.tolerance:.0f}" == "60"
    assert f"{found['cmax'].expected:.2f}" == "1.67" and found["cmax"].deviation < 1e-12
    bedtime = found["bedtime"]
    assert f"{bedtime.expected:.1f}" == "26.5" and f"{bedtime.measured:.1f}" == "27.5"
    assert f"{100 * bedtime.deviation:.1f}" == "4.0"
    ka, ke = PAGE.absorb_per_h, dose.break_down_per_h(PAGE)
    assert f"{ka / (ka - ke):.3f}" == "1.040"
    smoker = found["smoker"]
    assert f"{smoker.expected:.3f}" == "0.561" and f"{100 * smoker.deviation:.1f}" == "1.9"
    assert f"{2 ** (-7 / SMOKER_H):.2f}" == "0.25" and f"{2 ** (-7 / NON_SMOKER_H):.2f}" == "0.45"
    assert f"{found['repeats'].expected:.3f}" == "1.308"
    assert [f"{r.setting['hour']:.2f}" for r in found.values()] == ["19.75", "7.75", "7.75", "23.00", "23.00", "23.00"]
