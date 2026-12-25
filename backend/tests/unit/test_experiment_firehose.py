"""The fire hose's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the B nozzle at 5 bar, its 12.1 kg a second at 31.7 m/s,
its 383 N; twice the pressure times the opening; the shut nozzle that does not push; the same water through 16, 22 and
30 mm; the hose's pull; one to three people; Chin, Sunderland and Jomaas's own figures; the German nozzles' water; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import hose_recoil as engine

pytestmark = pytest.mark.unit

PAGE = engine.Nozzle()


def test_the_b_nozzle_sends_12_kg_a_second_away_at_114_km_h_and_pushes_with_383_n():
    f = engine.figures(PAGE)
    assert (PAGE.pressure_bar, PAGE.jet_mm, PAGE.hose_mm, PAGE.people, PAGE.open) == (5.0, 22.0, 75.0, 1, True)
    assert f"{f.flow_kg_s:.1f}" == "12.1" and f"{f.flow_l_min:.0f}" == "724"
    assert f"{f.speed_m_s:.1f}" == "31.7" and f"{f.speed_m_s * 3.6:.0f}" == "114"
    assert f"{f.push_n:.0f}" == "383" and f"{f.push_kg:.0f}" == "39"
    # Water a second times its speed.
    assert f.push_n == pytest.approx(f.flow_kg_s * f.speed_m_s, rel=1e-12)


def test_the_push_is_a_little_more_than_twice_the_pressure_times_the_opening():
    f = engine.figures(PAGE)
    assert f"{f.plug_n:.0f}" == "190"
    # 0.7 % over twice: the water already moves in the hose.
    assert f"{100 * (f.push_n / (2 * f.plug_n) - 1):.1f}" == "0.7"
    # In a narrow hose much more: the C hose of 42 mm with the widest jet.
    narrow = engine.figures(replace(PAGE, hose_mm=42.0, jet_mm=30.0))
    assert f"{narrow.push_n / narrow.plug_n:.1f}" == "2.7"


def test_bernoulli_holds_between_the_hose_and_the_jet():
    for nozzle in (PAGE, replace(PAGE, hose_mm=42.0, jet_mm=30.0), replace(PAGE, pressure_bar=1.0, jet_mm=8.0)):
        f = engine.figures(nozzle)
        in_hose = f.flow_kg_s / 1000 / engine.area_m2(nozzle.hose_mm)
        assert 500 * (f.speed_m_s**2 - in_hose**2) == pytest.approx(nozzle.pressure_bar * 1e5, rel=1e-12)


def test_the_push_is_what_the_hose_s_pull_leaves_over_whatever_the_bend():
    """Along the jet, the nozzle with its water: the hands' push and the pressure in the hose drive forwards, the hose
    pulls back, and the momentum that leaves is more than what comes in."""
    f = engine.figures(PAGE)
    hose = engine.area_m2(75.0)
    comes_in = f.flow_kg_s**2 / 1000 / hose
    assert f.push_n + 5e5 * hose - f.tension_n == pytest.approx(f.flow_kg_s * f.speed_m_s - comes_in, rel=1e-12)
    assert f"{f.tension_n:.0f}" == "2242"


def test_a_shut_nozzle_does_not_push_though_the_hose_still_pulls():
    shut = engine.figures(replace(PAGE, open=False))
    assert shut.push_n == shut.flow_l_min == shut.speed_m_s == shut.lean_m == 0.0
    assert shut.within and shut.needed == 0
    assert f"{shut.tension_n:.0f}" == "2209"


def test_the_same_water_pushes_less_through_a_wider_opening_and_needs_less_pressure():
    by_jet = {d: engine.same_water(PAGE, d) for d in (16.0, 22.0, 30.0)}
    assert [f"{s.push_n:.0f}" for s in by_jet.values()] == ["724", "383", "206"]
    assert [f"{s.speed_m_s:.0f}" for s in by_jet.values()] == ["60", "32", "17"]
    assert [f"{s.pressure_bar:.1f}" for s in by_jet.values()] == ["18.0", "5.0", "1.4"]
    # Half the speed, half the push.
    for s in by_jet.values():
        assert s.push_n / s.speed_m_s == pytest.approx(engine.figures(PAGE).flow_kg_s, rel=1e-12)


def test_the_same_water_is_what_the_other_nozzle_lets_out_at_that_pressure():
    for jet in (19.0, 26.0, 30.0):
        other = engine.same_water(PAGE, jet)
        again = engine.figures(replace(PAGE, jet_mm=jet, pressure_bar=other.pressure_bar))
        assert again.push_n == pytest.approx(other.push_n, rel=1e-12)
        assert again.flow_l_min == pytest.approx(engine.figures(PAGE).flow_l_min, rel=1e-12)


def test_one_person_leans_49_cm_two_24_three_16():
    leans = [engine.figures(replace(PAGE, people=n)) for n in (1, 2, 3)]
    assert [f"{100 * f.lean_m:.0f}" for f in leans] == ["49", "24", "16"]
    assert [f"{f.each_n:.0f}" for f in leans] == ["383", "191", "128"]
    assert [f.within for f in leans] == [False, True, True]
    # By 334 N each two would do; the rule asks for three.
    assert leans[0].needed == 2
    assert engine.ALONE_N == 334.0 and engine.PERSON_KG == 80.0 and engine.GRIP_M == 1.0


def test_the_c_nozzle_pushes_with_113_n():
    f = engine.figures(engine.Nozzle(jet_mm=12.0, hose_mm=52.0))
    assert f"{f.push_n:.0f}" == "113" and f.needed == 1 and f"{f.flow_l_min:.0f}" == "215"


def test_the_german_nozzles_let_out_what_their_standard_asks_at_5_bar():
    """Wikipedia (de), "Mehrzweckstrahlrohr": BM and CM with and without the tip, L/min."""
    for jet, hose, low, high in ((16, 75, 335, 395), (22, 75, 565, 775), (9, 52, 105, 125), (12, 52, 170, 230)):
        assert low < engine.figures(engine.Nozzle(jet_mm=float(jet), hose_mm=float(hose))).flow_l_min < high


def test_chin_sunderland_and_jomaas_s_table_in_its_own_inches():
    """7/8 and 15/16 inch on a 1 3/4 inch hose at 345 kPa: 285 and 335 N by their equation 10."""
    inch = 25.4
    for width, push in ((7 / 8, 285.0), (15 / 16, 335.0)):
        nozzle = engine.Nozzle(pressure_bar=3.45, jet_mm=width * inch, hose_mm=1.75 * inch)
        assert engine.figures(nozzle).push_n == pytest.approx(push, abs=0.6)


def test_the_push_doubles_with_the_pressure():
    twice = engine.figures(replace(PAGE, pressure_bar=10.0))
    assert twice.push_n == pytest.approx(2 * engine.figures(PAGE).push_n, rel=1e-12)
    assert f"{twice.push_n:.0f}" == "766" and twice.needed == 3
    assert twice.flow_l_min == pytest.approx(math.sqrt(2) * engine.figures(PAGE).flow_l_min, rel=1e-12)


def test_the_sliders_ends():
    least = engine.figures(engine.Nozzle(pressure_bar=1.0, jet_mm=8.0))
    most = engine.figures(engine.Nozzle(pressure_bar=10.0, jet_mm=30.0, hose_mm=42.0))
    assert f"{least.push_n:.0f}" == "10" and f"{most.push_n:.0f}" == "1911"


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"pressure_bar": 0.9}, "pressure, bar, is 1 to 10"),
        ({"pressure_bar": math.nan}, "pressure, bar, is 1 to 10"),
        ({"jet_mm": 31.0}, "jet, mm, is 8 to 30"),
        ({"hose_mm": 41.0}, "hose, mm, is 42 to 75"),
        ({"people": 0}, "one to 3 people"),
        ({"people": 4}, "one to 3 people"),
    ],
)
def test_what_the_engine_refuses(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **change)


def test_the_checks_hold_and_say_these_figures():
    found = {r.key: r for r in results("firehose")}
    assert all(r.deviation <= r.tolerance for r in found.values())
    shown = {key: (f"{r.expected:.4g}", f"{r.measured:.4g}") for key, r in found.items()}
    assert shown == {
        "push": ("285", "279.8"),
        "tension": ("618", "626.5"),
        "alone": ("334", "334.2"),
        "flow": ("400", "381.9"),
        "wider": ("206", "206"),
        "lean": ("0.1627", "0.1627"),
    }
    assert f"{found['alone'].setting['pressure_bar']:.2f}" == "3.53"
    assert [key for key, r in found.items() if r.derived] == ["wider", "lean"]


def test_the_checks_words_worked_by_hand():
    small = engine.figures(engine.Nozzle(pressure_bar=3.45, hose_mm=44.0))
    large = engine.figures(engine.Nozzle(pressure_bar=3.45, jet_mm=24.0, hose_mm=44.0))
    assert f"{small.push_n:.0f}" == "280" and f"{large.tension_n:.0f}" == "626" and f"{large.flow_l_min:.0f}" == "747"
    assert f"{engine.figures(engine.Nozzle(jet_mm=16.0)).flow_l_min:.0f}" == "382"
    assert f"{383 * (22 / 30) ** 2:.0f}" == "206"
    assert f"{80 * engine.G0:.0f}" == "785" and f"{128 / 785:.2f}" == "0.16"
