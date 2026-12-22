"""How old the man from the ice is (the page ``carbon``): every figure its page states,
the counts from a seed, the error against many measurements, and the calendar years."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.experiments import radiocarbon as rc
from staunlabor.domain.experiments.radiocarbon_curve import CURVE_AGES, CURVE_FROM, CURVE_STEP

ICEMAN = rc.Sample()
COAL = rc.Sample(dead=True)


def _dated(s: rc.Sample, m: rc.Method, steps: int, seed: int = rc.START_SEED) -> rc.Dated:
    r = rc.run(s, m, seed)
    return rc.measure(s, m, r.counts[steps], r.blanks[steps], steps)


def test_the_clock_halves_every_5700_years() -> None:
    left = [0.5 ** (t / rc.HALF_LIFE) for t in (5700, 11_400, 17_100, 57_000)]
    assert left == pytest.approx([1 / 2, 1 / 4, 1 / 8, 1 / 1024])


def test_a_conventional_age_goes_by_libbys_half_life() -> None:
    assert pytest.approx(5568 / math.log(2), abs=0.5) == rc.LIBBY_MEAN_LIFE
    assert 100 * rc.share_at(rc.ICEMAN_AGE) == pytest.approx(56.8, abs=0.05)
    assert rc.age_of(rc.share_at(1234.5)) == pytest.approx(1234.5)
    # With the half-life measured since, the same share makes 4660 years, not 5300.
    today = -rc.HALF_LIFE / math.log(2) * math.log(rc.share_at(rc.ICEMAN_AGE))
    assert today == pytest.approx(4660, abs=5)


def test_a_gram_of_fresh_carbon() -> None:
    assert pytest.approx(13.6, abs=0.05) == rc.MODERN_PER_MIN
    assert rc.atoms_in(1, 1) == pytest.approx(59e9, rel=0.01)
    carbon = 6.02214076e23 / 12.011
    assert carbon / rc.atoms_in(1, 1) == pytest.approx(850e9, rel=0.01)


def test_two_milligrams_of_the_iceman_decay_22_times_a_day() -> None:
    a_day = 0.002 * rc.MODERN_PER_MIN * rc.share_at(rc.ICEMAN_AGE) * 24 * 60
    assert a_day == pytest.approx(22, abs=0.5)
    # And still hold 67 million atoms.
    assert rc.atoms_in(0.002, rc.share_at(rc.ICEMAN_AGE)) == pytest.approx(67e6, rel=0.01)


def test_the_accelerator_counts_what_a_counter_would_wait_for() -> None:
    counted = rc.ATOMS.fresh_per_min * rc.ATOMS.step_min * rc.STEPS
    assert rc.ATOMS.step_min * rc.STEPS == pytest.approx(48)
    assert counted == pytest.approx(224_000, rel=0.002)
    assert rc.atoms_in(0.001, 1) == pytest.approx(59e6, rel=0.01)
    assert 100 * counted / rc.atoms_in(0.001, 1) == pytest.approx(0.4, abs=0.03)
    # In those 48 minutes not one of the milligram's atoms is due to decay.
    assert pytest.approx(0.65, abs=0.01) == 0.001 * rc.MODERN_PER_MIN * 48


def test_the_counter_is_zagrebs_and_misses_a_sixth_of_the_decays() -> None:
    assert rc.DECAYS.fresh_per_min * 4.5 == pytest.approx(50.30)
    assert rc.DECAYS.fresh_per_min / rc.MODERN_PER_MIN == pytest.approx(0.824, abs=0.001)
    assert rc.DECAYS.step_min * rc.STEPS == 5 * 24 * 60


def test_ten_thousand_counts_are_one_per_cent_and_eighty_years() -> None:
    assert rc.LIBBY_MEAN_LIFE / math.sqrt(10_000) == pytest.approx(80, abs=0.5)
    # Four times the counts halve the error.
    assert math.sqrt(40_000) / 40_000 == pytest.approx(math.sqrt(10_000) / 10_000 / 2)


def test_the_page_dates_the_iceman_by_either_way() -> None:
    decays, atoms = _dated(ICEMAN, rc.DECAYS, rc.STEPS), _dated(ICEMAN, rc.ATOMS, rc.STEPS)
    assert (decays.kind, atoms.kind) == ("age", "age")
    assert decays.age_error == pytest.approx(18, abs=0.5)
    assert atoms.age_error == pytest.approx(23, abs=0.5)
    for one in (decays, atoms):
        assert abs(one.age - rc.ICEMAN_AGE) < 2 * one.age_error
    # Twenty hours of decays already do for some 45 years.
    assert _dated(ICEMAN, rc.DECAYS, 40).age_error == pytest.approx(45, abs=0.5)


def test_the_error_is_what_many_measurements_scatter_by() -> None:
    dated = [_dated(ICEMAN, rc.ATOMS, 40, seed) for seed in range(300)]
    mean = sum(d.age for d in dated) / len(dated)
    spread = math.sqrt(sum((d.age - mean) ** 2 for d in dated) / (len(dated) - 1))
    assert mean == pytest.approx(rc.ICEMAN_AGE, abs=15)
    assert spread == pytest.approx(dated[0].age_error, rel=0.12)
    # Two of three hit the true age within their own error.
    hits = sum(abs(d.age - rc.ICEMAN_AGE) <= d.age_error for d in dated) / len(dated)
    assert hits == pytest.approx(0.68, abs=0.07)


@pytest.mark.parametrize("mean", [0.3, 1.7, 26.1, 200.0, 45_000.0])
def test_the_counts_are_poissons(mean: float) -> None:
    drawn = [rc._poisson(mean, 7, k) for k in range(4000)]
    average = sum(drawn) / len(drawn)
    variance = sum((x - average) ** 2 for x in drawn) / len(drawn)
    assert average == pytest.approx(mean, abs=4 * math.sqrt(mean / 4000))
    assert variance == pytest.approx(mean, rel=0.12)


def test_the_oldest_ages() -> None:
    assert rc.oldest(COAL, rc.DECAYS, 40) == pytest.approx(52_160, abs=5)
    assert rc.oldest(COAL, rc.DECAYS) == pytest.approx(59_400, abs=50)
    assert rc.oldest(COAL, rc.ATOMS) == pytest.approx(51_000, rel=0.01)
    # A thousandth of a gram in the counter: nothing old can be dated.
    assert rc.oldest(rc.Sample(grams=0.001), rc.DECAYS, 1) == 0


def test_coal_is_only_older_than() -> None:
    for m in rc.METHODS.values():
        d = _dated(COAL, m, rc.STEPS)
        assert d.kind == "older"
        assert 50_000 < d.age < 60_000


def test_one_per_cent_of_fresh_carbon() -> None:
    def too_young(age: float) -> float:
        return age - rc.age_of(rc.share_in(rc.Sample(age=age, fresh_percent=1)))

    assert too_young(rc.ICEMAN_AGE) == pytest.approx(61, abs=1)
    assert too_young(34_000) == pytest.approx(4200, abs=50)
    assert rc.age_of(rc.share_in(rc.Sample(dead=True, fresh_percent=1))) == pytest.approx(37_000, abs=50)


def test_nothing_and_modern() -> None:
    fresh = rc.Sample(age=0)
    assert _dated(fresh, rc.ATOMS, rc.STEPS).kind == "modern"
    thin = rc.Sample(grams=0.001)
    assert rc.measure(thin, rc.DECAYS, 0, 0, 1).kind == "nothing"
    # Nothing counted is not nothing there.
    assert rc.measure(ICEMAN, rc.DECAYS, 0, 0, 1).share_error > 0


def test_the_calendar_gives_the_iceman_three_stretches() -> None:
    found = rc.calibrate(rc.ICEMAN_AGE, rc.ICEMAN_ERROR)
    assert found is not None
    assert sum(found.weights) == pytest.approx(1)
    assert rc.year_bc(found.spans[0].earliest) == 3361
    assert rc.year_bc(found.spans[-1].latest) == 3111
    # In 2026 that is 5136 to 5386 years ago.
    ago = [span + 2026 - 1950 for span in (found.spans[-1].latest, found.spans[0].earliest)]
    assert ago == [5136, 5386]
    early = found.spans[0].weight
    late = found.spans[-1].weight
    assert rc.year_bc(found.spans[0].latest) == 3321
    assert rc.year_bc(found.spans[-1].earliest) == 3241
    assert 100 * early == pytest.approx(36, abs=0.5)
    assert 100 * late == pytest.approx(57, abs=0.5)
    assert sum(s.weight for s in found.spans) == pytest.approx(rc.CERTAIN, abs=0.01)


def test_the_clock_is_seven_hundred_years_slow_for_the_iceman() -> None:
    found = rc.calibrate(rc.ICEMAN_AGE, rc.ICEMAN_ERROR)
    assert found is not None
    assert found.mean - rc.ICEMAN_AGE == pytest.approx(645, abs=3)
    gaps = [s - rc.ICEMAN_AGE for s in (found.spans[-1].latest, found.spans[0].earliest)]
    assert gaps == [510, 760]


def _air_percent(calendar_age: float, age: float) -> float:
    """``e^(T/8267 − t/8033) − 1``: how much more carbon-14 than the standard's the air held when
    wood of the calendar age ``T`` that shows the age ``t`` grew, per cent. The 8267 years are
    the mean life of the 5730 years reports of the air's carbon-14 are reckoned with."""
    return 100 * (math.exp(calendar_age / 8267 - age / rc.LIBBY_MEAN_LIFE) - 1)


def test_the_air_held_five_to_eight_per_cent_more() -> None:
    found = rc.calibrate(rc.ICEMAN_AGE, rc.ICEMAN_ERROR)
    assert found is not None
    years = range(found.spans[-1].latest, found.spans[0].earliest + 1, CURVE_STEP)
    more = [_air_percent(t, CURVE_AGES[(t - CURVE_FROM) // CURVE_STEP]) for t in years]
    assert 5 < min(more) < 6
    assert 8 < max(more) < 8.5
    # The file's own column, Δ14C, at 5200 years before 1950: 76.1 ‰.
    assert _air_percent(5200, 4464) == pytest.approx(7.61, abs=0.01)


def test_a_wide_error_still_names_years_and_a_far_age_none() -> None:
    wide = rc.calibrate(4550, 200)
    assert wide is not None
    assert wide.spans[0].earliest - wide.spans[-1].latest > 1000
    assert rc.calibrate(4550, 300) is None
    assert rc.calibrate(20_000, 50) is None


def test_the_curve_has_every_tenth_year() -> None:
    assert len(CURVE_AGES) == 221
    assert CURVE_FROM + CURVE_STEP * 220 == 6400
    assert CURVE_AGES[(5310 - CURVE_FROM) // CURVE_STEP] == 4577


@pytest.mark.parametrize(
    "bad",
    [
        lambda: rc.Sample(age=-1),
        lambda: rc.Sample(age=60_001),
        lambda: rc.Sample(grams=0),
        lambda: rc.Sample(fresh_percent=51),
        lambda: rc.share_at(-1),
        lambda: rc.age_of(0),
        lambda: rc.run(ICEMAN, rc.DECAYS, -1),
        lambda: rc.run(ICEMAN, rc.DECAYS, True),
        lambda: rc.oldest(ICEMAN, rc.DECAYS, 0),
        lambda: rc.measure(ICEMAN, rc.DECAYS, 1, 1, 241),
        lambda: rc.calibrate(4550, -1),
    ],
)
def test_what_it_refuses(bad) -> None:  # type: ignore[no-untyped-def]
    with pytest.raises(ValueError):
        bad()
