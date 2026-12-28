"""Riders in the slipstream (the page ``slipstream``): the table against the averages its source prints, the figures the page's texts
state, the speed against Cardano's formula, the limits, the refusals and the checks."""

import itertools
import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import drafting as engine
from staunlabor.domain.experiments.drafting import Setup, figures, power_w, shares, speed_kmh

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/slipstream"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()
#: Blocken and others 2018, Figures 9 to 13, the right column: the mean drag of two to nine riders, % of a lone rider's.
AVERAGES_PCT = (
    (80.9, 70.2, 63.4, 58.9, 55.8, 53.4, 51.6, 50.2),
    (81.2, 70.7, 64.1, 59.6, 56.5, 54.2, 52.4, 51.1),
    (82.0, 71.8, 65.7, 61.5, 58.6, 56.4, 54.8, 53.4),
    (82.8, 73.4, 67.5, 63.6, 60.9, 58.8, 57.3, 56.1),
    (85.4, 77.9, 73.7, 71.0, 69.2, 67.9, 66.9, 66.2),
)
#: The same paper, section 3.5: the lone rider's drag at 15 m/s, N, in the wind tunnel and computed; Fig. 7a: the second of four, read off.
TUNNEL_N = 33.43
COMPUTED_N = 33.60
SECOND_TUNNEL_N = 18.6
SECOND_COMPUTED_N = 20.8
#: The same paper, section 5: the mean drag in two packs of 121 riders, %.
PACKS_PCT = (21.1, 21.9)
#: McCole and others 1990: the oxygen spared behind one, two or four riders at 40 km/h, %, and its scatter.
OXYGEN_PCT = (27, 7)
#: The same: at the back of a group of eight.
OXYGEN_EIGHT_PCT = (39, 6)
#: Broker, Kyle and Burke 1999: the power at each place at 60 km/h, W, and as they print it, % of the first's.
TRACK_W = (607, 430, 389, 389)
TRACK_PCT = (100, 70.8, 64.1, 64.0)


def test_the_page_starts_with_four_15_cm_apart() -> None:
    assert (PAGE.gap_m, PAGE.riders, PAGE.speed_km_h) == (0.15, 4, 40)
    assert (engine.MASS_KG, engine.ROLLING, engine.AIR_KG_M3, engine.HALVINGS) == (80, 0.005, 1.225, 60)
    assert 15 * 3.6 == 54


def test_the_table_has_the_averages_its_source_prints() -> None:
    """A slip of one digit in the first two places would show: the source's own averages are rounded to a tenth."""
    for gap, lines, averages in zip(engine.GAPS_M, engine.DRAG_PCT, AVERAGES_PCT, strict=True):
        assert [len(line) for line in lines] == list(range(2, 10))
        for line, average in zip(lines, averages, strict=True):
            assert sum(line) / len(line) == pytest.approx(average, abs=0.061), gap
            assert figures(Setup(gap, len(line))).drag_pct == pytest.approx(line)


def test_the_drag_area_is_the_wind_tunnels() -> None:
    assert f"{2 * TUNNEL_N / (engine.AIR_KG_M3 * 15**2):.4f}" == f"{engine.DRAG_AREA_M2:.4f}"
    drag = power_w(1, 54) / 15 - engine.ROLLING * engine.MASS_KG * engine.G
    assert drag == pytest.approx(TUNNEL_N, abs=0.01)
    # The second of four, computed, is the table's share of the lone rider's computed drag.
    assert shares(0.15, 4)[1] * COMPUTED_N == pytest.approx(SECOND_COMPUTED_N, abs=0.05)
    assert f"{SECOND_TUNNEL_N:.0f} {SECOND_COMPUTED_N:.0f}" == "19 21"


def test_what_the_places_save() -> None:
    shown = figures(PAGE)
    assert (
        f"{shown.drag_pct[1]:.0f} {shown.power_w[1]:.0f} {shown.alone_w:.0f} {shown.power_w[3]:.0f}" == "62 170 247 139"
    )
    assert f"{shown.second_saves_pct:.0f} {shown.last_saves_pct:.0f} {shown.air_pct:.0f}" == "31 44 79"
    assert f"{100 - shown.drag_pct[0]:.1f}" == "2.4"
    assert f"{figures(replace(PAGE, gap_m=5)).drag_pct[1]:.0f}" == "71"
    # Air at that speed gives a lone rider the second one's drag.
    assert (shown.air_pct / 100) ** 2 == pytest.approx(shown.drag_pct[1] / 100)
    # A good third of the drag, the summary's "just under two thirds" left, for two as for four.
    for n in range(2, 10):
        assert 100 / 3 < 100 - figures(Setup(riders=n)).drag_pct[1] < 40


def test_the_tyres_have_nothing_from_it() -> None:
    assert f"{power_w(0, 40):.0f}" == "44"
    assert f"{100 * power_w(0, 40) / power_w(1, 40):.0f} {100 * power_w(0, 20) / power_w(1, 20):.0f}" == "18 46"
    slow, fast = (figures(replace(PAGE, speed_km_h=v)).second_saves_pct for v in (20, 60))
    assert f"{slow:.0f} {fast:.0f}" == "21 35"


def test_taking_turns_makes_them_faster_but_not_twice_as_fast() -> None:
    four, nine = figures(PAGE), figures(Setup(riders=9))
    assert f"{four.mean_pct:.0f} {four.group_km_h:.1f}" == "64 45.9"
    assert f"{nine.mean_pct:.0f} {nine.group_km_h:.1f} {100 * (nine.group_km_h / 40 - 1):.0f}" == "51 49.2 23"
    assert four.mean_w == pytest.approx(power_w(four.mean_pct / 100, 40))
    # At that speed the riders' powers, averaged over the places, are the lone rider's at 40 km/h.
    there = [power_w(share, four.group_km_h) for share in shares(0.15, 4)]
    assert sum(there) / 4 == pytest.approx(four.alone_w)
    assert speed_kmh(1, power_w(1, 33)) == pytest.approx(33)


def test_who_has_it_easiest() -> None:
    """Up to five the last; in longer lines at the computed gaps mostly the last but one or the one before."""
    for gap in (*engine.GAPS_M, 0.1, 0.3, 2.0):
        for n in range(2, 6):
            assert figures(Setup(gap, n)).easiest == n
    behind = [n - figures(Setup(gap, n)).easiest for gap in engine.GAPS_M for n in range(6, 10)]
    assert max(behind) == 2
    assert sum(1 for places in behind if places in (1, 2)) >= 18


def test_against_riders_on_the_road_and_the_track() -> None:
    pair, pursuit = figures(Setup(riders=2)), figures(replace(PAGE, speed_km_h=60))
    assert OXYGEN_PCT[0] - OXYGEN_PCT[1] < pair.second_saves_pct < sum(OXYGEN_PCT)
    assert f"{pair.second_saves_pct:.0f}" == "29"
    # Behind two and behind four the model saves more; the riders did not.
    assert [f"{figures(Setup(riders=n)).last_saves_pct:.0f}" for n in (3, 5)] == ["39", "46"]
    # At the back of eight they spared more, yet less than the model's last of eight.
    assert OXYGEN_EIGHT_PCT == (39, 6)
    last = figures(Setup(riders=8)).last_saves_pct
    assert f"{last:.0f}" == "48"
    assert last > sum(OXYGEN_EIGHT_PCT)
    assert [round(100 * w / TRACK_W[0]) for w in TRACK_W] == [round(pct) for pct in TRACK_PCT]
    shown = [100 * w / pursuit.power_w[0] for w in pursuit.power_w]
    assert f"{shown[1]:.0f} {shown[3]:.0f} {100 * pursuit.mean_w / pursuit.alone_w:.0f}" == "67 52 67"
    assert [round(pct) for pct in PACKS_PCT] == [21, 22]


def test_between_the_computed_gaps_the_line_is_straight_over_the_logarithm() -> None:
    middle = math.sqrt(0.15 * 0.5)
    ends = zip(shares(0.15, 5), shares(0.5, 5), strict=True)
    assert shares(middle, 5) == pytest.approx([(a + b) / 2 for a, b in ends])


def test_a_wider_gap_never_helps_and_a_faster_ride_always_costs() -> None:
    gaps = [0.05 * 100 ** (k / 60) for k in range(61)]
    gaps[-1] = 5.0
    for n in range(2, 10):
        lines = [figures(Setup(gap, n)).mean_pct for gap in gaps]
        assert all(a < b for a, b in itertools.pairwise(lines))
    powers = [figures(replace(PAGE, speed_km_h=v)).mean_w for v in range(20, 61)]
    assert all(a < b for a, b in itertools.pairwise(powers))


def test_at_every_end_of_the_sliders_the_status_line_holds() -> None:
    """Every place saves, and the group is faster than the lone rider."""
    for gap, n, v in itertools.product((0.05, 5), (2, 9), (20, 60)):
        shown = figures(Setup(gap, n, v))
        assert 12 < shown.second_saves_pct <= shown.last_saves_pct < 60
        assert v + 0.8 < shown.group_km_h < 80


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"gap_m": 0.04}, "gap_m must be 0.05 to 5"),
        ({"gap_m": math.nan}, "gap_m must be 0.05 to 5"),
        ({"riders": 10}, "riders must be 2 to 9"),
        ({"riders": 2.5}, "riders must be a whole number"),
        ({"speed_km_h": 61}, "speed_km_h must be 20 to 60"),
    ],
)
def test_a_setting_out_of_bounds_is_refused(change: dict[str, float], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)


def test_a_gap_beyond_the_table_is_refused() -> None:
    with pytest.raises(ValueError, match="gap_m must be at most 5"):
        shares(5.1, 4)


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_the_engines_figures(code: str) -> None:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words: dict[str, dict[str, str]] = json.loads(text)["experiments"]["slipstream"]
    point = "," if code in ("es", "fr", "it", "hu") else "."
    stated = {
        ("sweet", "answer"): ["15", "62", "40", "170", "247", "31", "139", "44"],
        ("sweet", "behind"): ["79", "5", "71", "2.4"],
        ("sweet", "turns"): ["64", "247", "40", "45.9"],
        ("sweet", "speed"): ["51", "49.2", "23"],
        ("model", "power_numbers"): ["40", "44", "247", "18", "20", "46", "21", "60", "35"],
        ("at", "line"): ["15"],
        ("model", "measured"): ["40", "27", "7", "29", "39", "6", "48", "60", "70.8", "67", "64.0", "52"],
        ("model", "peloton"): ["121", "21", "22"],
        ("computed", "table"): ["2018", "5", "54", "33.43", "33.60", "19", "21"],
        ("computed", "left_out"): ["8", "72"],
        ("symbols", "cwA"): ["0.2426"],
    }
    for (part, key), numbers in stated.items():
        found = set(re.findall(r"\d+(?:[.,]\d+)?", words[part][key]))
        assert found == {number.replace(".", point) for number in numbers}, (part, key)


def test_the_checks_hold() -> None:
    shown = results("slipstream")
    assert [r.key for r in shown] == ["nine", "wide", "oxygen", "track", "team", "speed"]
    for r in shown:
        assert r.deviation <= r.tolerance, r.key
    # The derived one's step: the mean of the four printed shares.
    assert f"{(97.6 + 61.8 + 50.2 + 46.6) / 4:.2f} {shown[-1].expected:.1f}" == "64.05 45.9"
