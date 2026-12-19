"""The corner reflector's engine against the geometry and the optics its page states.

Every figure in the page's catalogue sentences is asserted here: three mirrors
reversing each component in turn, whatever the order; the exhibit's box corner
returning all the light head-on, 73.9 % at 10°, 45.6 % at the page's 20°,
22.3 % at 30° and none past 54.7°; a triangle's two thirds head-on, 55.7 % of a
PMMA prism at 20°; the round fused-silica cube's 77.3 % at 10° and its
brightness halved at 13°; total reflection failing at 19.0° in a PMMA prism
tilted towards an edge, 22.8° turned half as far and never towards a face's
outer corner, 16.6° in fused silica; six beams 3.27·n·δ off the way back, 12.0′ in the PMMA prism and
17.9′ in the mirrors to reach an eye 0.85 m over the lamp at 50 m (0.97°),
Wikipedia's 0.2° at 800 feet; the diffraction disc, 2.2 cm at 50 m for a 3 mm
prism, 13.1 km at the Moon; there and back 0.33 µs and 2.57 s; the overlap
against rays traced mirror by mirror; the refusals; and the checks' figures
held to their words.
"""

from __future__ import annotations

import itertools
import math
import random

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import catseye_figures
from staunlabor.domain.experiments import corner_reflector as cr

pytestmark = pytest.mark.unit

PAGE = cr.Corner()


def _inside(point: tuple[float, float], poly: list[tuple[float, float]]) -> bool:
    n = len(poly)
    return n > 2 and all(
        (poly[(k + 1) % n][0] - poly[k][0]) * (point[1] - poly[k][1])
        - (poly[(k + 1) % n][1] - poly[k][1]) * (point[0] - poly[k][0])
        >= 0
        for k in range(n)
    )


def test_the_page_starts_at_the_exhibit_s_mirrors_20_degrees_off_50_m_away():
    assert (PAGE.kind, PAGE.tilt_deg, PAGE.turn_deg, PAGE.error_arcmin) == ("mirrors", 20.0, 0.0, 0.0)
    assert PAGE.distance_m == 50.0 and PAGE.eye_m == 0.85
    assert cr.KINDS["mirrors"].across_m == 0.3 and cr.KINDS["mirrors"].index == 1.0
    assert cr.KINDS["prism"].index == 1.4905 and cr.KINDS["moon"].index == 1.455
    assert cr.KINDS["moon"].across_m == 0.038


def test_each_mirror_reverses_one_component_three_reverse_all_in_any_order():
    d = (-0.3, -0.5, -math.sqrt(1 - 0.34))
    basis = ((1.0, 0.0, 0.0), (0.0, 1.0, 0.0), (0.0, 0.0, 1.0))
    assert cr.reflect(d, basis[0]) == (0.3, -0.5, d[2])
    for order in itertools.permutations(range(3)):
        x = d
        for i in order:
            x = cr.reflect(x, basis[i])
        assert x == pytest.approx((0.3, 0.5, -d[2]), abs=1e-15)
    # In a plane, two mirrors at right angles: the roof mirror's two components.
    assert cr.reflect(cr.reflect((0.6, -0.8, 0.0), basis[1]), basis[0]) == pytest.approx((-0.6, 0.8, 0.0))


def test_whatever_the_lamp_s_direction_the_beams_go_back_exactly():
    for tilt, turn in ((0.0, 0.0), (20.0, 0.0), (37.0, 23.0), (30.0, 170.0)):
        for kind in ("mirrors", "prism"):
            found = cr.beams(cr.Corner(kind=kind, tilt_deg=tilt, turn_deg=turn))
            assert len(found) == 6
            assert max(b.deviation_rad for b in found) < 1e-14
            assert sum(b.share for b in found) == pytest.approx(1.0, abs=1e-12)


def test_the_box_corner_returns_all_head_on_45_6_percent_at_20_degrees_none_past_54_7():
    eff = [cr.efficiency_of("mirrors", t, 0.0) for t in (0.0, 10.0, 20.0, 30.0)]
    assert eff[0] == pytest.approx(1.0, abs=1e-12)
    assert [f"{100 * e:.1f}" for e in eff[1:]] == ["73.9", "45.6", "22.3"]
    # Tilted towards the edge between mirrors 2 and 3, the lamp stands in it, grazing both, where tan θ = √2.
    assert f"{math.degrees(math.atan(math.sqrt(2))):.1f}" == "54.7"
    assert cr.efficiency_of("mirrors", 54.8, 0.0) == 0.0 and cr.efficiency_of("mirrors", 54.6, 0.0) > 0
    assert f"{100 * catseye_figures(PAGE).efficiency:.1f}" == "45.6"


def test_a_triangle_returns_two_thirds_head_on_a_pmma_prism_55_7_percent_at_20_degrees():
    assert cr.efficiency_of("prism", 0.0, 0.0) == pytest.approx(2 / 3, rel=1e-12)
    # The returned part head-on is a regular hexagon: the triangle and its image turned through the middle.
    hexagon = cr.returned("prism", cr.inside_dir(cr.Corner(kind="prism", tilt_deg=0.0)))
    assert len(hexagon) == 6
    assert f"{100 * cr.efficiency_of('prism', 20.0, 0.0):.1f}" == "55.7"
    # Glass bends the light towards the axis: it loses less than mirrors at the same tilt.
    assert cr.efficiency_of("prism", 20.0, 0.0) > cr.efficiency_of("mirrors", 20.0, 0.0)


def test_the_round_cube_follows_degnan_s_two_circles_half_as_bright_at_13_degrees():
    assert f"{100 * cr.efficiency_of('moon', 10.0, 0.0):.1f}" == "77.3"
    # Its closed form against the drawn circle's overlap, which has 96 corners.
    for tilt in (5.0, 13.0, 25.0):
        d = cr.inside_dir(cr.Corner(kind="moon", tilt_deg=tilt))
        drawn = cr.area(cr.returned("moon", d)) * math.cos(math.radians(tilt)) / cr.head_on_area("moon")
        assert drawn == pytest.approx(cr.efficiency_of("moon", tilt, 0.0), rel=2e-3)
    peak = catseye_figures(cr.Corner(kind="moon", tilt_deg=13.0)).peak
    assert f"{peak:.3f}" == "0.493"
    assert f"{cr.efficiency_of('moon', 12.5, 0.0) ** 2:.3f}" == "0.510"
    assert f"{cr.efficiency_of('moon', 13.5, 0.0) ** 2:.3f}" == "0.477"
    # A hollow round cube of the same size: half as bright at 9°, Degnan's other figure.
    tr = math.radians(9.0)
    u = math.sqrt(2) * math.tan(tr)
    hollow = 2 / math.pi * (math.acos(u) - u * math.sqrt(1 - u * u)) * math.cos(tr)
    assert f"{hollow**2:.2f}" == "0.50"


def test_total_reflection_fails_at_19_degrees_in_pmma_towards_an_edge_16_6_in_fused_silica():
    assert f"{cr.tir_limit_deg('prism', 0.0):.1f}" == "19.0"
    assert f"{cr.tir_limit_deg('prism', 30.0):.1f}" == "22.8"
    assert cr.tir_limit_deg("prism", 60.0) is None
    assert f"{cr.tir_limit_deg('moon', 0.0):.1f}" == "16.6"
    assert cr.tir_limit_deg("mirrors", 0.0) is None
    assert cr.tir_holds(cr.Corner(kind="prism", tilt_deg=18.9))
    assert not cr.tir_holds(cr.Corner(kind="prism", tilt_deg=19.1))
    assert cr.tir_holds(cr.Corner(kind="mirrors", tilt_deg=80.0))
    # The critical angle of PMMA: 42.1°.
    assert f"{math.degrees(math.asin(1 / 1.4905)):.1f}" == "42.1"


def test_six_beams_3_27_n_delta_off_the_way_back():
    for kind, n in (("mirrors", 1.0), ("prism", 1.4905), ("moon", 1.455)):
        found = cr.beams(cr.Corner(kind=kind, tilt_deg=0.0, error_arcmin=0.1))
        for b in found:
            assert b.deviation_rad == pytest.approx(4 / 3 * math.sqrt(6) * n * math.radians(0.1 / 60), rel=2e-5)
    assert f"{4 / 3 * math.sqrt(6):.2f}" == "3.27"
    # Head-on they sit on a hexagon around the lamp, one straight above it.
    found = cr.beams(cr.Corner(kind="prism", tilt_deg=0.0, error_arcmin=12.0))
    angles = sorted(round(math.degrees(math.atan2(b.up_m, b.side_m))) % 360 for b in found)
    assert angles == [30, 90, 150, 210, 270, 330]


def test_an_eye_0_85_m_over_the_lamp_at_50_m_needs_12_arcmin_in_pmma_17_9_in_mirrors():
    assert f"{cr.EYE_M:.2f}" == "0.85"
    f = catseye_figures(PAGE)
    assert f"{f.observation_deg:.2f}" == "0.97"
    assert f.deviation_deg == 0.0 and f.ring_m == 0.0
    prism = catseye_figures(cr.Corner(kind="prism", tilt_deg=0.0))
    assert f"{prism.needed_arcmin:.1f}" == "12.0"
    mirrors = catseye_figures(cr.Corner(tilt_deg=0.0))
    assert f"{mirrors.needed_arcmin:.1f}" == "17.9"
    reached = catseye_figures(cr.Corner(kind="prism", tilt_deg=0.0, error_arcmin=prism.needed_arcmin))
    assert reached.deviation_deg == pytest.approx(prism.observation_deg, rel=1e-9)
    assert f"{reached.ring_m:.2f}" == "0.85"
    # Beyond the engine's most error: none.
    assert catseye_figures(cr.Corner(kind="prism", distance_m=1.0, eye_m=5.0)).needed_arcmin is None


def test_diffraction_alone_2_2_cm_at_50_m_13_1_km_at_the_moon():
    assert f"{catseye_figures(cr.Corner(kind='prism')).airy_m * 100:.1f}" == "2.2"
    assert f"{catseye_figures(PAGE).airy_m * 1000:.2f}" == "0.22"
    moon = catseye_figures(cr.Corner(kind="moon"))
    assert f"{moon.airy_m / 1000:.1f}" == "13.1"
    assert f"{math.degrees(cr.airy_rad('moon')) * 3600:.2f}" == "3.52"
    assert moon.distance_m == 385_000.6e3


def test_there_and_back_0_33_microseconds_at_50_m_2_57_s_to_the_moon():
    assert f"{catseye_figures(PAGE).round_trip_s * 1e6:.2f}" == "0.33"
    assert f"{catseye_figures(cr.Corner(kind='moon')).round_trip_s:.2f}" == "2.57"


def test_the_overlap_is_where_traced_rays_come_back():
    rng = random.Random(7)
    for kind, tilt, turn in (("mirrors", 15.0, 10.0), ("mirrors", 25.0, 200.0), ("prism", 25.0, 200.0)):
        c = cr.Corner(kind=kind, tilt_deg=tilt, turn_deg=turn)
        d = cr.inside_dir(c)
        shape, back = cr.outline(kind, d), cr.returned(kind, d)
        tally = dict.fromkeys(cr.ORDERS, 0)
        count = 0
        while count < 1500:
            p = (rng.uniform(-1, 1), rng.uniform(-1, 1))
            if not _inside(p, shape):
                continue
            path = cr.ray_path(c, *p)
            assert path.back == _inside(p, back)
            if path.back:
                count += 1
                tally[_order_of(path)] += 1
        for b in cr.beams(c):
            assert tally[b.order] / count == pytest.approx(b.share, abs=0.04)


def _order_of(path: cr.RayPath) -> tuple[int, int, int]:
    """The mirrors a traced ray met, in turn: where one coordinate is naught."""
    hits = [p for p in path.points if min(abs(x) for x in p) < 1e-9]
    return tuple(min(range(3), key=lambda i: abs(h[i])) for h in hits)  # type: ignore[return-value]


def test_a_ray_on_an_edge_meets_two_mirrors_at_once():
    path = cr.ray_path(PAGE, 0.1, 0.0)
    assert path.back and path.hits == 3


def test_the_engine_refuses_what_no_corner_can_be():
    with pytest.raises(ValueError, match="mirrors, a bicycle's prism or the Moon's"):
        cr.Corner(kind="sphere")
    with pytest.raises(ValueError, match="0° to 89°"):
        cr.Corner(tilt_deg=90.0)
    with pytest.raises(ValueError, match="finite angle"):
        cr.Corner(turn_deg=math.inf)
    with pytest.raises(ValueError, match="0′ to 60′"):
        cr.Corner(error_arcmin=-1.0)
    with pytest.raises(ValueError, match="1 m to 1000 m"):
        cr.Corner(distance_m=0.5)
    with pytest.raises(ValueError, match="0 m to 5 m"):
        cr.Corner(eye_m=6.0)


def test_the_six_checks_hold():
    found = results("catseye")
    assert [r.key for r in found] == ["reversal", "triangle", "spoiled", "tir_leak", "half_power", "moon_trip"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("catseye")}
    assert found["reversal"].expected == 0.0
    assert f"{found['triangle'].expected:.4f}" == "0.6667"
    assert f"{found['spoiled'].expected:.3f}" == "4.868"
    assert f"{found['spoiled'].measured:.3f}" == "4.867"
    assert f"{100 * found['spoiled'].deviation:.3f}" == "0.015"
    assert f"{found['tir_leak'].expected:.2f}" == "16.59"
    assert f"{math.degrees(math.acos(1 / math.sqrt(3))):.2f}" == "54.74"
    assert f"{math.degrees(math.asin(1 / 1.455)):.2f}" == "43.42"
    assert f"{math.degrees(math.acos(1 / math.sqrt(3)) - math.asin(1 / 1.455)):.2f}" == "11.32"
    assert f"{found['half_power'].measured:.3f}" == "0.493"
    assert f"{100 * found['half_power'].deviation:.1f}" == "1.4"
    assert f"{found['moon_trip'].expected:.4f}" == "2.5684"
    for r in found.values():
        assert r.setting["distance_m"] == 50.0 and r.setting["eye_m"] == 0.85
