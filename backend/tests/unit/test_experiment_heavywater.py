"""The sinking ice cube's engine against its sources and the figures its page states.

Every figure in the page's sentences is asserted here, and that the German sentence has it: the densities, the share that
hovers, the glass in which no cube sinks, the molecules, the litres, the speed; the refusals; and the checks.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import heavy_water as engine
from staunlabor.domain.experiments import heavywater_figures as figures

pytestmark = pytest.mark.unit

PAGE = engine.Glass()
ORDINARY = figures(engine.Glass(0.0, 0.0))
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/heavywater/de-CH.json"

#: Readings the page quotes and does not compute: Maitra and Zare 2016 (the rise, 3.8 °C), Wikipedia, "Heavy water" (not
#: radioactive, reactors) and "Deuterium" (Urey, Brickwedde's five litres).
QUOTED = {
    "model.melt": ("3.8 °C", "in Wasser von 0 °C taut er nicht"),
    "model.history": ("Ende 1931", "fünf Liter flüssigen Wasserstoff auf einen Milliliter", "nicht radioaktiv"),
}


def said(key: str) -> str:
    """The page's German sentence, its spaces plain."""
    text = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["heavywater"]
    for part in key.split("."):
        text = text[part]
    return str(text).replace("\u00a0", " ")


def of(cube: float, glass: float) -> engine.HeavywaterFigures:
    return figures(engine.Glass(cube, glass))


def test_a_cube_of_heavy_water_sinks_in_ordinary_water_and_an_ordinary_one_floats():
    heavy = figures(PAGE)
    assert heavy.fate == "sinks" and ORDINARY.fate == "floats"
    found = [f"{x:.1f}" for x in (heavy.cube_kg_m3, heavy.glass_kg_m3, ORDINARY.cube_kg_m3)]
    assert found == ["1017.5", "999.8", "916.7"] and all(x in said("model.intro") for x in found)
    assert f"{ORDINARY.submerged_pct:.1f}" == "91.7" and "91.7 %" in said("model.float")


def test_the_densities_are_the_sources_four():
    # The mixture's formula gives its two ends back.
    ends = (of(0, 0).glass_kg_m3, of(0, 0).cube_kg_m3, of(0, 100).glass_kg_m3, of(100, 0).cube_kg_m3)
    assert ends == pytest.approx((999.84, 916.72, 1105.46, 1017.5), rel=1e-12)
    for words in ("999.84", "916.72", "1105.46", "1017.5"):
        assert words in said("computed.source")


def test_the_neutrons_add_11_per_cent_of_mass_and_hardly_any_room():
    heavier = engine.HEAVY_G_MOL / engine.LIGHT_G_MOL
    denser = engine.HEAVY_ICE_KG_M3 / engine.ICE_KG_M3
    assert (f"{100 * (heavier - 1):.0f}", f"{100 * (heavier - 1):.1f}") == ("11", "11.2")
    assert f"{100 * (denser - 1):.1f}" == "11.0" and f"{100 * (heavier / denser - 1):.2f}" == "0.16"
    assert "11 % mehr" in said("model.neutron")
    for words in ("11.2 %", "11.0 %", "0.16 % mehr Raum"):
        assert words in said("model.places")


def test_freezing_takes_less_than_the_neutrons_give():
    freezing = 1 - engine.ICE_KG_M3 / engine.WATER_KG_M3
    ahead = engine.HEAVY_ICE_KG_M3 / engine.WATER_KG_M3 - 1
    assert (f"{100 * freezing:.1f}", f"{100 * ahead:.1f}") == ("8.3", "1.8")
    for words in ("8.3 %", "11.0 %", "1.8 % dichter"):
        assert words in said("sweet.race")


def test_a_cube_hovers_in_ordinary_water_at_82_and_a_half_per_cent():
    hover = ORDINARY.hover_pct
    assert hover is not None and f"{hover:.1f}" == "82.5"
    exact = of(hover, 0.0)
    assert exact.cube_kg_m3 == pytest.approx(exact.glass_kg_m3, rel=1e-12) and exact.fate == "hovers"
    assert [of(hover + d, 0.0).fate for d in (-0.5, 0.5)] == ["floats", "sinks"]
    assert "82.5 %" in said("model.balance") and "ein halbes Prozent" in said("model.balance")
    assert "82.5 %" in said("computed.hover")


def test_in_a_glass_with_more_than_16_6_per_cent_no_ice_cube_sinks():
    lo, hi = 0.0, 100.0
    for _ in range(60):
        middle = (lo + hi) / 2
        lo, hi = (middle, hi) if of(100, middle).cube_kg_m3 > of(100, middle).glass_kg_m3 else (lo, middle)
    assert f"{lo:.1f}" == "16.6" and "16.6 %" in said("model.balance")
    assert of(100, lo - 0.01).hover_pct is not None and of(100, lo + 0.01).hover_pct is None
    assert all(of(cube, 17).fate == "floats" for cube in range(0, 101, 10))


def test_each_ice_floats_alike_on_its_own_water():
    assert f"{of(100, 100).submerged_pct:.1f}" == "92.0" and "92.0 %" in said("sweet.own")
    assert "91.7 %" in said("sweet.own")
    for share in range(0, 101, 5):
        assert 91.6 < of(share, share).submerged_pct < 92.1


def test_half_and_half_makes_half_hdo_and_ordinary_water_has_one_in_3200():
    half = of(50, 0)
    assert half.hdo_pct == pytest.approx(50, rel=1e-6) and f"{half.d2o_pct:.0f}" == "25"
    assert round(100 / ORDINARY.hdo_pct, -2) == 3200 and "3200" in said("model.sea")
    assert f"{engine.NATURAL * 1e6:.0f}" == "156" and "156 von einer Million" in said("model.sea")
    assert of(100, 0).hdo_pct == 0 and of(100, 0).d2o_pct == 100


def test_a_heavy_cube_holds_the_deuterium_of_159_litres():
    heavy = figures(PAGE)
    assert f"{heavy.water_l:.0f}" == "159" and "159 Litern" in said("model.sea")
    # Counted the other way: the hydrogen atoms of 159 litres, 156 heavy in a million.
    atoms = 2 * heavy.water_l * engine.WATER_KG_M3 / engine.LIGHT_G_MOL * engine.NATURAL
    assert atoms == pytest.approx(2 * heavy.cube_g / engine.HEAVY_G_MOL)
    # An ordinary cube holds as much as the water it is made of.
    assert ORDINARY.water_l * engine.WATER_KG_M3 == pytest.approx(ORDINARY.cube_g)


def test_the_heavy_cube_is_down_after_a_second_at_nearly_10_centimetres_a_second():
    heavy = figures(PAGE)
    assert f"{100 * heavy.speed_m_s:.0f}" == "10" and heavy.arrive_s is not None and f"{heavy.arrive_s:.0f}" == "1"
    assert "10 cm/s" in said("computed.speed") and "nach einer Sekunde" in said("computed.speed")
    assert engine.DRAG == 1.05 and "1.05" in said("computed.speed")
    assert (engine.EDGE_M, engine.DEPTH_M) == (0.03, 0.12)
    assert "3 cm Kante" in said("play.caption") and "12 cm tief" in said("play.caption")


@pytest.mark.parametrize("shares", [(100.0, 0.0), (0.0, 0.0), (83.0, 0.0), (50.0, 50.0)])
def test_the_way_obeys_newtons_law_step_by_step(shares: tuple[float, float]):
    glass = engine.Glass(*shares)
    f = figures(glass)
    volume, area = engine.EDGE_M**3, engine.EDGE_M**2
    pull = (f.cube_kg_m3 - f.glass_kg_m3) * volume * engine.GRAVITY_M_S2
    mass = (f.cube_kg_m3 + engine.ADDED * f.glass_kg_m3) * volume
    assert f.arrive_s is not None
    n = 20_000
    until = 0.9 * f.arrive_s
    dt, v, z = until / n, 0.0, engine.DEPTH_M / 2
    for _ in range(n):
        half = v + dt / 2 * (pull - 0.5 * f.glass_kg_m3 * engine.DRAG * area * v * abs(v)) / mass
        v += dt * (pull - 0.5 * f.glass_kg_m3 * engine.DRAG * area * half * abs(half)) / mass
        z += dt * half
    assert engine.depth_m(glass, until) == pytest.approx(z, abs=1e-6)


def test_the_cube_comes_to_rest_on_the_bottom_or_at_the_surface():
    for cube, glass in ((100, 0), (0, 0), (83, 0), (0, 100), (100, 100)):
        setup, f = engine.Glass(cube, glass), of(cube, glass)
        assert f.arrive_s is not None and f.arrive_s < engine.MOST_S
        rest = engine.depth_m(setup, engine.MOST_S)
        assert engine.depth_m(setup, f.arrive_s) == pytest.approx(rest, abs=1e-12)
        deep = engine.DEPTH_M - 0.015 if f.fate == "sinks" else engine.EDGE_M * (f.submerged_pct / 100 - 0.5)
        assert rest == pytest.approx(deep)
        assert engine.depth_m(setup, 0.0) == pytest.approx(engine.DEPTH_M / 2)


def test_nothing_moves_a_cube_exactly_as_dense_as_the_water(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setattr(engine, "_densities", lambda glass: (1000.0, 1000.0))
    balanced = figures(PAGE)
    assert balanced.speed_m_s == 0 and balanced.arrive_s is None and balanced.fate == "hovers"
    assert engine.depth_m(PAGE, 5.0) == engine.DEPTH_M / 2


def test_the_pull_under_water_is_the_weight_less_the_waters():
    f = figures(PAGE)
    assert f.pull_g == pytest.approx(f.cube_g - f.glass_kg_m3 * engine.EDGE_M**3 * 1000)
    assert f"{f.cube_g:.1f}" == "27.5" and f"{f.pull_g:.2f}" == "0.48"


def test_the_sentences_quote_the_readings_as_the_sources_have_them():
    for key, readings in QUOTED.items():
        for reading in readings:
            assert reading in said(key), (key, reading)


def test_the_engine_refuses_what_no_glass_is():
    for share in (-0.1, 100.1, math.nan, math.inf):
        for shares in ((share, 0.0), (0.0, share)):
            with pytest.raises(ValueError, match="0 to 100 %"):
                engine.Glass(*shares)
    for t in (-0.1, 10.1, math.nan):
        with pytest.raises(ValueError, match="0 to 10 seconds"):
            engine.depth_m(PAGE, t)


def test_the_six_checks_hold():
    found = {r.key: r for r in results("heavywater")}
    assert list(found) == ["heavy_ice", "places", "denser", "semiheavy", "half", "ordinary"]
    for r in found.values():
        assert r.deviation <= r.tolerance and not r.derived, r.key
    # The two deviations the check's words name.
    assert [f"{100 * found[k].deviation:.2f}" for k in ("places", "semiheavy")] == ["0.11", "0.11"]
