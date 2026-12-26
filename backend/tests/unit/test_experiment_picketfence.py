"""The fence that sings back (the page ``picketfence``): the figures its texts state, the lowest note and the places the tone comes
from, Oppel's own laws of 1855, the status line's cases, the refusals and the check cases."""

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import picketfence as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import picket_echo as engine
from staunlabor.domain.experiments import staircase_echo
from staunlabor.domain.experiments.picket_echo import Fence, arrivals_s, figures, path_m, pitch_hz, sight

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/picketfence"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Fence()
IN_LINE = Fence(distance_m=0, beside_m=3)
BRIDGE = Fence(spacing_m=0.1509, pickets=1177, distance_m=19.9)


def _tones(fence: Fence) -> list[float]:
    return [pitch_hz(fence, n) for n in range(fence.pickets - 1)]


def test_the_page_starts_three_metres_in_front_of_a_hundred_pickets() -> None:
    shown = figures(PAGE)
    assert (PAGE.pickets, PAGE.spacing_m, PAGE.distance_m, PAGE.beside_m) == (100, 0.15, 3, 0)
    assert f"{1000 * shown.first_s:.1f} {1000 * shown.last_s:.1f} {1000 * shown.span_s:.1f}" == "17.5 88.3 70.8"
    assert shown.length_m == pytest.approx(14.85)
    assert f"{shown.middle_hz:.0f} {shown.last_hz:.0f} {shown.floor_hz:.0f}" == "1233 1167 1143"
    # The tone lasts less than a tenth of a second.
    assert shown.span_s < 0.1


def test_only_the_first_pair_is_beyond_hearing_and_the_tone_falls_from_there() -> None:
    assert engine.HEARING_HZ == 20_000
    assert figures(PAGE).unheard == 1
    tones = _tones(PAGE)
    assert tones[0] > 20_000 > tones[1]
    assert f"{tones[0]:.0f} {tones[1]:.0f}" == "45762 15292"
    # In front of the first picket the next way is under 4 mm longer.
    assert 1000 * (path_m(PAGE, 1) - path_m(PAGE, 0)) == pytest.approx(3.75, abs=0.01)


def test_the_spacing_there_and_back_gives_the_lowest_note() -> None:
    assert f"{1000 * 2 * PAGE.spacing_m / engine.SOUND_M_S:.2f}" == "0.87"
    # Twice the spacing, an octave lower.
    assert figures(replace(PAGE, spacing_m=0.3)).floor_hz == pytest.approx(figures(PAGE).floor_hz / 2)
    # Crawford's corrugations, about 10 cm apart.
    assert figures(replace(PAGE, spacing_m=0.1)).floor_hz == pytest.approx(1715)


@pytest.mark.parametrize(
    "fence", [PAGE, BRIDGE, Fence(distance_m=0.5), Fence(distance_m=30), Fence(distance_m=2, beside_m=20)]
)
def test_the_tone_falls_all_the_way_and_never_reaches_the_lowest_note(fence: Fence) -> None:
    tones = _tones(fence)
    assert all(later < earlier for earlier, later in itertools.pairwise(tones))
    assert tones[-1] > figures(fence).floor_hz


def test_in_the_fences_own_line_the_note_stands() -> None:
    assert {round(tone, 6) for tone in _tones(IN_LINE)} == {round(343 / 0.3, 6)}
    assert figures(IN_LINE).first_hz == pytest.approx(figures(IN_LINE).last_hz)


def test_the_nearer_the_clapper_the_sooner_the_tone_is_low() -> None:
    from_1, from_3, from_10 = (_tones(Fence(distance_m=a)) for a in (1, 3, 10))
    assert all(a < b < c for a, b, c in zip(from_1, from_3, from_10, strict=True))
    assert [f"{tones[-1]:.0f}" for tones in (from_1, from_3, from_10)] == ["1146", "1167", "1381"]
    # Six metres along, where the trick's chart ends.
    assert [f"{tones[39]:.0f}" for tones in (from_1, from_3, from_10)] == ["1160", "1282", "2243"]


def test_a_tone_is_one_over_the_time_between_two_echoes() -> None:
    times = arrivals_s(PAGE)
    for n in (0, 10, 50, 98):
        assert pitch_hz(PAGE, n) == pytest.approx(1 / (times[n + 1] - times[n]), rel=1e-9)
        # The spacing times the sine of the angle between the two pickets' directions.
        theta = math.asin(sight(PAGE, n))
        low, high = (math.atan2(k * 0.15, 3) for k in (n, n + 1))
        assert low < theta < high


def test_the_stairs_fall_less_than_an_octave_and_the_fence_through_more_than_three() -> None:
    chirp = staircase_echo.figures(staircase_echo.Stairs())
    assert f"{chirp.first_hz:.0f} {chirp.last_hz:.0f}" == "795 471"
    assert chirp.first_hz / chirp.last_hz < 2
    assert engine.HEARING_HZ / figures(PAGE).last_hz > 8


def test_oppels_railing_gives_a_tone_of_nearly_a_second_above_1137_hertz() -> None:
    shown = figures(BRIDGE)
    # 70 Frankfurt feet of 284.6 mm over twelve panels of eleven bars, and 70 feet away.
    assert BRIDGE.spacing_m == pytest.approx(70 * 0.2846 / (12 * 11), abs=1e-4)
    assert BRIDGE.distance_m == pytest.approx(70 * 0.2846, abs=0.05)
    assert (8 * 12 + 11) * 11 == BRIDGE.pickets <= engine.MOST_PICKETS
    assert f"{shown.span_s:.2f} {shown.floor_hz:.0f}" == "0.93 1137"
    # Farther off it is shorter, as he found.
    assert figures(replace(BRIDGE, distance_m=39.8)).span_s < shown.span_s


def test_oppels_laws_hold_for_the_whole_tone() -> None:
    # Section 10: nearer, lower at every picket; section 11: and longer.
    near, far = Fence(distance_m=2), Fence(distance_m=4)
    assert all(a < b for a, b in zip(_tones(near), _tones(far), strict=True))
    assert figures(near).span_s > figures(far).span_s


def test_the_status_line_has_a_setting_for_each_of_its_ends() -> None:
    # Beyond hearing altogether: two pickets seen from thirty metres.
    assert figures(Fence(pickets=2, distance_m=30)).unheard == 1
    # From a tone one hears to a lower one.
    assert figures(Fence(distance_m=1)).unheard == 0
    assert f"{figures(Fence(distance_m=1)).first_hz:.0f}" == "15330"


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"spacing_m": 0.02}, "0.03 to 1"),
        ({"spacing_m": math.nan}, "0.03 to 1"),
        ({"pickets": 1}, "whole number"),
        ({"pickets": 1201}, "whole number"),
        ({"pickets": True}, "whole number"),
        ({"distance_m": -1.0}, "0 to 100"),
        ({"beside_m": 101.0}, "0 to 100"),
        ({"distance_m": 0.3}, "at least 0.5 m"),
    ],
)
def test_it_refuses_what_lies_beyond_the_page(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_it_refuses_a_pair_the_fence_does_not_have() -> None:
    for n in (-1, 99, True):
        with pytest.raises(ValueError, match="0 to 98"):
            pitch_hz(PAGE, n)


def test_the_checks_hold_and_have_the_values_the_docs_state() -> None:
    held = {r.key: r for r in results("picketfence")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert [r.key for r in held.values() if r.derived] == ["last"]
    said = {"floor": "1056.0", "ways": "0.4", "octave": "2.0", "lasted": "0.9", "line": "2.0", "last": "1166.7"}
    assert {key: f"{r.measured:.1f}" for key, r in held.items()} == said
    assert f"{held['ways'].measured:.4f}" == "0.3793"


#: What the page tells of Oppel and Crawford beside the check cases, verbatim.
TOLD = (
    "Als ich nun im Sommer des Jahres 1848 oder 1849",
    "einen ganz eigenthümlichen schrillenden Ton, der kaum über eine Sekunde dauern mochte",
    "bald mehr wie ein Klagelaut",
    "begab mich am 17. Oct. d. J. (1854), mit Schießgewehr, Stimmgabel und portativem Sekundenpendel ausgerüstet",
    "den Namen »Reflexionstöne« vorschlagen möchte",
    "a sparrow emitting a swiftly descending chirp",
    "a horizontal spacing between neighboring corrugations of about 10 cm",
)


def test_the_sources_have_the_numbers_the_page_tells() -> None:
    quotes = " ".join(source.quote for case in checks.CASES for source in case.sources) + " ".join(TOLD)
    for said in (
        "1848 oder 1849",
        "17. Oct",
        "(1854)",
        "1177",
        "6,3636",
        "1024",
        "etwas weniger als eine Sekunde",
        "about 10 cm",
    ):
        assert said in quotes


@pytest.mark.parametrize("code", CODES)
def test_the_figures_stand_in_every_language(code: str) -> None:
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]["picketfence"]
    comma = code in ("es", "fr", "it", "hu")

    def has(text: str, *figures_: str) -> None:
        for figure in figures_:
            assert (figure.replace(".", ",") if comma else figure) in text, f"{code}: {figure}"

    has(words["model"]["numbers"], "17.5", "88.3", "70.8", "1233", "1167", "3.75")
    has(words["model"]["oppel"], "1177", "15.1", "0.93", "19.9", "1848", "1849", "1854")
    has(words["model"]["crawford"], "10", "1715", "1968")
    has(words["sweet"]["answer"], "15", "30", "0.87", "1143")
    has(words["sweet"]["place"], "1146", "1167", "1381", "1143")
    has(words["sweet"]["stairs"], "795", "471")
