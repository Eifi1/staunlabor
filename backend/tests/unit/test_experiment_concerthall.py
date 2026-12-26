"""The hall that wraps you in (the page ``concerthall``): the figures its texts state, the walls inside the 80 ms ellipse, when a
back wall becomes an echo, the refusals and the check cases."""

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import concerthall as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import early_reflections as engine
from staunlabor.domain.experiments.early_reflections import Hall, figures, rest_db

PAGE = Hall()
#: The page's other buttons (``PICTURES`` in ``concerthall-views.tsx``).
CHAMBER = Hall(24.0, 11.0, 11.0, 1.6, 10.0)
WIDE = Hall(38.0, 46.0, 17.0, 2.0, 20.0)
CURVED = Hall(seat_m=5.0, focus_db=18.0)
DAMPED = Hall(reverb_s=0.6, seat_m=5.0)


def by_wall(h: Hall) -> dict[str, engine.Reflection]:
    return {one.wall: one for one in figures(h).reflections}


def test_the_page_starts_in_a_hall_of_the_musikverein_s_size_with_four_early_walls() -> None:
    assert (round(PAGE.length_m), round(PAGE.width_m), round(PAGE.height_m)) == (49, 19, 18)
    shown = figures(PAGE)
    assert shown.kind == "balanced"
    assert f"{shown.clarity_db:.1f}" == "-0.4"
    assert f"{shown.strength_db:.1f}" == "4.4"
    assert round(100 * shown.early_share) == 48
    delays = {wall: round(one.delay_ms) for wall, one in by_wall(PAGE).items()}
    assert delays == {"front": 35, "near": 15, "far": 28, "back": 132, "ceiling": 54}
    assert [one.wall for one in shown.reflections if one.kind != "early"] == ["back"]


def test_eighty_milliseconds_are_a_detour_of_twenty_seven_metres() -> None:
    assert f"{engine.SOUND_M_S * engine.EARLY_MS / 1000:.1f}" == "27.4"


def test_the_flat_back_wall_drowns_in_the_reverberation_and_the_curved_one_does_not() -> None:
    back = by_wall(PAGE)["back"]
    assert round(back.rest_db - back.level_db) == 16
    front_row = figures(replace(PAGE, seat_m=5.0))
    assert front_row.kind == "clear"
    assert front_row.loner == 3
    assert round(front_row.loner_db or 0) == -17
    shown = figures(CURVED)
    assert shown.kind == "echo"
    assert round(by_wall(CURVED)["back"].delay_ms) == 218
    assert f"{shown.loner_db:.1f}" == "1.2"


def test_damping_the_hall_uncovers_the_flat_wall_s_echo() -> None:
    shown = figures(DAMPED)
    assert DAMPED.focus_db == 0
    assert shown.kind == "echo"
    assert [one.wall for one in shown.reflections if one.kind == "echo"] == ["back"]
    # "From about 0.7 s down."
    assert figures(replace(DAMPED, reverb_s=0.72)).kind == "echo"
    assert figures(replace(DAMPED, reverb_s=0.75)).kind == "clear"
    # "If the back wall itself stays hard": were it to swallow as much as the hall on average must for 0.6 s (Eyring's formula),
    # nearly all of its lead would be gone.
    length, width, height = DAMPED.length_m, DAMPED.width_m, DAMPED.height_m
    surface = 2 * (length * width + length * height + width * height)
    kept = math.exp(-0.161 * length * width * height / (surface * DAMPED.reverb_s))
    assert f"{1 - kept:.2f}" == "0.65"
    assert 0 < (shown.loner_db or 0) + 10 * math.log10(kept) < 0.5


def test_the_chamber_hall_sends_everything_back_early() -> None:
    shown = figures(CHAMBER)
    assert {one.kind for one in shown.reflections} == {"early"}
    assert shown.loner is None
    assert shown.loner_db is None
    assert f"{shown.clarity_db:.1f}" == "0.6"
    # The room of Wigmore Hall, 2900 m³ in Barron's table.
    assert round(shown.volume_m3, -2) == 2900


def test_the_wide_hall_is_as_clear_but_its_side_walls_come_late() -> None:
    shown = figures(WIDE)
    assert shown.kind == "balanced"
    assert f"{shown.clarity_db:.1f}" == "0.1"
    walls = by_wall(WIDE)
    assert (round(walls["near"].delay_ms), round(walls["far"].delay_ms)) == (64, 105)
    assert walls["far"].kind == "late"


def test_the_far_side_wall_leaves_the_eighty_milliseconds_at_thirty_eight_metres_of_width() -> None:
    late = [w / 10 for w in range(100, 601) if by_wall(replace(PAGE, width_m=w / 10))["far"].kind != "early"]
    assert late[0] == 37.8
    near = [w / 10 for w in range(100, 601) if by_wall(replace(PAGE, width_m=w / 10))["near"].kind != "early"]
    assert near[0] == 54.2
    # The narrow hall's far wall, on the chart.
    assert round(by_wall(PAGE)["far"].delay_ms) == 28


def test_clarity_goes_from_clear_to_blurred_as_the_hall_rings_longer() -> None:
    kinds = {t: figures(replace(PAGE, reverb_s=t)).kind for t in (1.0, 1.3, 1.4, 2.0, 2.6, 2.7, 4.0)}
    assert kinds == {
        1.0: "clear",
        1.3: "clear",
        1.4: "balanced",
        2.0: "balanced",
        2.6: "balanced",
        2.7: "blurred",
        4.0: "blurred",
    }
    assert f"{figures(replace(PAGE, reverb_s=3.0)).clarity_db:.1f}" == "-2.8"


def test_a_side_wall_sends_sound_back_early_exactly_where_it_cuts_the_ellipse() -> None:
    for width in range(10, 61, 2):
        h = replace(PAGE, width_m=float(width))
        shown = figures(h)
        aside = engine.ASIDE * h.width_m
        # The least detour by the wall y = −W/2, tried point by point, against 2a.
        points = (
            math.hypot(x, width / 2) + math.hypot(h.seat_m - x, width / 2 + aside)
            for x in (k * h.seat_m / 2000 for k in range(2001))
        )
        least = min(points)
        far = by_wall(h)["far"]
        assert least == pytest.approx(far.path_m, rel=1e-5)
        assert (far.kind == "early") == (least <= 2 * shown.half_long_m)


def test_the_parts_add_up_and_the_rest_starts_with_all_reflections() -> None:
    for t, seat in itertools.product((0.5, 2.0, 4.0), (5.0, 20.0, 40.0)):
        h = replace(PAGE, reverb_s=t, seat_m=seat)
        direct, early, late = engine.energies(h)
        assert rest_db(h, 0) == pytest.approx(10 * math.log10((early + late) / direct))
        assert rest_db(h, 80) == pytest.approx(10 * math.log10(late / direct))
        assert figures(h).early_share == pytest.approx((direct + early) / (direct + early + late))


def test_every_setting_has_one_kind_and_an_echo_is_what_stands_out_after_a_hundred_milliseconds() -> None:
    seen = set()
    for length, width, high, t, seat, focus in itertools.product(
        (15.0, 48.8, 70.0), (10.0, 38.0, 60.0), (8.0, 17.75, 45.0), (0.5, 2.0, 4.0), (5.0, 20.0, 62.0), (0.0, 20.0)
    ):
        if seat > engine.last_seat_m(length):
            continue
        shown = figures(Hall(length, width, high, t, seat, focus))
        seen.add(shown.kind)
        assert (shown.kind == "echo") == (shown.loner_db is not None and shown.loner_db > 0)
        # The drawing's axes: 0 to 350 ms, −40 to 30 dB.
        assert all(0 < one.delay_ms < 350 and -40 < one.level_db < 30 for one in shown.reflections)
        if shown.loner is not None:
            assert shown.reflections[shown.loner].delay_ms >= engine.ECHO_MS
    assert seen == {"echo", "blurred", "balanced", "clear"}


@pytest.mark.parametrize(
    "change",
    [
        {"length_m": 14.9},
        {"width_m": 61.0},
        {"height_m": math.nan},
        {"reverb_s": 0.4},
        {"seat_m": 4.0},
        {"focus_db": 21.0},
        {"seat_m": 41.0},
    ],
)
def test_refuses_a_hall_beyond_the_sliders_and_a_seat_outside_it(change: dict[str, float]) -> None:
    with pytest.raises(ValueError, match="must be"):
        replace(PAGE, **change)


def test_refuses_a_time_before_the_direct_sound() -> None:
    for ms in (-1.0, math.inf):
        with pytest.raises(ValueError, match="naught or more"):
            rest_db(PAGE, ms)


def test_every_check_case_holds_and_two_are_derived() -> None:
    assert [case.key for case in checks.CASES] == ["albert", "forty", "decay", "clarity", "ceiling", "ellipse"]
    assert [case.key for case in checks.CASES if case.derived] == ["ceiling", "ellipse"]
    for result in results("concerthall"):
        assert result.deviation <= result.tolerance, result.key
    # Every case can be set up on the page: within the sliders, the hall's own check included.
    for case in checks.CASES:
        Hall(**{key: float(value) for key, value in case.setting.items()})
    measured = {case.key: case.measured() for case in checks.CASES}
    assert f"{measured['albert']:.1f}" == "16.9"
    assert f"{measured['forty']:.2f}" == "-0.01"
    assert f"{measured['decay']:.1f}" == "9.9"
    assert f"{measured['clarity']:.2f}" == "-0.42"
    assert f"{measured['ceiling']:.1f}" == "26.2"
    assert f"{measured['ellipse']:.1f}" == "21.5"


#: What the sources measured or say, quoted by the page and not worked out by the engine: Barron 2015 (212 results in 19 halls, table
#: II, 1.36 dB rms), Barron 2013 (the dome's echo, 170 ms, 134 saucers; table 1's ranges), Wikipedia's 50 and 100 ms.
QUOTED = {
    "computed.barron": ("212", "19 halls", "1.4 dB"),
    "model.albert": ("170 ms", "134", "58 m"),
    "model.clarity": ("−2 to +2 dB",),
    "model.eighty": ("50 ms", "100 ms"),
    "play.reverb_s_hint": ("1.8 to 2.2 s",),
    "computed.stands_out": ("60.3 dB",),
    "sweet.answer": ("218 ms", "17 dB", "0.6 s"),
    "sweet.sides": ("28 ms", "38 m"),
    "sweet.same": ("−0.4 dB", "0.1 dB"),
}


def test_the_english_text_says_these_numbers_and_the_sources_own() -> None:
    where = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/concerthall/en.json"
    words = json.loads(where.read_text(encoding="utf-8"))["experiments"]["concerthall"]
    for key, figures_said in QUOTED.items():
        part, name = key.split(".")
        text = words[part][name].replace("\u00a0", " ")
        for figure in figures_said:
            assert figure in text, (key, figure)
    # 170 ms are a detour of 58 m; the rounded 1.11 a fall of 60.3 dB in the reverberation time.
    assert round(0.170 * engine.SOUND_M_S) == 58
    assert f"{rest_db(PAGE, 0) - rest_db(PAGE, 2000):.1f}" == "60.3"
    assert f"{1.36:.1f}" == "1.4"


def test_the_case_s_wrong_ways_give_the_numbers_their_texts_name() -> None:
    assert f"{10 * math.log10(100 / 40**2 + 2.08):.1f}" == "3.3"
    assert f"{10 * math.log10(math.exp(1.11 / 2) - 1):.1f}" == "-1.3"
    assert f"{1000 * (math.hypot(20, 10.5) - 20) / engine.SOUND_M_S:.1f}" == "7.5"
    assert f"{math.sqrt((0.08 * engine.SOUND_M_S / 2) ** 2 - 10**2):.1f}" == "9.4"
