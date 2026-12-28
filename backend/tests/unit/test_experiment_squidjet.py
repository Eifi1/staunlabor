"""The squid as a rocket (the page ``squidjet``): the figures its texts state, one squeeze and one refill against the momentum's balance, what
drag, more squeezes and more water do, the refusals and the check cases."""

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import squidjet as checks
from staunlabor.domain.experiments.squid_jet import (
    ALONG,
    BODY_KG,
    CYCLE_S,
    SLENDER,
    SQUEEZE_S,
    STEPS,
    WATCH_S,
    Swim,
    figures,
    length_m,
    swim_path,
)

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/squidjet"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Swim()
#: What York and others (2020) state: the jet's peaks in squid, m/s, the efficiency of adults' escape jets and of fish, %; and by how much the
#: force on Weymouth's robot exceeded its jet's push at the best moment, %.
JET_PEAKS, ADULT_JETS, FISH, ROBOT = (6.7, 11.0), 88.2, (74, 97), 30
#: Zhu and Xiao (2022), verbatim: a speed by the mantle alone, and what Webber and O'Dor pointed out.
PEAK = "According to measurements, the peak speed of Loligo opalescens is around 10 mantle lengths per second"
ENERGY = "to reach half the speed of the average fish the best performing squid may use twice the energy"


def test_the_pages_squid() -> None:
    shown = figures(PAGE)
    assert (1000 * BODY_KG, 1000 * PAGE.water * BODY_KG, PAGE.jet_m_s, SQUEEZE_S) == (350, 175, 7, 0.2)
    assert f"{100 * shown.length_m:.0f} {shown.thrust_n:.1f} {shown.thrust_weights:.1f}" == "25 6.1 1.8"
    assert f"{shown.top_m_s:.1f} {shown.top_lengths:.1f}" == "2.6 10.1"
    assert f"{shown.second_lengths:.1f} {shown.end_lengths:.1f}" == "6.4 16.1"
    assert f"{shown.work_j:.1f} {100 * shown.kept:.0f} {100 * shown.efficiency:.0f}" == "4.3 27 65"
    assert f"{swim_path(PAGE)[round(CYCLE_S / WATCH_S * STEPS)].speed_m_s:.1f}" == "1.6"
    assert (1000 * WATCH_S / STEPS, f"{CYCLE_S - SQUEEZE_S:.1f}") == (5, "0.3")


def test_the_body_displaces_its_own_mass() -> None:
    long = length_m()
    assert 1025 * math.pi / 6 * long * (long / SLENDER) ** 2 == pytest.approx(BODY_KG)


def test_without_drag_the_momentum_balance_holds_through_every_cycle() -> None:
    """The squeeze gives ``u·ln(M₀/M₁)``, the refill leaves ``M·v`` as it is, and gliding changes nothing."""
    swim = Swim(0.6, 8.0, 0.0, 4)
    path = swim_path(swim)
    empty = BODY_KG * (1 + ALONG)
    full = empty + swim.water * BODY_KG
    speed = 0.0
    for jet in range(swim.jets):
        speed += swim.jet_m_s * math.log(full / empty)
        assert path[100 * jet + 40].speed_m_s == pytest.approx(speed, rel=1e-6)
        speed *= empty / full
        assert path[100 * jet + 100].speed_m_s == pytest.approx(speed, rel=1e-6)
    assert path[-1].speed_m_s == pytest.approx(speed, rel=1e-6)


def test_the_glide_follows_the_square_law() -> None:
    path = swim_path(PAGE)
    start, end = path[100], path[-1]
    # Half ρ·C·A over all that moves, a metre: the swollen body's area is 1.5·V/L.
    slows = 0.5 * PAGE.drag * 1.5 * (1 + PAGE.water) / length_m() / (1 + PAGE.water + ALONG)
    assert end.speed_m_s == pytest.approx(start.speed_m_s / (1 + slows * start.speed_m_s * 2.5), rel=1e-9)
    assert end.way_m - start.way_m == pytest.approx(math.log(1 + slows * start.speed_m_s * 2.5) / slows, rel=1e-9)


def test_the_mantle_empties_and_fills() -> None:
    loads = [m.load_kg for m in swim_path(replace(PAGE, jets=2))]
    assert (loads[0], loads[100], loads[200], loads[-1]) == (pytest.approx(0.175),) * 4
    assert loads[40] == pytest.approx(0, abs=1e-12)
    assert loads[140] == pytest.approx(0, abs=1e-12)
    assert min(loads) >= 0


def test_each_further_squeeze_adds_less() -> None:
    tops = [figures(replace(PAGE, jets=n)).top_m_s for n in range(1, 7)]
    gains = [b - a for a, b in itertools.pairwise(tops)]
    assert all(gain > 0 for gain in gains)
    assert gains == sorted(gains, reverse=True)
    assert f"{tops[1]:.1f} {tops[5]:.1f}" == "4.0 5.2"


def test_the_faster_it_is_the_more_of_a_squeezes_gain_the_refill_takes_back() -> None:
    path = swim_path(replace(PAGE, jets=6))
    before = [path[100 * jet].speed_m_s for jet in range(7)]
    lost = [
        (path[100 * jet + 40].speed_m_s - before[jet + 1]) / (path[100 * jet + 40].speed_m_s - before[jet])
        for jet in range(6)
    ]
    assert [f"{100 * share:.0f}" for share in lost] == ["37", "66", "84", "93", "97", "99"]


def test_the_measured_peak_jets_give_a_range_of_speeds() -> None:
    low, high = (figures(replace(PAGE, jet_m_s=u)).top_lengths for u in JET_PEAKS)
    assert f"{low:.1f} {high:.1f}" == "9.7 15.7"


def same_work(swim: Swim, water: float) -> Swim:
    """One squeeze with as much work in the jet, but ``water`` thrown, as the trick's chart draws it: ``½·w·u²`` stays."""
    return Swim(water, swim.jet_m_s * math.sqrt(swim.water / water), swim.drag, 1)


def test_the_same_work_goes_further_into_speed_with_more_water_but_not_into_way() -> None:
    much, little = same_work(PAGE, 1.0), same_work(PAGE, 0.2)
    for swim in (much, little):
        assert figures(swim).work_j == pytest.approx(figures(PAGE).work_j)
    assert f"{much.jet_m_s:.1f} {little.jet_m_s:.1f}" == "4.9 11.1"
    assert f"{figures(much).top_m_s:.1f} {figures(little).top_m_s:.1f}" == "3.1 1.8"
    assert f"{figures(much).end_lengths:.1f}" == "15.5"
    tops = [figures(same_work(PAGE, share / 100)).top_m_s for share in range(20, 101, 5)]
    assert tops == sorted(tops)
    assert tops[-1] < 4
    # Twice the water at the same momentum: half the work.
    assert figures(replace(PAGE, water=1.0, jet_m_s=3.5)).work_j == pytest.approx(figures(PAGE).work_j / 2)


def test_a_blunt_body_does_not_get_far() -> None:
    assert (
        figures(replace(PAGE, drag=0.5)).end_lengths
        < figures(PAGE).end_lengths
        < figures(replace(PAGE, drag=0.0)).end_lengths
    )


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"water": 0.05}, "water must be 0.1 to 1"),
        ({"jet_m_s": math.nan}, "jet_m_s must be 1 to 12"),
        ({"drag": -0.1}, "drag must be 0 to 0.5"),
        ({"jets": 7}, "jets must be 1 to 6"),
        ({"jets": 1.5}, "whole number"),
    ],
)
def test_it_refuses_what_the_page_does_not_give(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_the_checks_hold_and_have_the_values_the_docs_state() -> None:
    held = {r.key: r for r in results("squidjet")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert [r.key for r in held.values() if r.derived] == ["rocket", "refill", "steps"]
    said = {
        "thrust": "6.125",
        "efficiency": "0.647",
        "rocket": "2.623",
        "refill": "1.803",
        "steps": "16.066",
    }
    assert {key: f"{r.measured:.3f}" for key, r in held.items()} == said
    quotes = " ".join(source.quote for case in checks.CASES for source in case.sources)
    for figure in ("6.7–11 m/s", "m/10", "0.05"):
        assert figure in quotes
    assert "around 10 mantle lengths" in PEAK and "may use twice" in ENERGY


@pytest.mark.parametrize("code", CODES)
def test_the_figures_stand_in_every_language(code: str) -> None:
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]["squidjet"]
    comma = code in ("es", "fr", "it", "hu")

    def has(text: str, *said: str) -> None:
        for figure in said:
            assert (figure.replace(".", ",") if comma else figure) in text, f"{code}: {figure}"

    model, sweet, computed = words["model"], words["sweet"], words["computed"]
    has(model["numbers"], "350", "25", "175", "0.2", "7", "6.1", "1.8", "2.6", "10.1", "1.6", "6.4", "16.1")
    has(model["again"], "4.0", "5.2")
    has(model["measured"], "10", "11", "9.7", "15.7", f"{JET_PEAKS[0]}")
    has(model["chosen"], "350", "0.2", "7")
    has(sweet["answer"], f"{SQUEEZE_S}")
    has(sweet["price"], "4.3", "27")
    has(sweet["same"], "4.9", "3.1", "2.6", "20", "11.1", "1.8", "15.5", "16.1")
    has(sweet["fish"], f"{ADULT_JETS:.0f}", *(str(share) for share in FISH))
    has(computed["steps"], str(STEPS), "5", "0.05")
    has(computed["left_out"], str(ROBOT))
