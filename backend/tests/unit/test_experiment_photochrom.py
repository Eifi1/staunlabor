"""Glasses that darken by themselves against their sources and against the page's sentences: every figure the page states is asserted here."""

from __future__ import annotations

import math
from statistics import mean

import pytest

from staunlabor.domain.checks import photochrom as cases
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import photochromic_lens as engine

pytestmark = pytest.mark.unit

#: The means of three windows' UV-A let through (Axelson and others 2025): the windscreen's and the driver's side window's.
WINDSCREEN, SIDE = 1 - 0.9925, 1 - 0.8878
#: The illuminance of the test sun (US 2004/0191520) and of direct sunlight (Wikipedia, "Sunlight": "down to around 100,000 lux").
TEST_LUX, NOON_LUX = 50_000, 100_000
#: The half-lives t2 of the twelve lenses, s, warm and cold (Moon, Kim and Yu 2020, table 4).
WARM = (54, 60, 59, 63, 54, 51, 55, 72, 61, 63, 38, 38)
COLD = (239, 329, 214, 235, 247, 222, 363, 383, 442, 447, 247, 247)


def light(**lens: float) -> str:
    """The light let through at the lens's moment, whole per cent."""
    return f"{100 * engine.figures(engine.Lens(**lens)).light_now:.0f}"


def light_end(celsius: float, uv: float = 1.0) -> str:
    return f"{100 * engine.figures(engine.Lens(celsius, uv)).light_end:.0f}"


def test_the_two_half_lives_are_the_means_of_the_twelve_lenses():
    assert f"{mean(WARM):.0f}" == "56" and f"{mean(COLD):.0f}" == "301"
    assert (min(WARM), max(WARM), min(COLD), max(COLD)) == (38, 72, 214, 447)
    assert engine.figures(engine.Lens(21.0)).half_life_s == pytest.approx(56)
    assert engine.figures(engine.Lens(6.0)).half_life_s == pytest.approx(301)


def test_the_closing_follows_arrhenius_with_77_kj_per_mol():
    assert f"{engine.WARMTH_K:.0f}" == "9206"
    assert f"{engine.WARMTH_K * 8.314462618 / 1000:.0f}" == "77"
    colder, warmer = (engine.figures(engine.Lens(c)).half_life_s for c in (6.0, 16.0))
    assert f"{colder / warmer:.1f}" == "3.1"
    assert f"{engine.figures(engine.Lens(-10.0)).half_life_s / 60:.0f}" == "37"


def test_the_densities_and_the_clear_lens_are_the_means_of_the_eleven_lenses():
    cool, hot = cases._GAINED_10, cases._GAINED_35
    assert len(cool) == len(hot) == len(cases._AT_10) == len(cases._AT_35) == 11
    assert mean(cool) == pytest.approx(engine.DENSITY_COOL) and mean(hot) == pytest.approx(engine.DENSITY_HOT)
    assert f"{mean(cool):.2f}" == "0.94" and f"{mean(hot):.2f}" == "0.34"
    clear = [t * 10**d for t, d in zip(cases._AT_10 + cases._AT_35, cool + hot, strict=True)]
    assert f"{mean(clear):.0f}" == "88" and engine.CLEAR == 0.88
    # The drawing's marks: mean, least and most of the eleven.
    assert (f"{mean(cases._AT_10):.1f}", min(cases._AT_10), max(cases._AT_10)) == ("10.6", 6.0, 15.5)
    assert (f"{mean(cases._AT_35):.1f}", min(cases._AT_35), max(cases._AT_35)) == ("40.5", 28.0, 51.0)


def test_the_balance_gives_the_measured_densities_back():
    for celsius, density in ((10.0, engine.DENSITY_COOL), (35.0, engine.DENSITY_HOT)):
        assert engine.DENSITY_ALL * engine.figures(engine.Lens(celsius)).open_end == pytest.approx(density)
    assert f"{engine.DENSITY_ALL:.2f}" == "1.08" and f"{1000 * engine.OPENING_PER_S:.0f}" == "24"


def test_in_the_sun_the_lens_is_dark_after_a_minute():
    f = engine.figures(engine.Lens())
    assert light() == "88" and light(seconds=60.0) == "21" and light_end(21.0) == "17"
    assert f"{f.most_of_the_way_s:.0f}" == "64" and f"{100 * f.open_end:.0f}" == "66"


def test_the_colder_the_lens_the_darker_it_gets():
    assert [light_end(c) for c in (6.0, 10.0, 21.0, 35.0)] == ["9", "10", "17", "40"]
    ends = [engine.figures(engine.Lens(float(c))).light_end for c in range(-20, 51)]
    assert ends == sorted(ends)


def test_a_stronger_sun_darkens_more_and_the_temperature_matters_less():
    # The slider ends at the test sun, half as bright as midday's: the balance worked out here for more ultraviolet.
    assert TEST_LUX / NOON_LUX == 0.5

    def ends(uv: float) -> list[float]:
        closing = [math.log(2) / engine.figures(engine.Lens(c)).half_life_s for c in (6.0, 21.0, 35.0)]
        opens = engine.OPENING_PER_S * uv
        return [100 * engine.CLEAR * 10 ** (-engine.DENSITY_ALL * opens / (opens + k)) for k in closing]

    assert [f"{x:.0f}" for x in ends(1.0)] == ["9", "17", "40"]
    for weaker, stronger in ((1.0, 2.0), (2.0, 3.0), (3.0, 5.0)):
        less, more = ends(weaker), ends(stronger)
        assert all(m < x for m, x in zip(more, less, strict=True))
        assert more[2] - more[0] < less[2] - less[0]


def test_the_model_is_at_its_end_before_the_table_s_lenses_were_read():
    # Read after 30 minutes at 10 °C and after 15 at 35 °C; the check cases take 15 for both.
    f = engine.figures(engine.Lens(10.0, seconds=900.0))
    assert f.light_now == pytest.approx(f.light_end, rel=1e-6)


def test_a_quarter_of_the_ultraviolet_at_6_degrees_darkens_more_than_all_of_it_at_21():
    assert light_end(6.0, 0.25) == "15" and light_end(21.0) == "17"
    assert f"{engine.figures(engine.Lens()).quarter_c:.1f}" == "8.5"
    # Both rates a quarter: the same balance.
    same = engine.Lens(engine.figures(engine.Lens()).quarter_c, 0.25)
    assert engine.figures(same).open_end == pytest.approx(engine.figures(engine.Lens()).open_end)


def test_behind_the_windscreen_it_stays_nearly_clear():
    assert light_end(21.0, WINDSCREEN) == "85" and light_end(21.0, SIDE) == "57"
    assert f"{100 * engine.figures(engine.Lens(uv=WINDSCREEN)).open_end:.1f}" == "1.4"


def test_out_of_the_sun_it_clears_and_in_the_cold_much_more_slowly():
    warm, cold = (engine.figures(engine.Lens(c)).open_end for c in (21.0, 6.0))
    assert light(uv=0.0, start=warm, seconds=300.0) == "85"
    assert light(temperature_c=6.0, uv=0.0, start=cold, seconds=300.0) == "28"
    faded = engine.figures(engine.Lens(uv=0.0, start=warm, seconds=56.0))
    assert faded.open_now == pytest.approx(warm / 2)


def test_as_many_open_as_close_at_the_balance_and_none_open_without_ultraviolet():
    for celsius in (-10.0, 21.0, 40.0):
        for uv in (0.0075, 0.25, 1.0):
            end = engine.figures(engine.Lens(celsius, uv)).open_end
            f = engine.figures(engine.Lens(celsius, uv, start=end))
            assert f.opening == pytest.approx(f.closing) and f.open_now == pytest.approx(end)
    dark = engine.figures(engine.Lens(uv=0.0, start=0.5))
    assert (dark.opening, dark.open_end, dark.light_end) == (0.0, 0.0, 0.88)


@pytest.mark.parametrize(
    "bad",
    [{"temperature_c": 51.0}, {"uv": 1.01}, {"uv": -0.1}, {"seconds": -1.0}, {"seconds": math.nan}, {"start": 1.1}],
)
def test_the_engine_refuses_what_it_has_no_answer_for(bad: dict[str, float]):
    with pytest.raises(ValueError, match="to"):
        engine.Lens(**bad)


def test_every_check_case_holds():
    shown = {r.key: r for r in results("photochrom")}
    assert list(shown) == ["cool_sun", "hot_sun", "ten", "minute", "windscreen", "quarter"]
    assert all(r.deviation <= r.tolerance for r in shown.values())
    assert [key for key, r in shown.items() if r.derived] == ["minute", "windscreen", "quarter"]
    texts = {key: f"{r.expected:.1f}" for key, r in shown.items()}
    assert texts == {
        "cool_sun": "10.6",
        "hot_sun": "40.5",
        "ten": "3.0",
        "minute": "20.7",
        "windscreen": "85.0",
        "quarter": "8.5",
    }
    assert f"{shown['cool_sun'].measured:.1f}" == "10.2" and f"{shown['hot_sun'].measured:.1f}" == "40.1"
