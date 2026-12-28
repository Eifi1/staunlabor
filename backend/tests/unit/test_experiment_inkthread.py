"""The thread in the pipe tears (the page ``inkthread``): the figures its texts state, the borders of the thread's three states with both
inflows, the losses against their written-out forms, the refusals and the checks."""

import json
import math
import re
from dataclasses import astuple, replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import pipe_transition as engine
from staunlabor.domain.experiments.pipe_transition import Flow, outcome

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/inkthread"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Flow()
FAST = replace(PAGE, speed_m_s=0.3)
#: Mukund and Hof (arXiv 1709.06372): patches die out at the first, and go on at the second.
MUKUND_HOF = (2020, 2060)


def _words(code: str) -> dict[str, dict[str, str]]:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words: dict[str, dict[str, str]] = json.loads(text)["experiments"]["inkthread"]
    return words


def _reynolds_share(celsius: float) -> float:
    """Reynolds's ``P``: the viscosity at ``celsius`` as a share of that at 0 °C."""
    return 1 / (1 + 0.0336793 * celsius + 0.000220992 * celsius**2)


def test_the_page_starts_with_a_straight_thread() -> None:
    assert astuple(PAGE) == (20, 0.05, 20, "ordinary")
    shown = outcome(PAGE)
    assert (shown.state, shown.torn_pa_m) == ("straight", None)
    assert f"{shown.reynolds:.0f} {shown.straight_to_m_s:.3f} {shown.torn_from_m_s:.3f}" == "994 0.116 0.201"
    assert f"{shown.viscosity_mpa_s:.2f} {shown.litres_min:.2f} {shown.straight_pa_m:.1f}" == "1.00 0.94 4.0"


def test_the_three_buttons_give_a_straight_thread_patches_and_a_torn_one() -> None:
    assert [outcome(replace(PAGE, speed_m_s=v)).state for v in (0.05, 0.15, 0.3)] == ["straight", "patches", "torn"]


@pytest.mark.parametrize(("inflow", "low", "high"), [("ordinary", 2300, 4000), ("calm", 13000, 13000)])
def test_the_state_changes_at_the_borders(inflow: str, low: float, high: float) -> None:
    shown = outcome(replace(PAGE, inflow=inflow))
    for border, reynolds, under, over in (
        (shown.straight_to_m_s, low, "straight", "torn" if inflow == "calm" else "patches"),
        (shown.torn_from_m_s, high, "straight" if inflow == "calm" else "patches", "torn"),
    ):
        assert outcome(replace(PAGE, inflow=inflow, speed_m_s=border)).reynolds == pytest.approx(reynolds)
        assert outcome(replace(PAGE, inflow=inflow, speed_m_s=0.999 * border)).state == under
        assert outcome(replace(PAGE, inflow=inflow, speed_m_s=1.001 * border)).state == over


def test_a_bucket_at_the_border_takes_four_and_a_half_minutes() -> None:
    edge = outcome(replace(PAGE, speed_m_s=outcome(PAGE).straight_to_m_s))
    assert f"{edge.litres_min:.1f} {10 / edge.litres_min:.1f}" == "2.2 4.6"


def test_half_the_width_takes_twice_the_speed() -> None:
    narrow, page = (outcome(Flow(width_mm=mm)).straight_to_m_s for mm in (10, 20))
    assert f"{narrow:.2f} {page:.2f}" == "0.23 0.12"
    assert narrow == pytest.approx(2 * page)


def test_warm_water_tears_the_thread_sooner() -> None:
    cool, warm = (outcome(Flow(speed_m_s=0.1, water_c=c)) for c in (20, 50))
    assert (cool.state, warm.state) == ("straight", "patches")
    assert f"{cool.reynolds:.0f} {warm.reynolds:.0f}" == "1989 3658"
    assert 0.5 < warm.viscosity_mpa_s / cool.viscosity_mpa_s < 0.56


def test_the_same_water_can_do_both() -> None:
    torn, calm = outcome(FAST), outcome(replace(FAST, inflow="calm"))
    assert (torn.state, calm.state) == ("torn", "straight")
    assert torn.reynolds == calm.reynolds
    assert f"{calm.straight_pa_m:.1f} {torn.torn_pa_m:.1f}" == "24.1 80.8"


def test_twice_the_speed_costs_twice_as_much_or_three_point_four_times() -> None:
    twice = outcome(replace(PAGE, speed_m_s=0.6))
    once = outcome(FAST)
    assert twice.straight_pa_m == pytest.approx(2 * once.straight_pa_m)
    assert twice.torn_pa_m is not None and once.torn_pa_m is not None
    assert f"{twice.torn_pa_m:.1f} {twice.torn_pa_m / once.torn_pa_m:.1f}" == "271.9 3.4"


@pytest.mark.parametrize("flow", [FAST, Flow(50, 1, 50), Flow(7, 0.9, 15), Flow(33, 0.2, 35)])
def test_the_losses_agree_with_their_written_out_forms(flow: Flow) -> None:
    shown = outcome(flow)
    eta, width = shown.viscosity_mpa_s * 1e-3, flow.width_mm * 1e-3
    assert f"{engine.BLASIUS / 2:.4f}" == "0.1582"
    assert shown.straight_pa_m == pytest.approx(32 * eta * flow.speed_m_s / width**2)
    torn = 0.1582 * 998**0.75 * eta**0.25 * flow.speed_m_s**1.75 / width**1.25
    assert shown.torn_pa_m == pytest.approx(torn)


def test_a_torn_thread_always_costs_more_and_blasius_holds_over_the_sliders() -> None:
    for width, speed, water in ((50, 1, 50), (5, 1, 10), (50, 0.1, 10), (20, 0.21, 20)):
        shown = outcome(Flow(width, speed, water))
        assert shown.reynolds < 100_000
        if shown.torn_pa_m is not None:
            assert shown.torn_pa_m > 2.4 * shown.straight_pa_m


def test_reynolds_own_borders_lie_where_the_page_says() -> None:
    for celsius in (10, 20):
        eta = outcome(replace(PAGE, water_c=celsius)).viscosity_mpa_s
        # v·D from his formulas, m²/s, over the water's ν: the lead pipes' 278, the glass pipes' 43.79.
        lead, glass = (_reynolds_share(celsius) / k / (eta * 1e-3 / engine.DENSITY) for k in (278, 43.79))
        assert lead == pytest.approx(2000, rel=0.03)
        assert glass == pytest.approx(engine.CALM_BELOW, rel=0.02)
    assert MUKUND_HOF[0] < engine.STRAIGHT_BELOW < engine.TORN_FROM


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"width_mm": 4.9}, "width_mm must be 5 to 50"),
        ({"speed_m_s": 0}, "speed_m_s must be 0.02 to 1"),
        ({"speed_m_s": math.nan}, "speed_m_s must be 0.02 to 1"),
        ({"water_c": 51}, "water_c must be 10 to 50"),
        ({"inflow": "wild"}, "inflow must be ordinary or calm"),
    ],
)
def test_what_is_out_of_bounds_is_refused(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=re.escape(says)):
        replace(PAGE, **change)


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_same_figures(code: str) -> None:
    words = _words(code)
    comma = code in ("es", "fr", "it", "hu")
    stated = {
        ("sweet", "answer"): ["2300", "10", "0.23", "20", "0.12", "0.1", "1989", "50", "3658"],
        ("sweet", "push"): ["13000", "0.3", "24.1", "80.8"],
        ("model", "edge"): ["2300", "20", "0.116"],
        ("model", "borders"): ["2300", "4000", "13000"],
        ("model", "measured"): ["2000", *map(str, MUKUND_HOF)],
        ("model", "numbers"): ["2.2", "10", "4.6", "3.4", "80.8", "0.3", "271.9", "0.6"],
        ("model", "friction"): ["100000"],
        ("computed", "closed"): ["998"],
        ("computed", "drawn"): ["30"],
    }
    for (part, key), figures in stated.items():
        # The thousands' separators out: a space or, in English and Chinese, a comma.
        text = re.sub(r"(?<=\d) (?=000)" if comma or code == "de-CH" else r"(?<=\d),(?=\d{3})", "", words[part][key])
        found = set(re.findall(r"\d+(?:,\d+)?" if comma else r"\d+(?:\.\d+)?", text))
        assert {f.replace(".", ",") if comma else f for f in figures} <= found, f"{part}.{key}"


def test_the_checks_hold() -> None:
    shown = results("inkthread")
    assert [r.key for r in shown] == ["number", "edge", "calm", "straight", "torn", "slope"]
    for r in shown:
        assert r.deviation <= r.tolerance, r.key
    assert [f"{r.expected:.3g}" for r in shown] == ["996", "0.136", "0.627", "4.01", "80.8", "1.72"]
    # What the cases' words say of the differences.
    assert f"{100 * shown[0].deviation:.1f} {100 * shown[5].deviation:.1f}" == "0.2 1.6"
    assert shown[2].deviation < 0.02
