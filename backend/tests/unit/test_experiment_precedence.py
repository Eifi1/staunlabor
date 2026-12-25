"""The first sound wins (the page ``precedence``): the figures its texts state, Haas's own numbers coming out again, the shares
against his curves, the refusals and the check cases."""

import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import precedence as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import precedence_effect as engine
from staunlabor.domain.experiments.precedence_effect import Echo, figures

PAGE = Echo()
#: The page's three buttons (``PICTURES`` in ``precedence-views.tsx``): a wall in the room, the hall's helper, far apart.
ROOM, HALL, FAR = Echo(5.8, -4.4), Echo(20, 6), Echo(100, 0)


def test_the_page_starts_with_haas_s_remarkable_ten_milliseconds() -> None:
    shown = figures(PAGE)
    assert (PAGE.delay_ms, PAGE.level_db, PAGE.speed) == (10, 0, 5.3)
    assert shown.kind == "one"
    assert f"{shown.detour_m:.1f}" == "3.4"
    assert f"{shown.louder_db:.1f}" == "3.0"
    assert shown.disturbed < 0.005
    assert round(100 * shown.lag) == 5


def test_the_wall_two_metres_aside_is_a_detour_of_two_metres() -> None:
    way = 2 * math.hypot(1.5, 2)
    assert way == 5
    assert f"{1000 * (way - 3) / engine.SOUND_M_S:.1f}" == "5.8"
    assert f"{20 * math.log10(3 / way):.1f}" == "-4.4"
    shown = figures(ROOM)
    assert shown.kind == "one"
    assert f"{shown.detour_m:.1f}" == "2.0"


def test_the_three_buttons_show_one_one_and_an_echo() -> None:
    assert [figures(e).kind for e in (ROOM, HALL, FAR)] == ["one", "one", "echo"]
    # Six decibels more are four times the power.
    assert round(10 ** (HALL.level_db / 10)) == 4
    # "34 m further", "95 of 100".
    assert round(figures(FAR).detour_m) == 34
    assert round(100 * figures(FAR).disturbed) == 94


@pytest.mark.parametrize(("level", "critical"), [(10, 60), (0, 68), (-3, 108), (-6, 175)])
def test_haas_s_critical_delays_for_each_level_come_out_again(level: float, critical: float) -> None:
    shown = figures(Echo(critical, level))
    assert shown.critical_ms == pytest.approx(critical)
    assert shown.disturbed == pytest.approx(0.5)
    assert shown.kind == "echo"
    assert figures(Echo(critical - 1, level)).kind != "echo"


@pytest.mark.parametrize(("speed", "critical", "lag"), [(3.5, 92, 0.32), (5.3, 68, 0.36), (7.4, 40, 0.30)])
def test_for_each_speed_too_and_each_is_about_a_third_of_a_syllable(speed: float, critical: float, lag: float) -> None:
    shown = figures(Echo(critical, 0, speed))
    assert shown.critical_ms == pytest.approx(critical)
    assert shown.kind == "echo"
    assert round(shown.lag, 2) == lag
    assert shown.lag == pytest.approx(1 / 3, abs=0.04)


def test_at_minus_ten_decibels_no_echo_disturbs() -> None:
    for delay in (68, 150, 200):
        shown = figures(Echo(delay, -10))
        assert shown.critical_ms is None
        assert shown.disturbed < 0.001
        assert shown.kind == "edge"


def test_a_critical_delay_beyond_the_sliders_end_is_not_given() -> None:
    assert figures(Echo(100, -7)).critical_ms is None
    assert figures(Echo(100, -6, 3.5)).critical_ms is None


# Read off his figures 11 (first three) and 12, percent.
@pytest.mark.parametrize(
    ("echo", "percent"),
    [
        (Echo(50, 0), 20),
        (Echo(60, 0), 37),
        (Echo(80, 0), 71),
        (Echo(100, 0), 97),
        (Echo(60, 0, 7.4), 82),
        (Echo(20, 0, 7.4), 13),
        (Echo(60, 0, 3.5), 13),
        (Echo(120, 0, 3.5), 80),
        (Echo(80, -3), 22),
        (Echo(140, -3), 86),
        (Echo(160, -6), 45),
        (Echo(160, -10), 5),
    ],
)
def test_the_shares_lie_within_ten_points_of_his_curves_and_14_for_the_fastest_speech(
    echo: Echo, percent: float
) -> None:
    assert 100 * figures(echo).disturbed == pytest.approx(percent, abs=14 if echo.speed == 7.4 else 10)


def test_the_second_must_be_ten_decibels_louder_from_5_to_30_ms() -> None:
    for delay in (5, 10, 20, 30):
        assert figures(Echo(delay, 9.5)).kind == "one"
        assert figures(Echo(delay, 10)).kind == "both"
    # Ten decibels are ten times the power.
    assert 10 ** (10 / 10) == 10
    assert figures(Echo(1, 4)).kind == "both"
    assert figures(Echo(40, 8)).kind == "both"
    assert figures(Echo(51, 5)).equal_db is None


def test_beyond_his_curve_a_much_louder_second_is_heard_until_it_is_an_echo() -> None:
    assert engine.EQUAL_DB[-1] == (50, 6)
    for echo in (Echo(50, 15), Echo(51, 15), Echo(59, 15), Echo(55, 6), Echo(70, 15, 3.5)):
        assert figures(echo).kind == "both"
    assert figures(Echo(55, 5.5)).kind == "edge"
    assert figures(Echo(60, 15)).kind == "echo"
    # Not given as measured all the same.
    assert figures(Echo(51, 15)).equal_db is None


def test_every_setting_has_the_kind_its_sentence_claims() -> None:
    for delay in range(1, 201):
        for level in range(-10, 16):
            for speed in (3.5, 5.3, 7.4):
                shown = figures(Echo(delay, level, speed))
                if shown.kind == "one":
                    assert delay <= 30 and level < 10 and shown.disturbed < 0.5
                elif shown.kind == "edge":
                    assert delay > 30 and shown.disturbed < 0.5
                    # Never at the level where both are equally loud, 6 dB beyond his curve's end.
                    assert level < (6 if shown.equal_db is None else shown.equal_db)
                elif shown.kind == "both":
                    assert level >= 4 and shown.disturbed < 0.5
                else:
                    assert delay >= 35 and shown.disturbed >= 0.5 - 1e-9


def test_a_louder_later_or_faster_echo_never_disturbs_fewer() -> None:
    for level in range(-10, 15):
        for delay in range(1, 200, 7):
            here = figures(Echo(delay, level)).disturbed
            assert figures(Echo(delay + 1, level)).disturbed >= here
            assert figures(Echo(delay, level + 1)).disturbed >= here
            assert figures(Echo(delay, level, 6.5)).disturbed >= here


@pytest.mark.parametrize(
    "change",
    [{"delay_ms": 0.9}, {"delay_ms": 201}, {"level_db": -11}, {"level_db": 16}, {"speed": 3}, {"speed": math.nan}],
)
def test_it_refuses_what_lies_beyond_the_sliders(change: dict[str, float]) -> None:
    with pytest.raises(ValueError, match="must be"):
        Echo(**change)


def test_the_checks_hold_and_have_the_values_the_docs_state() -> None:
    checked = {r.key: r for r in results("precedence")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    assert [r.key for r in checked.values() if r.derived] == ["wall"]
    values = {key: r.measured for key, r in checked.items()}
    assert f"{values['critical']:.0f}" == "68"
    assert f"{values['double']:.0f}" == "145"
    assert f"{values['detour']:.2f}" == "17.15"
    assert f"{values['louder']:.2f}" == "3.01"
    assert f"{values['crowd']:.0f}" == "86"
    assert f"{values['wall']:.2f}" == "2.00"


def test_the_detours_and_the_wider_rise_the_texts_name() -> None:
    assert round(figures(Echo(30, 0)).detour_m) == 10
    assert round(figures(Echo(68, 0)).detour_m) == 23
    # The case ``crowd``: twice as wide a rise would give 71 % after 90 ms.
    assert round(50 * (1 + math.erf((90 / 68 - 1) / (2 * engine.WIDTH * math.sqrt(2))))) == 71


#: What the page tells from the sources beside the model, verbatim: the first five Haas's (see ``checks/precedence.py``), the last two
#: A. D. Brown, G. C. Stecker, D. J. Tollin, "The Precedence Effect in Sound Localization", JARO 16, 1 (2015),
#: https://doi.org/10.1007/s10162-014-0496-2.
READ = {
    "the echo loudspeaker is not heard at all, although its energy is equal to that of the primary loudspeaker": (
        "equal",
    ),
    "It is quite feasible to amplify sounds by 10 dB, possibly more, without the amplifying source being perceived, if the "
    "hearers are at the same time distracted by a further, e.g., optical, impression": ("10 dB", "distracted"),
    "Two loudspeakers of the same type were placed 3 m distant from the observer at an angle of 45°": ("3 m", "45°"),
    "Only when the difference reaches a value around 40 ms is the loudspeaker recognized as an additional sound source": (
        "40 ms",
    ),
    "the values of the critical delay difference obtained in the open air and in the fully occupied auditorium is considerable, "
    "i.e., 44 ms and 68 ms, respectively … a critical transit time difference of 78 ms was obtained": (
        "44 ms",
        "78 ms",
    ),
    "echo thresholds measured via subjective fusion could increase from 5–10 ms for a single stimulus presentation to "
    "15–30 ms or more following several stimulus repetitions": ("5–10 ms", "15–30 ms or more"),
    "a wide range of echo thresholds reported in the literature, ranging from 2 to 100 ms or more": ("2 to 100 ms",),
}


def test_the_measured_values_told_beside_the_model_stand_in_the_sources_and_on_the_page() -> None:
    where = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/precedence/en.json"
    page = where.read_text(encoding="utf8").replace("\u00a0", " ")
    for quote, values in READ.items():
        for value in values:
            assert value in quote
    for told in (
        "3 m away",
        "45°",
        "At about 40 ms",
        "from 44 ms on",
        "from 78 ms on",
        "about 5 to 10 ms",
        "15 to 30 ms or more",
        "even 10 dB more possible",
        "inaudible at equal level",
        "from 2 to more than 100 ms",
    ):
        assert told in page


def test_the_sources_have_the_numbers_the_page_states() -> None:
    quotes = " ".join(source.quote for case in checks.CASES for source in case.sources)
    for figure in ("68 ms", "5 dB doubles", "17 ± 3 m", "3 phon", "80 to 90%", "3.4 m"):
        assert figure in quotes
