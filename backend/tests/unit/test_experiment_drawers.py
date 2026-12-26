"""One drawer too many's engine against the physics its page states.

Every figure in the page's prose is asserted here (CLAUDE.md: the prose states only what a test asserts), and the balance is held to a chest laid
out piece by piece.
"""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import chest_tipping as chest
from staunlabor.domain.experiments import drawers_figures, drawers_ladder

PAGE = chest.Setup()
FIGURES = drawers_figures(PAGE)
CLIMBER = replace(PAGE, child_kg=16.0, child="climbs")
POUND, FOOT = 0.45359237, 0.3048

#: From the Commission's texts (87 FR 6246, 87 FR 72598, 88 FR 28403): the children of a strength study, pounds; the extension most drawers do not pass, inches; the chests
#: examined after accidents, pounds; the weight ASTM F2057-23 hangs on a drawer, pounds; children killed in the USA from 2000 to April 2022,
#: and how many of them without a television tipping too; the measured children's ages, months; the year the standard became binding.
STUDY_LB, REACH_IN, EXAMINED_LB, HUNG_LB, KILLED, NO_TELEVISION = 36, 12, (45, 195), 60, 199, 95
AGES_MONTHS, BINDING_YEAR = (20, 65), 2023

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/drawers"


def _pieces(setup: chest.Setup) -> list[tuple[float, float]]:
    """Every weight, kg, and how far behind the front edge it stands, m."""
    drawer = 3.0 + setup.clothes_kg
    middle = setup.depth_m / 2
    rows = [(setup.body_kg, middle)]
    rows += [(drawer, middle - setup.reach_m if i < setup.open else middle) for i in range(5)]
    if setup.open:
        more = 1.08 * setup.reach_m + 0.52 * FOOT if setup.child == "climbs" else setup.reach_m
        rows.append((setup.child_kg, -more))
    return rows


def test_with_one_to_four_full_drawers_open_the_chest_stands_and_the_fifth_tips_it() -> None:
    assert FIGURES.tips_at == 5
    spare = [drawers_figures(replace(PAGE, open=count)).spare_nm for count in range(6)]
    assert all(s > 0 for s in spare[:5]) and spare[5] < 0
    assert f"{FIGURES.hold_nm:.1f}" == "92.2" and f"{FIGURES.pull_nm:.1f}" == "17.7"
    last = drawers_figures(replace(PAGE, open=5))
    assert f"{last.hold_nm:.1f}" == "39.2" and f"{last.pull_nm:.1f}" == "44.1"


def test_a_drawer_counts_against_the_chest_once_its_middle_has_passed_the_edge() -> None:
    short = drawers_figures(replace(PAGE, open=5, reach_m=0.19))
    assert short.pull_nm == 0 and short.tips_at is None
    assert drawers_figures(replace(PAGE, open=5, reach_m=0.21)).pull_nm > 0


def test_two_open_drawers_alone_tip_the_chest_at_no_setting_of_the_page() -> None:
    corners = itertools.product(chest.REACH_M, chest.CLOTHES_KG, chest.DEPTH_M, chest.BODY_KG)
    least = [drawers_figures(chest.Setup(0, r, c, d, b)).tips_at for r, c, d, b in corners]
    assert min(count for count in least if count is not None) == 3


def test_a_climbing_child_of_16_kg_tips_it_with_two_drawers_open_and_a_still_one_does_not() -> None:
    assert FIGURES.climbing_kg is not None and f"{FIGURES.climbing_kg:.1f}" == "15.8"
    assert FIGURES.still_kg is not None and f"{FIGURES.still_kg:.1f}" == "25.3"
    assert drawers_figures(CLIMBER).spare_nm < 0
    assert drawers_figures(replace(CLIMBER, child="still")).spare_nm > 0
    one, three = (drawers_figures(replace(PAGE, open=count)) for count in (1, 3))
    assert one.climbing_kg is not None and f"{one.climbing_kg:.1f}" == "21.3"
    assert three.climbing_kg is not None and f"{three.climbing_kg:.1f}" == "10.2"
    # The children of a strength study the Commission cites, 36 pounds, above the median of three-year-olds.
    assert f"{STUDY_LB * POUND:.1f}" == "16.3"
    # Climbing against keeping still, 0.3 m out.
    assert f"{(1.08 * 0.3 + 0.52 * FOOT) / 0.3:.1f}" == "1.6" and f"{0.52 * FOOT:.2f}" == "0.16"


def test_clothes_hold_the_chest_up_to_three_open_drawers_and_pull_it_from_the_fourth_on() -> None:
    assert f"{FIGURES.even:.1f}" == "3.3"
    ladder = drawers_ladder(PAGE)
    assert [full > bare for full, bare in ladder] == [True, True, True, True, False, False]
    assert all(bare > 0 for _, bare in ladder)
    assert f"{ladder[5][0]:.1f}" == "-4.9" and f"{ladder[5][1]:.1f}" == "24.5"
    for count, (full, bare) in enumerate(ladder):
        assert full == drawers_figures(replace(PAGE, open=count)).spare_nm
        assert bare == drawers_figures(replace(PAGE, open=count, clothes_kg=0.0)).spare_nm


def test_with_all_drawers_open_it_bears_the_standard_s_weight_neither_full_nor_empty_on_a_level_floor() -> None:
    hung = replace(PAGE, open=5, child_kg=HUNG_LB * POUND)
    assert f"{hung.child_kg:.1f}" == "27.2"
    for clothes in (0.0, 6.0):
        assert drawers_figures(replace(hung, clothes_kg=clothes)).spare_nm < 0


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_every_language_names_the_sources_figures(code: str) -> None:
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]["drawers"]
    comma = code in ("es", "fr", "it", "hu")

    def said(section: str, key: str, *figures: str) -> None:
        text = words[section][key].replace("\u00a0", " ")
        for figure in figures:
            assert (figure.replace(".", ",") if comma else figure) in text, (code, key, figure)

    said("model", "measured", "1.6", *(str(age) for age in AGES_MONTHS))
    said("computed", "sources", "8.5", "35 kg", "88 kg", str(KILLED), str(NO_TELEVISION))
    said("computed", "left_out", f"{HUNG_LB * POUND:.1f} kg", str(BINDING_YEAR))


def test_the_strap_holds_little_in_the_model() -> None:
    assert drawers_figures(PAGE).strap_n == 0
    worst = drawers_figures(replace(CLIMBER, open=5)).strap_n
    assert f"{worst:.0f}" == "81" and f"{worst / 9.81:.0f}" == "8"


def test_the_page_s_numbers_lie_where_it_says() -> None:
    assert f"{FIGURES.clothes_l:.0f}" == "44" and f"{100 * FIGURES.centre_m:.1f}" == "11.7"
    assert f"{100 * drawers_figures(replace(PAGE, open=0)).centre_m:.1f}" == "20.0"
    assert f"{100 * REACH_IN * FOOT / 12:.0f}" == "30"
    assert f"{EXAMINED_LB[0] * POUND:.0f}" == "20" and f"{EXAMINED_LB[1] * POUND:.0f}" == "88"
    empty = PAGE.body_kg + chest.DRAWERS * chest.DRAWER_KG
    assert empty == 35 and EXAMINED_LB[0] * POUND < empty < EXAMINED_LB[1] * POUND
    assert f"{1000 * chest.CLOTHES_KG_L:.0f}" == "136"


@pytest.mark.parametrize("count", range(6))
@pytest.mark.parametrize("reach", [0.1, 0.2, 0.35])
@pytest.mark.parametrize("child", ["still", "climbs"])
def test_the_balance_is_the_pieces_one_by_one(count: int, reach: float, child: chest.Child) -> None:
    setup = chest.Setup(count, reach, 7.5, 0.45, 33.0, 12.0, child)
    now = drawers_figures(setup)
    pieces = _pieces(setup)
    behind = sum(kg * at for kg, at in pieces if at > 0)
    before = -sum(kg * at for kg, at in pieces if at < 0)
    assert now.hold_nm == pytest.approx(9.81 * behind, rel=1e-12)
    assert now.pull_nm == pytest.approx(9.81 * before, rel=1e-12, abs=1e-12)
    assert now.spare_nm == pytest.approx(9.81 * (behind - before), rel=1e-9)
    assert now.strap_n == pytest.approx(9.81 * max(0.0, before - behind), rel=1e-9)
    alone = pieces[:6]
    assert now.centre_m == pytest.approx(sum(kg * at for kg, at in alone) / sum(kg for kg, _ in alone), rel=1e-9)


def test_the_child_it_names_just_tips_it() -> None:
    for child, kg in (("still", FIGURES.still_kg), ("climbs", FIGURES.climbing_kg)):
        assert kg is not None
        there = drawers_figures(replace(PAGE, child_kg=kg, child=child))
        assert there.spare_nm == pytest.approx(0, abs=1e-9)
    shut = drawers_figures(replace(CLIMBER, open=0))
    assert shut.still_kg is None and shut.climbing_kg is None and shut.child_nm == 0
    assert drawers_figures(replace(PAGE, open=5)).climbing_kg == 0


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"open": 6}, "five drawers"),
        ({"open": 1.5}, "five drawers"),
        ({"child": "jumps"}, "still or climbs"),
        ({"reach_m": 0.36}, "0.1 to 0.35 m"),
        ({"clothes_kg": -1.0}, "0 to 12 kg"),
        ({"depth_m": math.nan}, "0.35 to 0.6 m"),
        ({"body_kg": 9.0}, "10 to 60 kg"),
        ({"child_kg": 31.0}, "0 to 30 kg"),
    ],
)
def test_the_engine_refuses_what_it_cannot_answer(change: dict[str, float | str], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)


def test_the_page_s_checks_hold() -> None:
    found = {r.key: r for r in results("drawers")}
    assert list(found) == ["climbs", "fills", "centre", "half", "child", "strap"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    shown = {key: f"{r.measured:.1f}" for key, r in found.items() if key != "centre"}
    assert shown == {"climbs": "108.5", "fills": "67.7", "half": "2.5", "child": "15.8", "strap": "80.6"}
    assert f"{found['centre'].measured:.3f}" == "0.117"
    assert [r.key for r in found.values() if r.derived] == ["child", "strap"]
