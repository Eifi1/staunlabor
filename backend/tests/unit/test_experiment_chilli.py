"""Chilli opens the heat sensor (the page ``chilli``): the figures its texts state, the shares against the paper's two rates, the
points read off its figures, the refusals and the check cases."""

import math

import pytest

from staunlabor.domain.checks.chilli import _SHIFT_100, _SHIFT_ERROR, CASES, _open_to_closed
from staunlabor.domain.experiments import chilli_heat as engine
from staunlabor.domain.experiments.chilli_heat import Mouth, figures

PAGE = figures(Mouth())
BARE = figures(Mouth(capsaicin_nm=0))
#: Figure 3e of the paper, read off: °C, the voltage at which half stand open, mV.
POINTS = {19: 152, 22: 118, 25: 79, 30: 37, 35: 6, 40: -46, 45: -53}
GRID = [(t, c, v) for t in (17.0, 31.0, 37.0, 45.0) for c in (0.0, 1.0, 28.5, 100.0) for v in (-100.0, -60.0, 0.0)]


def percent(share: float) -> int:
    return round(100 * share)


def test_a_little_chilli_at_37_degrees_opens_as_many_as_43_without() -> None:
    assert round(PAGE.like_c, 2) == 42.96
    assert (percent(PAGE.open), percent(PAGE.open_without)) == (49, 20)
    assert round(figures(Mouth(capsaicin_nm=28.5)).like_c) == 49


def test_that_temperature_hangs_hardly_on_the_voltage_but_the_shares_do() -> None:
    likes = [figures(Mouth(voltage_mv=v)).like_c for v in (-100, -60, 0)]
    assert max(likes) - min(likes) < 0.25
    low = [figures(Mouth(t, 0, -100)).open for t in (37, 43)]
    assert [percent(share) for share in low] == [8, 26]
    assert percent(figures(Mouth(43, 0)).open) == 50
    assert round(figures(Mouth(37, 0, -100)).half_c) == 48


def test_half_stand_open_at_43_degrees_without_chilli() -> None:
    assert round(BARE.half_c, 1) == 43.1
    assert engine.open_share(BARE.half_c, -60, 0) == pytest.approx(0.5)


def test_cooling_to_31_degrees_undoes_the_chilli_while_it_lasts() -> None:
    assert round(PAGE.cool_c, 2) == 31.16
    assert engine.open_share(PAGE.cool_c, -60, 10) == pytest.approx(BARE.open)
    assert figures(Mouth(temperature_c=31)).open < BARE.open
    assert percent(figures(Mouth(temperature_c=20)).open) == 1


def test_the_model_misses_the_seven_measured_points_by_at_most_25_mv_or_3_degrees() -> None:
    misses = [abs(figures(Mouth(t, 0)).middle_mv - volt) for t, volt in POINTS.items()]
    assert len(misses) == 7
    assert 23 < max(misses) < 25
    per_degree = (figures(Mouth(37, 0)).middle_mv - figures(Mouth(43, 0)).middle_mv) / 6
    assert round(25 / per_degree) == 3
    assert round(figures(Mouth(25, 0)).middle_mv - POINTS[25]) == 19


def test_the_shape_of_the_shift_added_here_meets_the_paper_at_100_but_falls_short_at_1() -> None:
    assert (engine.SHIFT_MV, engine.HALF_NM) == (200, 28.5)
    assert engine.shift_mv(28.5) == 100
    assert round(engine.shift_mv(100)) == 156
    assert abs(engine.shift_mv(100) - _SHIFT_100) < _SHIFT_ERROR
    assert round(engine.shift_mv(1)) == 7


def test_the_shares_are_the_balance_of_the_papers_two_rates() -> None:
    for t, c, v in GRID:
        ratio = _open_to_closed(t, (v + engine.shift_mv(c)) / 1000)
        assert figures(Mouth(t, c, v)).open == pytest.approx(ratio / (1 + ratio), rel=1e-9)


def test_every_derived_temperature_gives_the_share_it_promises() -> None:
    for t, c, v in GRID:
        now = figures(Mouth(t, c, v))
        assert engine.open_share(now.like_c, v, 0) == pytest.approx(now.open, rel=1e-9)
        assert engine.open_share(now.cool_c, v, c) == pytest.approx(now.open_mouth, rel=1e-9)
        assert engine.open_share(now.half_c, v, c) == pytest.approx(0.5)
        assert engine.open_share(t, now.middle_mv, c) == pytest.approx(0.5)
        # The thermometer on the page ends at 65 °C.
        assert t <= now.like_c < 65


def test_the_numbers_in_the_formulas_as_the_page_prints_them() -> None:
    assert round(math.log(engine.A_OPEN / engine.B_CLOSE), 1) == 71.9
    assert engine.E_OPEN - engine.E_CLOSE == 184_800
    assert (engine.Z, engine.GAS, engine.FARADAY) == (0.71, 8.31, 96_500)
    ratio = (PAGE.like_c + 273.15) / 310.15
    assert round(100 * (ratio - 1), 1) == 1.9
    assert (round(37 + 273.15), round(PAGE.like_c + 273.15)) == (310, 316)


def test_ten_nanomoles_are_three_millionths_of_a_gram_and_a_gram_needs_16_tonnes_to_go_unnoticed() -> None:
    # Capsaicin: 305.4 g/mol; 16 million Scoville units (both Wikipedia, "Capsaicin").
    assert round(10e-9 * 305.4 * 1e6) == 3
    assert 1 * 16_000_000 / 1e6 == 16


@pytest.mark.parametrize(
    "change",
    [
        {"temperature_c": 16.9},
        {"temperature_c": 46},
        {"capsaicin_nm": -1},
        {"capsaicin_nm": 101},
        {"voltage_mv": -101},
        {"voltage_mv": 1},
        {"voltage_mv": math.nan},
    ],
)
def test_it_refuses_mouths_beyond_the_sliders(change: dict[str, float]) -> None:
    with pytest.raises(ValueError, match="must be"):
        Mouth(**change)


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case) -> None:
    expected = case.expected()
    assert abs(case.measured() - expected) <= case.tolerance * abs(expected)


def test_the_checks_values_as_the_docs_state_them() -> None:
    values = {case.key: case.measured() for case in CASES}
    assert [round(values[key], 1) for key in ("middle", "shift", "threshold")] == [123.7, 155.6, 43.1]
    assert round(values["steep"], 2) == 11.25
    assert round(14.8 / 1.35, 2) == 10.96
