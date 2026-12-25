"""The magnet on the sun: the model held to its sources, and every figure the page states."""

from __future__ import annotations

import itertools
import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import zeeman as checks
from staunlabor.domain.experiments import zeeman_figures
from staunlabor.domain.experiments import zeeman_splitting as engine

START = engine.Spot()
ALONG = replace(START, angle_deg=0.0)
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/zeeman"
CORNERS = [
    engine.Spot(*corner)
    for corner in itertools.product(
        engine.LINE_NM,
        (0.0, 0.05, 0.2, 0.65),
        (0.0, 60.0, 90.0, 135.0, 180.0),
        engine.KELVIN,
        engine.MOTION_KM_S,
        (0.0, 1.0, 1.5),
        engine.FILTER,
    )
]


def words(code: str = "en") -> str:
    """The page's words in one language, its hard spaces made plain."""
    return (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")


def shares(spot: engine.Spot) -> tuple[float, float]:
    """The middle and the longer-waved line's depth as shares of the line's, where they do not overlap."""
    apart = replace(spot, field_t=0.65, motion_km_s=0.0)
    depth = engine.LINE_DEPTH[spot.line]
    return (1 - engine.light(apart, 0.0)) / depth, (1 - engine.light(apart, engine.shift_pm(apart))) / depth


def test_at_hales_field_the_outer_lines_stand_26_9_pm_apart():
    shown = zeeman_figures(START)
    assert f"{shown.apart_pm:.1f}" == "26.9" and shown.here_t == 0.29
    assert 1000 * engine.LINE_NM["fe6302"] / shown.apart_pm == pytest.approx(23_000, rel=0.02)
    assert zeeman_figures(replace(START, field_t=0.58)).apart_pm == pytest.approx(2 * shown.apart_pm)


def test_the_outer_lines_are_as_far_off_as_the_atoms_energies_are():
    # Another way: the step g·μ_B·B against the light's quantum h·c/λ, with CODATA's Bohr magneton, eV/T, and h·c, eV·m.
    step = 2.5 * 5.7883817982e-5 * 0.29
    quantum = 1.23984198e-6 / 630.24932e-9
    assert engine.shift_pm(START) == pytest.approx(630_249.32 * step / quantum, rel=1e-7)


def test_the_ruler_gives_back_every_field_and_nothing_for_a_line_that_feels_none():
    for spot in CORNERS:
        shown = zeeman_figures(spot)
        back = engine.ruler_t(spot.line, shown.apart_pm)
        assert back is None if spot.line == "fe5434" else back == pytest.approx(shown.here_t)
    deaf = zeeman_figures(replace(START, line="fe5434"))
    assert (deaf.apart_pm, deaf.seen, deaf.parts_from_t) == (0, 1, None)


def test_hales_pair_makes_0_272_t_and_his_laboratorys_pair_less_than_he_thought():
    assert f"{engine.ruler_t('fe6302', 25.2):.3f}" == "0.272"
    # In his spark, at "about 15,000 gausses", the same pair stood 1.230 Å apart: 13,300 by today's formula.
    assert engine.ruler_t("fe6302", 123.0) == pytest.approx(1.33, abs=0.005)
    # His ratios, table I, and the field they gave him.
    ratios = (5.2, 5.3, 4.9, 5.2)
    assert sum(ratios) / 4 == pytest.approx(5.1, abs=0.06) and abs(15_000 / 5.1 - 2900) < 50


def test_along_the_field_the_middle_line_is_gone_and_from_the_side_it_is_the_strongest():
    for angle, middle, outer in ((0, 0, 0.5), (60, 0.375, 0.3125), (90, 0.5, 0.25), (180, 0, 0.5)):
        assert shares(replace(START, angle_deg=angle)) == pytest.approx((middle, outer), abs=1e-6)
    assert [zeeman_figures(replace(START, angle_deg=a)).seen for a in (0, 60, 90, 180)] == [2, 3, 3, 2]


def test_a_filter_takes_one_line_along_the_field_and_the_other_if_the_field_is_turned_round():
    one = replace(ALONG, filter="one")
    assert shares(one)[1] == pytest.approx(1) and shares(replace(one, filter="other"))[1] == pytest.approx(0, abs=1e-6)
    assert shares(replace(one, angle_deg=180.0))[1] == pytest.approx(0, abs=1e-6)
    assert zeeman_figures(one).seen == 1
    # From the side the filter changes nothing: the light there is not circular.
    across = replace(START, angle_deg=90.0)
    assert engine.light(across, 9.0) == pytest.approx(engine.light(replace(across, filter="one"), 9.0))


def test_the_two_filters_together_are_the_light_without_one():
    for x in (-20.0, -3.0, 0.0, 8.0, 14.0):
        both = (engine.light(replace(START, filter="one"), x) + engine.light(replace(START, filter="other"), x)) / 2
        assert both == pytest.approx(engine.light(START, x))


def test_the_jump_between_the_filters_is_the_field_along_the_line_of_sight():
    assert zeeman_figures(START).jump_pm == pytest.approx(zeeman_figures(START).apart_pm / 2)
    assert zeeman_figures(replace(START, angle_deg=180.0)).jump_pm == pytest.approx(-zeeman_figures(START).apart_pm)
    assert zeeman_figures(replace(START, angle_deg=90.0)).jump_pm == pytest.approx(0, abs=1e-9)


def test_heat_alone_makes_a_line_3_8_pm_wide_and_the_assumed_unrest_8_0():
    assert f"{zeeman_figures(replace(START, motion_km_s=0.0)).wide_pm:.1f}" == "3.8"
    shown = zeeman_figures(START)
    assert f"{shown.wide_pm:.1f}" == "8.0" and START.motion_km_s == 2.0 and START.kelvin == 4000
    # The blur w is where 37 % of the depth is left, the width is from half the depth to half the depth.
    single = replace(START, field_t=0.0)
    full = 1 - engine.light(single, 0.0)
    assert (
        (1 - engine.light(single, engine.width_pm(single))) / full
        == pytest.approx(math.exp(-1))
        == pytest.approx(0.37, abs=0.003)
    )
    assert (1 - engine.light(single, shown.wide_pm / 2)) / full == pytest.approx(0.5)


def test_two_lines_begin_to_part_at_0_073_t_seen_along_the_field():
    limit = zeeman_figures(ALONG).parts_from_t
    assert f"{limit:.3f}" == "0.073"
    for factor, lower in ((0.99, True), (1.01, False)):
        near = replace(ALONG, field_t=limit * factor)
        # One dip has its lowest point in the middle, two have a hump there.
        assert (engine.light(near, 0.0) < engine.light(near, 0.3)) is lower
    # They stand out as two a little later, by the share that is asked of a line.
    assert [zeeman_figures(replace(ALONG, field_t=b)).seen for b in (0.08, 0.085, 0.09)] == [1, 2, 2]
    # So the check that sets the page to 0.09 T shows the two lines it speaks of.
    parting = next(case for case in checks.CASES if case.key == "parting")
    assert parting.setting["field_t"] == 0.09 and "0.09 T, just above" in words()


def test_the_infrared_line_parts_three_times_more_clearly():
    red, infrared = zeeman_figures(START), zeeman_figures(replace(START, line="fe15648"))
    assert f"{infrared.apart_pm / red.apart_pm:.1f}" == "7.4" and f"{infrared.wide_pm / red.wide_pm:.1f}" == "2.5"


def test_the_field_doubles_from_the_edge_to_the_middle_and_is_naught_outside():
    here = [zeeman_figures(replace(START, across=x)).here_t for x in (0, 0.5, 1, -1, 1.01, -1.5)]
    assert here == pytest.approx([0.29, 0.232, 0.145, 0.145, 0, 0])


def test_every_setting_shows_one_to_three_lines_and_light_between_dark_and_full():
    seen = set()
    for spot in CORNERS:
        shown = zeeman_figures(spot)
        seen.add(shown.seen)
        assert all(0 <= engine.light(spot, x) <= 1 for x in (-40.0, -shown.apart_pm / 2, 0.0, shown.apart_pm / 2))
        if shown.here_t == 0:
            assert shown.seen == 1
        # The parts stay inside the drawing.
        assert shown.apart_pm / 2 < 0.9 * engine.WINDOW_PM[spot.line]
    assert seen == {1, 2, 3}
    assert engine.STANDS_OUT == 0.02


def test_which_step_splits_hangs_on_the_line():
    # Quintero Noda et al., table 1: each step's J and g, the lower one first.
    steps = {
        "fe6302": ((1, 2.5), (0, 0.0)),
        "fe5250": ((0, 0.0), (1, 3.0)),
        "fe15648": ((1, 3.0), (1, 3.0)),
    }
    for line, ((low_j, low_g), (high_j, high_g)) in steps.items():
        moved = {
            round(high_g * high - low_g * low, 9)
            for low in range(-low_j, low_j + 1)
            for high in range(-high_j, high_j + 1)
            if abs(high - low) <= 1
        }
        assert moved == {-engine.LINE_G[line], 0, engine.LINE_G[line]}
    why = json.loads(words())["experiments"]["zeeman"]["sweet"]["why"]
    assert "630.2 nm" in why and "At 525.0 nm the upper step splits, at 1564.9 nm both do" in why


def test_an_unknown_spot_shows_its_lines_apart():
    # The page draws 0.2 to 0.48 T and sets the start's other values.
    for line in ("fe6302", "fe5250", "fe15648"):
        for k in range(57):
            assert zeeman_figures(replace(START, line=line, field_t=0.2 + 0.005 * k)).seen == 3


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"line": "h"}, "four of iron"),
        ({"filter": "both"}, "none, one or other"),
        ({"field_t": 0.66}, "0 to 0.65 T"),
        ({"angle_deg": -1.0}, "0 to 180"),
        ({"kelvin": math.nan}, "3000 to 6000"),
        ({"motion_km_s": 5.1}, "0 to 5"),
        ({"across": 1.6}, "1.5 radii"),
    ],
)
def test_a_spot_out_of_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(START, **change)


def test_a_ruler_on_no_line_or_of_no_length_is_refused():
    with pytest.raises(ValueError, match="four of iron"):
        engine.ruler_t("h", 1.0)
    with pytest.raises(ValueError, match="from naught"):
        engine.ruler_t("fe6302", -1.0)


def test_the_checks_say_what_their_tiles_say():
    checked = {r.key: r for r in results("zeeman")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    assert f"{checked['hale'].measured:.3f}" == "0.272" and checked["hale"].expected == 0.29
    assert checked["gravity"].expected == pytest.approx(0.145)
    assert f"{checked['parting'].measured:.3f}" == f"{checked['parting'].expected:.3f}" == "0.073"
    said = {case.key: " ".join(source.quote for source in case.sources) for case in checks.CASES}
    assert "about 2900 gausses" in said["hale"] and "0.252" in said["hale"] and "by 1000 gausses" in said["hale"]


def test_the_page_says_the_figures_held_here():
    text = words()
    for figure in (
        "26.9 pm",
        "23,000",
        "3.8 pm",
        "8.0 pm",
        "0.073 T",
        "0.272 T",
        "7.4 times",
        "2.5 times",
        "5.1 times",
    ):
        assert figure in text, figure
    assert engine.LINE_G["fe6302"] == 2.5 and "g is 2.5" in text
    # The four lines' names, and the strongest field of Okamoto and Sakurai 2018 (arXiv:1712.08700, "6,250 G") on the slider.
    assert [f"{nm:.1f} nm" in text for nm in engine.LINE_NM.values()] == [True] * 4
    assert "0.625 T" in text and engine.FIELD_T[0] <= 6250e-4 <= engine.FIELD_T[1]


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_every_language_has_the_same_numbers(code):
    def numbers(name: str) -> list[str]:
        told = json.loads(words(name))["experiments"]["zeeman"]["model"]
        # A thousand's mark goes, a decimal comma stays: only English and Chinese write the thousands with a comma.
        mark = r"(?<=\d)[ ,](?=\d{3}\b)" if name in ("en", "zh") else r"(?<=\d) (?=\d{3}\b)"
        plain = {key: re.sub(mark, "", text) for key, text in told.items()}
        return sorted(n.replace(",", ".") for text in plain.values() for n in re.findall(r"\d+(?:[.,]\d+)?", text))

    assert numbers(code) == numbers("en")
