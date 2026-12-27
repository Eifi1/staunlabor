"""Sauerkraut (the page ``sauerkraut``): the figures its texts state, the model against the measured barrel, the pH's own equation, the
refusals and the check cases."""

import math
from functools import cache

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import sauerkraut as checks
from staunlabor.domain.experiments import lactic_ferment as engine
from staunlabor.domain.experiments.lactic_ferment import Crock, Moment, Stop, stop

PAGE = Crock()
#: The barrel of Wolkers-Rooijackers et al. (2013), table 3, treatment A: day, pH, lactic acid in g/L.
BARREL = ((2, 4.5, 5.2), (4, 4.1, 8.6), (9, 3.9, 7.4), (37, 3.6, 9.4))


@cache
def course(crock: Crock) -> tuple[Moment, ...]:
    return engine.course(crock)


def at(crock: Crock, day: float) -> Moment:
    return course(crock)[round(48 * day)]


def ends(crock: Crock) -> Stop:
    found = stop(crock)
    assert found is not None
    return found


def test_the_page_starts_at_eighteen_degrees_with_two_per_cent_of_salt() -> None:
    assert (PAGE.temp_c, PAGE.salt_pct, PAGE.start_log, PAGE.lactic) == (18, 2, 5, True)
    fresh = at(PAGE, 0)
    assert (fresh.ph, fresh.acid_g_l, fresh.others_doubled) == (pytest.approx(6, abs=1e-9), 0, 0)
    assert (round(fresh.early_ml), round(fresh.late_ml)) == (100_000, 1000)
    # All three kinds double several times a day while nothing is sour.
    assert [round(v, 1) for v in (fresh.early_a_day, fresh.late_a_day, fresh.others_a_day)] == [13.6, 8.0, 15.6]


def test_the_others_stop_after_twenty_nine_hours_at_ph_4_4() -> None:
    found = ends(PAGE)
    assert round(24 * found.day) == 29
    assert round(found.day, 1) == 1.2
    assert round(found.ph, 1) == 4.4
    assert round(found.acid_g_l, 1) == 4.5
    assert round(found.doubled, 1) == 16.7
    assert at(PAGE, 1.25).others_a_day == 0
    assert at(PAGE, 1).others_a_day > 0


def test_then_the_early_ones_stop_and_the_late_ones_last() -> None:
    assert at(PAGE, 2).early_a_day < 0.05
    assert at(PAGE, 2).late_a_day > 1
    # The late ones pass from under a million to over a hundred million between the first day and the ninth.
    assert at(PAGE, 1).late_ml < 1e6 < 1e8 < at(PAGE, 9).late_ml
    end = at(PAGE, 14)
    assert (round(end.ph, 1), round(end.acid_g_l, 1)) == (4.0, 7.7)
    assert end.late_a_day < 0.05


@pytest.mark.parametrize(("temp_c", "hours", "doubled"), [(8, 104, 4.8), (18, 29, 16.7), (28, 14, 22.7)])
def test_the_cooler_the_later_the_stop_and_the_fewer_doublings_before_it(
    temp_c: float, hours: int, doubled: float
) -> None:
    found = ends(Crock(temp_c))
    assert (round(24 * found.day), round(found.doubled, 1)) == (hours, doubled)


def test_the_coolest_crock_stops_the_others_after_four_days_and_a_third() -> None:
    assert round(ends(Crock(8)).day, 1) == 4.3


def test_at_every_setting_warmth_hastens_the_stop_and_costs_doublings() -> None:
    for salt, start in ((0, 4), (2, 5), (5, 6)):
        found = [ends(Crock(t, salt, start)) for t in (8, 13, 18, 23, 28)]
        assert [f.day for f in found] == sorted((f.day for f in found), reverse=True)
        assert [f.doubled for f in found] == sorted(f.doubled for f in found)
        assert all(0 < f.day < 14 for f in found)


def test_salt_alone_stops_nobody() -> None:
    for salt, hours in ((2, 1.5), (5, 2.4)):
        crock = Crock(18, salt, lactic=False)
        assert stop(crock) is None
        assert round(24 / at(crock, 14).others_a_day, 1) == hours
        assert at(crock, 14).ph == pytest.approx(6, abs=1e-9)
        assert (at(crock, 14).early_ml, at(crock, 14).early_a_day) == (0, 0)
    # Even at the coolest and the saltiest they go on.
    assert at(Crock(8, 5, lactic=False), 14).others_a_day > 0


def test_with_lactic_bacteria_salt_changes_little() -> None:
    none, much = ends(Crock(18, 0)), ends(Crock(18, 5))
    assert (round(none.doubled, 1), round(much.doubled, 1)) == (17.1, 15.5)
    assert (round(24 * none.day), round(24 * much.day)) == (24, 42)


def test_the_acid_at_the_stop_is_the_same_everywhere() -> None:
    for crock in (Crock(8, 5, 4), Crock(28, 0, 6), Crock(12, 1.5)):
        assert ends(crock).ph == pytest.approx(4.426, abs=1e-3)
        assert ends(crock).acid_g_l == pytest.approx(4.509, abs=2e-3)


def test_more_lactic_bacteria_at_the_start_leave_the_others_less_time() -> None:
    found = [ends(Crock(start_log=log)) for log in (4, 5, 6)]
    assert [round(f.doubled, 1) for f in found] == [20.5, 16.7, 12.9]


def test_the_barrel_measured_is_sourer_than_the_model_in_the_end() -> None:
    cellar = Crock(12, 1.5)
    assert [round(at(cellar, day).ph, 1) for day in (2, 4, 9)] == [4.7, 4.2, 4.2]
    assert [ph for _, ph, _ in BARREL] == [4.5, 4.1, 3.9, 3.6]
    # After two days its undissociated acid had just come to the others' limit.
    free = 1000 * BARREL[0][2] / engine.LACTIC_G_MOL / (1 + 10 ** (BARREL[0][1] - engine.PK))
    assert round(free) == round(engine.OTHERS_ACID_MM) == 11


def test_the_buffer_is_the_mean_of_the_barrels_four_readings() -> None:
    buffers = [
        1000 * acid / engine.LACTIC_G_MOL / (1 + 10 ** (engine.PK - ph)) / (engine.FRESH_PH - ph)
        for _, ph, acid in BARREL
    ]
    assert (round(min(buffers)), round(max(buffers))) == (15, 32)
    assert round(sum(buffers) / 4) == engine.BUFFER_MM


def test_the_ph_solves_its_equation() -> None:
    for moment in course(PAGE)[::40]:
        acid = 1000 * moment.acid_g_l / engine.LACTIC_G_MOL
        taken = engine.BUFFER_MM * (engine.FRESH_PH - moment.ph)
        assert acid - moment.undissociated_mm == pytest.approx(taken, abs=1e-9)


def test_the_acid_comes_from_the_cells_that_have_grown() -> None:
    now, fresh = at(PAGE, 9), at(PAGE, 0)
    grown = 2.71e-9 * (now.early_ml - fresh.early_ml) + 8.5e-9 * (now.late_ml - fresh.late_ml)
    assert now.acid_g_l == pytest.approx(grown, rel=1e-9)


def test_the_late_ones_pace_by_the_ph_is_the_sources() -> None:
    # "0.41 … at pH 5.0 for L. plantarum" (de J. C. Munanga et al., section 3.1).
    assert engine._late_ph(5.0) == pytest.approx(0.41, abs=0.005)


def test_the_water_activity_meets_pressers_mixtures() -> None:
    for salt, water in ((2, 0.985), (3.5, 0.975), (5.25, 0.965), (7, 0.955)):
        assert pytest.approx(water, abs=1.1e-3) == engine.WATER - engine.WATER_PER_PCT * salt


def test_a_finer_step_changes_nothing_to_be_seen(monkeypatch: pytest.MonkeyPatch) -> None:
    coarse = ends(PAGE)
    monkeypatch.setattr(engine, "STEP_H", 0.125)
    fine = ends(PAGE)
    assert fine.day == pytest.approx(coarse.day, abs=2e-3)
    assert fine.doubled == pytest.approx(coarse.doubled, abs=2e-3)


def test_what_other_people_counted_in_real_sauerkraut() -> None:
    # The barrel's Enterobacteriaceae, log10 per gram (table 1): 3.7 on day 2, 3.4 on day 4, under 3.3 from day 9.
    assert (round(10**3.7, -3), round(10**3.3, -3)) == (5000, 2000)
    # The factory's tank (Plengvidhya et al., 2007): 68.8 % of 93 isolates were L. plantarum on day 7, none of 95 on day 1.
    assert round(0.688 * 93) == 64


def test_what_the_pages_hints_say_of_warmth_and_salt() -> None:
    def gain(before: Crock, after: Crock) -> list[float]:
        old, new = at(before, 0), at(after, 0)
        return [getattr(new, name) / getattr(old, name) for name in ("others_a_day", "early_a_day", "late_a_day")]

    others, early, late = gain(Crock(8), Crock(28))
    assert others > late > early > 1
    # Five per cent of salt leaves each kind a half to six tenths of its pace.
    assert all(0.5 < left < 0.6 for left in gain(Crock(salt_pct=0), Crock(salt_pct=5)))


def test_the_formulas_on_the_page_give_the_checks_figures() -> None:
    pace = 0.00235 * (0.976 - 0.926) * (6 - 4.23) * (9.53 - 6) * (10 + 3.32) ** 2
    assert round(pace, 3) == 0.130
    assert round(24 * pace / math.log(2), 2) == 4.51
    for free, ph, apart, grams in ((10.7, 4.43, 39.4, 4.51), (35.59, 4.01, 49.8, 7.70)):
        taken = 25 * (6 - (4.4257 if free < 20 else 4.0063))
        assert (round(6 - taken / 25, 2), round(taken, 1)) == (ph, apart)
        assert round((free + taken) * 0.09008, 2) == grams


def test_what_the_engine_refuses() -> None:
    for name, value in (("temp_c", 7.9), ("salt_pct", 5.1), ("start_log", math.nan)):
        with pytest.raises(ValueError, match=name):
            Crock(**{name: value})


def test_the_check_cases_hold() -> None:
    checked = {r.key: r for r in results("sauerkraut")}
    assert list(checked) == [case.key for case in checks.CASES]
    assert all(r.deviation <= r.tolerance for r in checked.values())
    assert checked["double"].measured == pytest.approx(121, abs=0.05)
    assert checked["barrel2"].measured == pytest.approx(4.72, abs=0.005)
    assert checked["barrel4"].measured == pytest.approx(4.23, abs=0.005)
    assert checked["early"].expected == pytest.approx(4.51, abs=0.005)
    assert checked["stop"].expected == pytest.approx(4.51, abs=0.005)
    assert checked["end"].expected == pytest.approx(7.70, abs=0.005)
