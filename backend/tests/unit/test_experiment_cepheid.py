"""The star that tells how far it is: the engine against the figures its page states.

δ Cephei: 5.37 days, as bright as 1950 suns, 867 light-years against 891 ± 37 by its
parallax; ℓ Carinae: 35.6 days, 12,200 suns, 1710 against 1620 ± 160; the first Cepheid of
Andromeda: 31.4 days, 10,800 suns, 2.79 million light-years with no dust, 2.48 with a
quarter magnitude of it, against 2.52 ± 0.14; taken for the other kind 1.40, half; Hubble's
900,000 of 1929 against 2.50 from today's 24.42; Leavitt's 25 stars and her 0.48; twice the
period, nearly twice the light and 1.4 times the way; 0.1 magnitudes, 4.7 %; the law's
scatter, 0.10 magnitudes and 4.5 %; the drawn curve; the refusals; and the checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import standard_candle as candle

pytestmark = pytest.mark.unit


def star(name: str, **values: float | str) -> candle.Setup:
    period, seen, dust, span = candle.STARS[name]
    out: dict[str, float | str] = {
        "period_d": period,
        "read_d": period,
        "seen_mag": seen,
        "dust_mag": dust,
        "range_mag": span,
    }
    return candle.Setup(**(out | values))  # type: ignore[arg-type]


@pytest.mark.parametrize(
    ("name", "days", "mag", "suns", "ly", "other", "error"),
    [("delta", "5.37", "-3.39", 1950, 867, 891, 37), ("carinae", "35.55", "-5.39", 12_200, 1710, 1620, 160)],
)
def test_two_stars_of_our_own_sky(name, days, mag, suns, ly, other, error):
    f = candle.figures(star(name))
    assert f"{candle.STARS[name][0]:.2f}" == days and f"{f.absolute_mag:.2f}" == mag
    assert float(f"{f.suns:.3g}") == suns and float(f"{f.distance_ly:.3g}") == ly
    seen, off = candle.OTHERWISE_LY[name]
    assert float(f"{seen:.3g}") == other and float(f"{off:.2g}") == error
    assert abs(f.distance_ly - seen) < off


def test_the_two_look_nearly_alike_and_one_is_six_times_as_bright_and_twice_as_far():
    delta, carinae = candle.figures(star("delta")), candle.figures(star("carinae"))
    assert abs(candle.STARS["delta"][1] - candle.STARS["carinae"][1]) < 0.25
    assert f"{carinae.suns / delta.suns:.1f}" == "6.3"
    assert f"{carinae.distance_ly / delta.distance_ly:.1f}" == "2.0"


def test_the_first_star_of_andromeda_is_2_79_million_light_years_off_if_there_is_no_dust():
    f = candle.figures(star("andromeda"))
    assert f"{f.distance_ly / 1e6:.2f}" == "2.79" and f"{f.absolute_mag:.2f}" == "-5.26"
    assert float(f"{f.suns:.3g}") == 10_800 and f"{f.modulus:.2f}" == "24.66"
    assert f"{f.milky_ways:.0f}" == "32"
    assert f"{f.spread_ly / 1e6:.2f}" == "0.13"
    dusty = candle.figures(star("andromeda", dust_mag=0.25))
    assert f"{dusty.distance_ly / 1e6:.2f}" == "2.48"
    seen, off = candle.OTHERWISE_LY["andromeda"]
    assert (seen, off) == (2.52e6, 0.14e6)
    # Without dust the page is outside the pair's error, with a quarter magnitude inside it.
    assert f.distance_ly - seen > off > abs(dusty.distance_ly - seen)


def test_taken_for_the_second_kind_it_is_only_half_as_far():
    one, two = candle.figures(star("andromeda")), candle.figures(star("andromeda", kind="second"))
    assert f"{two.distance_ly / 1e6:.2f}" == "1.40" and f"{one.distance_ly / two.distance_ly:.3f}" == "1.995"
    assert f"{one.suns / two.suns:.1f}" == "4.0"


def test_hubble_had_900_000_light_years_a_good_third_of_today_s():
    hubble, today = candle.distance_pc(22.2) * candle.PC_LY, candle.distance_pc(24.42) * candle.PC_LY
    assert f"{hubble / 1000:.0f}" == "898" and f"{today / 1e6:.2f}" == "2.50"
    assert f"{candle.distance_pc(24.42) / 1000:.0f}" == "766"
    # Ten times the width measured today; in 1929 the Milky Way was held to be far wider.
    assert f"{today / hubble:.1f}" == "2.8" and hubble / candle.MILKY_WAY_LY > 10
    # Of the 2.2 magnitudes between them the two kinds explain 1.5.
    assert f"{24.42 - 22.2:.1f}" == "2.2" and candle.KINDS["second"] == 1.5


def test_leavitt_s_lines_come_out_of_her_table_again():
    assert len(candle.LEAVITT) == 25
    assert (candle.LEAVITT[0][0], candle.LEAVITT[-1][0]) == (1.25336, 127.0)
    assert [row[0] for row in candle.LEAVITT] == sorted(row[0] for row in candle.LEAVITT)
    bright, faint = candle.leavitt_line(1), candle.leavitt_line(2)
    assert f"{bright[1]:.2f}" == "-2.02" and f"{faint[1]:.2f}" == "-2.05"
    assert [f"{-1 / line[1]:.2f}" for line in (bright, faint)] == ["0.50", "0.49"]
    assert [f"{-1 / line[1]:.3f}" for line in (bright, faint)] == ["0.496", "0.488"]
    # Her own average range, "about 1.2 magnitudes".
    assert f"{sum(row[2] - row[1] for row in candle.LEAVITT) / 25:.1f}" == "1.2"


def test_least_squares_leaves_no_better_line():
    def misfit(at_one: float, slope: float) -> float:
        return sum((row[1] - at_one - slope * math.log10(row[0])) ** 2 for row in candle.LEAVITT)

    at_one, slope = candle.leavitt_line(1)
    best = misfit(at_one, slope)
    for change in (-0.01, 0.01):
        assert misfit(at_one + change, slope) > best and misfit(at_one, slope + change) > best


def test_the_ten_stars_scatter_by_a_tenth_of_a_magnitude():
    assert len(candle.CALIBRATORS) == 10
    assert f"{candle.scatter_mag():.2f}" == "0.10"
    assert f"{100 * (10 ** (candle.scatter_mag() / 5) - 1):.1f}" == "4.5"


def test_what_a_period_and_a_magnitude_are_worth():
    ten, twenty = candle.absolute_mag(10), candle.absolute_mag(20)
    assert ten == candle.AT_TEN_DAYS
    assert f"{10 ** ((ten - twenty) / 2.5):.2f}" == "1.96" and f"{10 ** ((ten - twenty) / 5):.2f}" == "1.40"
    assert f"{100 * (10**0.02 - 1):.1f}" == "4.7"
    assert candle.distance_pc(0) == 10 and candle.distance_pc(5) == pytest.approx(100, rel=1e-12)
    assert f"{candle.PC_LY:.2f}" == "3.26"


def test_the_span_is_right_from_crest_to_crest_and_told_when_it_holds_two():
    assert candle.figures(candle.Setup()).fits == "off"
    assert candle.figures(star("andromeda", read_d=31.0)).fits == "next"
    assert candle.figures(star("andromeda", read_d=62.8)).fits == "two"
    assert candle.figures(star("andromeda", read_d=33.0)).fits == "off"


def test_the_drawn_light_falls_slower_than_it_rises_and_the_star_grows_fastest_at_the_crest():
    s = star("delta")
    crest = candle.CREST * s.period_d
    foot = crest + candle.FALL * s.period_d
    assert candle.brightness(s, crest) == pytest.approx(3.960 - 0.445, abs=1e-12)
    assert candle.brightness(s, foot) == pytest.approx(3.960 + 0.445, abs=1e-12)
    assert candle.brightness(s, crest + s.period_d) == pytest.approx(candle.brightness(s, crest), abs=1e-9)
    steps = [candle.brightness(s, crest + k * s.period_d / 1000) for k in range(1000)]
    assert sum(steps) / 1000 == pytest.approx(s.seen_mag, abs=1e-3)
    sizes = [candle.size(s, k * s.period_d / 1000) for k in range(1000)]
    assert max(sizes) - min(sizes) == pytest.approx(0.1, abs=1e-6)
    growth = [
        candle.size(s, k * s.period_d / 1000 + 0.001) - candle.size(s, k * s.period_d / 1000) for k in range(1000)
    ]
    assert abs(growth.index(max(growth)) - 250) <= 1
    f = candle.figures(star("delta", day=crest))
    assert f.now_mag == candle.brightness(s, crest) and f.size == pytest.approx(1, abs=1e-9)


@pytest.mark.parametrize(
    ("values", "words"),
    [
        ({"period_d": 0.5}, "a period is"),
        ({"read_d": 131.0}, "a period is"),
        ({"read_d": math.nan}, "a period is"),
        ({"seen_mag": 31.0}, "a star is seen"),
        ({"range_mag": -0.1}, "the light swings"),
        ({"dust_mag": 3.1}, "the dust takes"),
        ({"kind": "third"}, "the kind is"),
        ({"day": -1.0}, "the day is"),
    ],
)
def test_it_refuses_what_is_no_star(values, words):
    with pytest.raises(ValueError, match=words):
        candle.Setup(**values)


def test_the_six_checks_hold_and_come_out_as_their_words_say():
    rows = {r.key: r for r in results("cepheid")}
    assert list(rows) == ["law", "parallax", "andromeda", "hubble", "leavitt", "kinds"]
    for row in rows.values():
        assert row.deviation <= row.tolerance, row.key
    assert f"{rows['law'].expected:.4f}" == "-3.3931"
    assert (f"{rows['parallax'].expected:.1f}", f"{rows['parallax'].measured:.1f}") == ("273.2", "265.8")
    assert f"{rows['andromeda'].measured:.2f}" == "2.79" and f"{rows['andromeda'].deviation:.2f}" == "0.11"
    assert f"{rows['hubble'].measured:.0f}" == "275423" and f"{rows['leavitt'].measured:.3f}" == "0.492"
    assert f"{rows['kinds'].measured:.3f}" == "1.995"
    assert [r.key for r in rows.values() if r.derived] == ["kinds"]
    assert f"{rows['hubble'].setting['seen_mag']:.2f}" == "16.94"
