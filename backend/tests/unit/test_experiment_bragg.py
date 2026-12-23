"""The engine of "The pattern behind the crystal" against the numbers its page states.

Every figure in the page's catalogue sentences is asserted here: salt's first four dots and
the table's distances of the planes; the longest wave with a dot and how much longer
green light is; the dots' widths; the honeycomb's quarter; the pattern without repetition, its
ten dots and their golden steps; the glass without any; the crystal's turn and the
circle it meets; the refusals; and the checks held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import crystal_diffraction as c
from staunlabor.domain.experiments import crystal_figures

pytestmark = pytest.mark.unit

PAGE = c.Setup()

#: Sources' own figures the prose quotes: the distances of the planes (200), (220) and (400) in the
#: table of 1953, pm; NIST's Kα₁ of molybdenum, pm; the electrons of Na⁺ and Cl⁻.
TABLE_PM = (282.1, 199.4, 141.0)
MOLYBDENUM_PM = 70.931715
SODIUM, CHLORINE = 10, 18


def at(grain: list[tuple[float, float]], rows_pm: float, way_deg: float) -> float:
    way = math.radians(way_deg)
    return c.intensity(grain, math.cos(way) / rows_pm, math.sin(way) / rows_pm)


def test_salt_s_first_dots_lie_where_the_table_has_its_lines():
    rows = c.rows("salt")
    assert [round(d) for d in rows] == [282, 199, 141, 126]
    assert [round(c.deflection_deg(d, c.COPPER_PM), 1) for d in rows] == [31.7, 45.4, 66.2, 75.3]
    assert round(c.COPPER_PM) == 154 and round(MOLYBDENUM_PM) == 71
    for mine, measured in zip(rows, TABLE_PM, strict=False):
        assert mine == pytest.approx(measured, rel=0.001)
    # The third is the second order of the first rows: a detour of two waves.
    theta = math.radians(c.deflection_deg(rows[2], c.COPPER_PM) / 2)
    assert 2 * rows[0] * math.sin(theta) / c.COPPER_PM == pytest.approx(2)


def test_every_dot_of_salt_is_as_bright_as_all_its_columns_in_step():
    grain = c.atoms(PAGE)
    assert len(grain) == crystal_figures(PAGE).count == 161
    for d, way in zip(c.rows("salt"), c.ways("salt"), strict=True):
        assert at(grain, d, way) == pytest.approx(1, abs=1e-9)


def test_a_wave_longer_than_twice_the_rows_distance_makes_no_dot():
    assert round(c.longest_pm("salt")) == 564
    assert c.deflection_deg(282.01, 564.0) is not None and c.deflection_deg(282.01, 565.0) is None
    assert 900 < c.GREEN_PM / c.longest_pm("salt") < 1000
    f = crystal_figures(c.Setup(wavelength_pm=600.0))
    assert f.first_deg is None and f.dot_deg is None
    assert round(c.longest_pm("graphite")) == 426
    # The pattern without repetition has a dot at every X-ray the page offers, and none can be called
    # the innermost: a fainter one lies nearer to the middle than the first the page goes to.
    assert c.longest_pm("quasi") is None and c.deflection_deg(c.rows("quasi")[0], c.MOST_PM) is not None
    nearer = c.climb(c.atoms(c.Setup("quasi")), c.COPPER_PM, 1 / 382, 0.0)
    assert nearer.rows_pm > 1.15 * c.rows("quasi")[0] and 0.1 < nearer.brightness < 0.2


@pytest.mark.parametrize("arrangement", ["salt", "graphite", "quasi", "glass"])
def test_in_green_light_the_film_is_equally_bright_all_over(arrangement):
    film = c.pattern(c.Setup(arrangement, c.GREEN_PM, c.LEAST_NM))
    assert min(min(way) for way in film) > 0.999
    # The widest grain, the rim, where the waves differ most.
    grain = c.atoms(c.Setup(arrangement, c.GREEN_PM, c.MOST_NM))
    assert c.intensity(grain, 2 / c.GREEN_PM, 0.0) > 0.996


def test_the_wider_the_grain_the_narrower_the_dot():
    widths = [round(crystal_figures(c.Setup(width_nm=w)).dot_deg, 1) for w in (1.0, 2.0, 4.0)]
    assert widths == [9.4, 4.7, 2.4]
    assert [round(crystal_figures(c.Setup(width_nm=w)).dot_deg, 1) for w in (2.5, 5.0)] == [3.8, 1.9]


def _dot_on_the_film(width_nm: float) -> float:
    """The first dot's width at half its height, read off the sum over the atoms, in degrees."""
    grain = c.atoms(c.Setup(width_nm=width_nm))
    edges = []
    for side in (-1, 1):
        bright = 1 / 282.01
        dark = bright + side * 0.8 / (1000 * width_nm)
        for _ in range(50):
            middle = (bright + dark) / 2
            bright, dark = (middle, dark) if c.intensity(grain, middle, 0.0) > 0.5 else (bright, middle)
        edges.append(math.degrees(2 * math.asin(bright * c.COPPER_PM / 2)))
    return edges[1] - edges[0]


def test_the_width_s_formula_fits_the_film_from_2_5_nm_on_and_falls_short_at_1_nm():
    for width in (2.5, 3.0, 4.0, 5.0):
        assert _dot_on_the_film(width) == pytest.approx(crystal_figures(c.Setup(width_nm=width)).dot_deg, rel=0.02)
    assert round(_dot_on_the_film(2.5), 1) == 3.8 and round(_dot_on_the_film(5.0), 1) == 1.9
    # The smallest grain has nine columns and is no smooth disc: 10.1° instead of 9.4°.
    assert len(c.atoms(c.Setup(width_nm=1.0))) == 9
    assert round(_dot_on_the_film(1.0), 1) == 10.1


def test_twenty_rows_make_a_dot_one_and_a_half_degrees_wide_and_two_only_a_hump():
    def wide(count: int) -> float:
        """From half height to half height of the first dot, in degrees."""

        def leaves(way: int) -> float:
            near, far = 1.0, 1 + way / count
            for _ in range(60):
                middle = (near + far) / 2
                near, far = (middle, far) if c.stack(count, middle) > 0.5 else (near, middle)
            return c.deflection_deg(282.01 / near, c.COPPER_PM)

        return leaves(1) - leaves(-1)

    assert [round(wide(n), 1) for n in (2, 5, 20)] == [16.3, 5.9, 1.4]
    # In a tenth of a millimetre some 350,000 rows lie one behind another.
    assert round(1e-4 / 282.01e-12, -4) == 350_000


def test_graphite_s_inner_six_dots_are_a_quarter_as_bright_as_the_next_six():
    grain = c.atoms(c.Setup("graphite"))
    near = min(math.dist(p, q) for i, p in enumerate(grain) for q in grain[:i])
    assert near == pytest.approx(142)
    inner = [at(grain, c.rows("graphite")[0], 30 + 60 * k) for k in range(6)]
    outer = [at(grain, c.rows("graphite")[1], 60 * k) for k in range(6)]
    assert inner == pytest.approx([0.25] * 6) and outer == pytest.approx([1] * 6)
    # The two dots its check compares, in copper's rays.
    assert [round(c.deflection_deg(d, c.COPPER_PM), 1) for d in c.rows("graphite")[:2]] == [42.4, 77.6]
    # One atom of the two alone would make them all alike.
    alone = [(x, y) for x, y in grain if round((y - 142) / 213, 6).is_integer()]
    assert len(alone) == len(grain) / 2
    assert (
        at(alone, c.rows("graphite")[0], 30) == pytest.approx(at(alone, c.rows("graphite")[1], 0)) == pytest.approx(1)
    )


def test_the_pattern_without_repetition_has_ten_sharp_dots_in_golden_steps():
    grain = c.atoms(c.Setup("quasi"))
    golden = (1 + math.sqrt(5)) / 2
    for d in c.rows("quasi"):
        ring = [at(grain, d, 18 + 36 * k) for k in range(10)]
        assert max(ring) == pytest.approx(min(ring)) and min(ring) > 0.2
        # Between two of them the film is all but dark.
        assert max(at(grain, d, 36 * k) for k in range(10)) < 0.05
    first, second, third = c.rows("quasi")
    assert first / second == pytest.approx(golden) and second / third == pytest.approx(golden)
    # It is no lattice: no shift by one of its own short distances brings every atom near the middle onto another.
    places = {(round(x), round(y)) for x, y in grain}
    middle = [p for p in places if math.hypot(*p) < 900]
    shifts = [p for p in places if 0 < math.hypot(*p) < 900]
    assert shifts and not any(all((x + u, y + v) in places for x, y in middle) for u, v in shifts)
    # The rhombs' edge is there, and nothing nearer than the thin rhomb's short diagonal.
    near = min(math.dist(p, q) for i, p in enumerate(grain) for q in grain[:i])
    assert near == pytest.approx(c.EDGE_PM / golden)


def test_the_glass_holds_as_many_atoms_as_salt_has_columns_there_and_makes_no_dot():
    grain = c.atoms(c.Setup("glass"))
    assert len(grain) == 158 == round(math.pi * 2000**2 / 282.01**2)
    assert min(math.dist(p, q) for i, p in enumerate(grain) for q in grain[:i]) >= c.GLASS_PM
    assert c.rows("glass") == c.ways("glass") == () and c.longest_pm("glass") is None
    film = c.pattern(c.Setup("glass"))
    beside = max(max(way[20:]) for way in film)
    assert beside < 0.12  # salt's dots are 1


def test_a_crystal_that_stands_still_meets_only_a_circle_and_turned_right_each_dot():
    for d, way in zip(c.rows("salt"), c.ways("salt"), strict=True):
        x, y = math.cos(math.radians(way)) / d, math.sin(math.radians(way)) / d
        turned = c.turn_deg(x, y, c.COPPER_PM)
        assert c.ray(turned, c.deflection_deg(d, c.COPPER_PM), c.COPPER_PM) == pytest.approx((x, y))
    # Every place met lies on a circle through the middle, half as wide as the film.
    for leaves in (-170.0, -30.0, 10.0, 90.0, 180.0):
        x, y = c.ray(40.0, leaves, c.COPPER_PM)
        u, v = math.cos(math.radians(-40)) / c.COPPER_PM, math.sin(math.radians(-40)) / c.COPPER_PM
        assert math.hypot(x + u, y + v) == pytest.approx(1 / c.COPPER_PM)


def test_the_detector_sees_the_first_dot_of_salt_when_the_crystal_is_turned_to_it():
    film = c.pattern(PAGE)
    assert len(film) == c.SPOKES == 600 and len(film[0]) == c.RINGS + 1 == 241
    turned = c.turn_deg(1 / 282.01, 0.0, c.COPPER_PM)
    seen = c.detector(film, turned, 1)
    step = max(range(20, c.RINGS + 1), key=lambda r: seen[r])
    assert math.degrees(2 * math.asin(step / c.RINGS)) == pytest.approx(31.7, abs=0.4)
    assert seen[step] > 0.9 and seen[0] == 1
    # Ten degrees on, no ray leaves there.
    assert max(c.detector(film, turned + 10, 1)[step - 5 : step + 6]) < 0.1


def test_the_film_s_mean_has_salt_s_lines():
    mean = c.mean_profile(c.pattern(PAGE))
    for d in c.rows("salt")[:3]:
        step = round(c.COPPER_PM / (2 * d) * c.RINGS)
        assert max(mean[step - 2 : step + 3]) > 3 * max(mean[step - 12], mean[step + 9])


def test_the_way_up_ends_on_the_top_of_a_dot():
    spot = c.climb(c.atoms(PAGE), c.COPPER_PM, 1.02 / 282.01, 0.01 / 282.01)
    assert spot.rows_pm == pytest.approx(282.01, rel=1e-5) and spot.brightness == pytest.approx(1)
    middle = c.climb(c.atoms(PAGE), c.COPPER_PM, 0.0, 0.0)
    assert middle.rows_pm == math.inf and middle.deflection_deg == 0


def test_chlorine_s_cloud_is_the_bigger_one():
    assert CHLORINE > SODIUM


def test_it_refuses_what_is_no_setup():
    for bad in ({"arrangement": "ice"}, {"wavelength_pm": 60.0}, {"wavelength_pm": 700.0}, {"width_nm": 0.5}):
        with pytest.raises(ValueError):
            c.Setup(**bad)
    with pytest.raises(ValueError):
        c.Setup(width_nm=math.nan)
    for wrong in (lambda: c.deflection_deg(0.0, 154.0), lambda: c.stack(0, 1.0)):
        with pytest.raises(ValueError):
            wrong()
    assert c.dot_deg(100.0, 200.0, 4.0) is None


def test_the_checks_hold_and_say_what_the_page_says_of_them():
    got = {r.key: r for r in results("bragg")}
    assert list(got) == ["first", "second", "fourth", "width", "honey", "golden"]
    assert [key for key, r in got.items() if r.derived] == ["honey", "golden"]
    assert all(r.deviation <= r.tolerance for r in got.values())
    said = {key: (round(r.expected, 2), round(r.measured, 2)) for key, r in got.items()}
    assert said["first"] == (31.69, 31.7) and said["second"] == (45.45, 45.45)
    assert said["fourth"] == (75.3, 75.29) and said["width"] == (1.43, 1.44) and said["honey"] == (0.25, 0.25)
    assert round(got["golden"].expected, 3) == 2.618 and round(got["golden"].measured, 3) == 2.606
