"""The gas that swallows heat: the engine against the physics its page states.

Every figure in the page's sentences is asserted here: the notes at 15.0, 7.50, 4.26, 4.29 and 6.43 µm; the springs; carbon-13 at
15.43 µm; the charges that move; the stretch taking up twelve times as much and the ground a hundred times weaker there, so
that nine tenths of the heat come by the bend; equality over ground at 117 °C; 17 seconds of waiting and 0.66 of keeping; the
assumed field and width; and the checks' figures. The swing is held to a Runge-Kutta run of its equation.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import carbondioxide as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import co2_vibration as e

pytestmark = pytest.mark.unit

#: Wikipedia, "Greenhouse effect": "Each molecule in the air near Earth's surface experiences about 7 billion collisions per second."
COLLISIONS_A_SECOND = 7e9
#: Wikipedia, "Carbon dioxide": the in-step stretch's doublet in the Raman spectrum, 1/cm.
DOUBLET_CM = (1388.0, 1285.0)
#: Wikipedia, "Carbon-13": "about 1.07% of natural carbon".
CARBON_13_PERCENT = 1.07


def _modes(molecule: str = "co2") -> dict[str, e.Mode]:
    return {mode.key: mode for mode in e.modes(molecule)}


def test_carbon_dioxide_bends_at_15_micrometres_and_stretches_at_7_50_and_4_26():
    own = _modes()
    assert list(own) == ["bend", "in_step", "against"]
    assert [f"{own[key].wavelength_um:.2f}" for key in own] == ["14.99", "7.50", "4.26"]
    assert [own[key].wavenumber_cm for key in own] == pytest.approx([667, 1333, 2349], rel=1e-12)
    # 20 trillion swings a second.
    assert f"{e.figures(e.Light()).terahertz:.1f}" == "20.0"


def test_nitrogen_and_oxygen_have_one_stretch_each_which_moves_no_charge():
    assert (
        f"{_modes('n2')['pair'].wavelength_um:.2f}" == "4.29" and f"{_modes('o2')['pair'].wavelength_um:.2f}" == "6.43"
    )
    for molecule in ("n2", "o2"):
        for um in (3.0, 4.29, 6.43, 15.0, 30.0):
            shown = e.figures(e.Light(molecule, um))
            assert (
                shown.catch == 0.0 and shown.wait_s is None and shown.bend_share is None and shown.gives_back_s is None
            )
        assert e.figures(e.Light(molecule, _modes(molecule)["pair"].wavelength_um)).note == "pair"


def test_the_springs_are_1547_128_and_57_newtons_a_metre():
    springs = e.springs()
    assert [f"{v:.0f}" for v in (springs.bond, springs.between, springs.bend)] == ["1547", "128", "57"]
    assert f"{springs.bond + springs.between:.0f}" == "1675"


def test_the_notes_are_the_three_balls_own_worked_from_their_forces():
    """Each swing's shape put into Newton's law for the three balls: the pull on every ball is ``−ω²`` times its mass and place."""
    springs = e.springs()
    for molecule, carbon_u in e.CARBON_U.items():
        oxygen, carbon = e.OXYGEN_U, carbon_u
        back = -2 * oxygen / carbon
        for key, shape in {"in_step": (-1.0, 0.0, 1.0), "against": (1.0, back, 1.0)}.items():
            left, right = shape[1] - shape[0], shape[2] - shape[1]
            pull_left = springs.bond * left + springs.between * right
            pull_right = springs.bond * right + springs.between * left
            pulls = (pull_left, pull_right - pull_left, -pull_right)
            omega = 2 * math.pi * e.LIGHT_M_S * 100 * _modes(molecule)[key].wavenumber_cm
            for pull, mass, place in zip(pulls, (oxygen, carbon, oxygen), shape, strict=True):
                assert pull == pytest.approx(-(omega**2) * mass * e.UNIT_KG * place, rel=1e-9, abs=1e-6)
        # The bend: the angle's change is twice the oxygen atoms' way against the carbon atom, over the bond.
        omega = 2 * math.pi * e.LIGHT_M_S * 100 * _modes(molecule)["bend"].wavenumber_cm
        assert 2 * springs.bend * (1 - back) == pytest.approx(omega**2 * oxygen * e.UNIT_KG, rel=1e-9)


def test_with_carbon_13_the_bend_moves_to_15_43_and_the_in_step_stretch_stays():
    assert round(CARBON_13_PERCENT) == 1
    heavy, light = _modes("c13o2"), _modes()
    assert f"{heavy['bend'].wavelength_um:.2f}" == "15.43" and f"{1e4 / 648.48433:.2f}" == "15.42"
    assert heavy["in_step"].wavenumber_cm == pytest.approx(light["in_step"].wavenumber_cm, rel=1e-14)
    assert heavy["against"].wavenumber_cm < light["against"].wavenumber_cm


def test_the_charge_that_moves_is_0_25_in_the_bend_and_1_22_in_the_stretch():
    own = _modes()
    assert f"{own['bend'].charge_e:.2f}" == "0.25" and f"{own['against'].charge_e:.2f}" == "1.22"
    assert own["in_step"].charge_e == 0.0 and own["in_step"].strength_cm == 0.0
    # Back from the charges: the measured band strengths, km/mol.
    for key, km_mol in {"bend": e.BEND_KM_MOL, "against": e.AGAINST_KM_MOL}.items():
        assert own[key].strength_cm * e.AVOGADRO / 1e5 == pytest.approx(km_mol, rel=1e-12)


def test_the_stretch_takes_up_twelve_times_as_much_but_the_ground_is_a_hundred_times_weaker_there():
    own = _modes()
    assert round(own["against"].strength_cm / own["bend"].strength_cm) == 12
    per_strength = {key: e.heat_w(own[key], 15.0) / own[key].strength_cm for key in ("bend", "against")}
    assert 95 < per_strength["bend"] / per_strength["against"] < 110
    shown = e.figures(e.Light())
    assert shown.bend_share is not None and f"{100 * shown.bend_share:.0f}" == "90"
    assert f"{100 * e.figures(e.Light(wavelength_um=4.26)).catch:.0f}" == "1219"


def test_over_ground_at_117_degrees_both_bring_the_same_heat():
    shares = [e.figures(e.Light(celsius=celsius)).bend_share for celsius in (117.0, 118.0)]
    assert shares[0] is not None and shares[1] is not None and shares[0] > 0.5 > shares[1]


def test_a_molecule_waits_17_seconds_for_a_portion_and_would_keep_it_0_66():
    shown = e.figures(e.Light())
    assert shown.wait_s is not None and f"{shown.wait_s:.0f}" == "17"
    assert shown.gives_back_s is not None
    keeps = 1 / shown.gives_back_s
    assert f"{keeps:.2f}" == "0.66"
    assert f"{COLLISIONS_A_SECOND * keeps / 1e9:.1f}" == "4.6"


def test_the_glow_is_one_at_its_most_and_adds_up_to_stefan_and_boltzmann():
    assert max(e.glow(3 + 0.01 * i, 15.0) for i in range(2701)) == pytest.approx(1, abs=1e-5)
    steps, x_top = 40_000, 60.0
    step = x_top / steps
    total = sum(((i + 0.5) * step) ** 3 / math.expm1((i + 0.5) * step) for i in range(steps)) * step
    assert total == pytest.approx(math.pi**4 / 15, rel=1e-6)
    # ``heat_w`` over a band of strength one, summed over all wavenumbers, is twice what a square metre of the ground sends out.
    kelvin, per_x = 288.15, e.BOLTZMANN_J_K * 288.15 / (e.PLANCK_J_S * e.LIGHT_M_S)
    unit = e.Mode("bend", 667.0, 1e4 / 667.0, 0.0, 100.0)
    x = 100 * 667.0 / per_x
    scale = e.heat_w(unit, 15.0) / (x**3 / math.expm1(x))
    assert scale * per_x * total == pytest.approx(2 * 5.670374419e-8 * kelvin**4, rel=1e-5)


def test_beside_every_note_the_molecule_takes_up_little():
    shown = e.figures(e.Light(wavelength_um=10.0))
    assert shown.note is None and shown.catch < 0.01
    silent = e.figures(e.Light(wavelength_um=7.5))
    assert silent.note == "in_step" and silent.catch < 0.01
    # At half a note's width from its middle it is half.
    edge = e.figures(e.Light(wavelength_um=1e4 / (e.BEND_CM + e.WIDTH_CM / 2)))
    assert edge.catch == pytest.approx(0.5, abs=0.02)
    assert f"{100 * e.WIDTH_CM / e.BEND_CM:.0f}" == "6"


def test_the_swing_is_its_equation_s_run():
    """``x'' + γx' + ω₀²x = a·cos ωt`` by Runge and Kutta, the push read off the steady swing the page assumes."""
    light = e.Light(wavelength_um=14.7)
    bend = _modes()["bend"]
    own = 2 * math.pi * e.LIGHT_M_S * 100 * bend.wavenumber_cm
    driving = 2 * math.pi * e.LIGHT_M_S * 1e6 / light.wavelength_um
    push = e.SWING_PM * e.DAMPING * own

    def slope(t: float, x: float, v: float) -> tuple[float, float]:
        return v, push * math.cos(driving * t) - e.DAMPING * v - own**2 * x

    for knocked in (False, True):
        t, x, v, h = 0.0, e.SWING_PM if knocked else 0.0, 0.0, 5e-17
        for _ in range(6000):
            a = slope(t, x, v)
            b = slope(t + h / 2, x + h / 2 * a[0], v + h / 2 * a[1])
            c = slope(t + h / 2, x + h / 2 * b[0], v + h / 2 * b[1])
            d = slope(t + h, x + h * c[0], v + h * c[1])
            x += h / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0])
            v += h / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1])
            t += h
        assert e.swing(light, 300.0, knocked).across == pytest.approx(x, abs=1e-5)


def test_the_light_swings_the_bend_20_picometres_and_the_silent_swings_not_at_all():
    late = range(2000, 2100)
    assert max(e.swing(e.Light(), fs, False).across for fs in late) == pytest.approx(20, abs=0.1)
    # 40 femtoseconds a second on the screen: 25 trillion times slower. The preview begins where the bend is widest.
    slower = 1 / 40e-15
    assert slower == pytest.approx(25e12)
    assert e.swing(e.Light(), 812.0, False).across > 19
    for light in (e.Light(wavelength_um=7.5), e.Light("n2", 4.29), e.Light("o2", 6.43)):
        assert all(e.swing(light, fs, False).bond == 0.0 for fs in late)


def test_a_knock_swings_every_molecule_but_shifts_no_charge_where_there_is_none():
    for light in (e.Light(wavelength_um=7.5), e.Light("n2", 4.29), e.Light("o2", 6.43)):
        knocked = e.swing(light, 0.0, True)
        assert knocked.bond == pytest.approx(e.SWING_PM)
        assert knocked.charge_across == 0.0 and knocked.charge_along == 0.0
    # The largest shift the drawing knows, debye: the stretch in its own rhythm.
    loud = max(e.swing(e.Light(wavelength_um=4.26), fs, False).charge_along for fs in range(2000, 2100))
    assert 3.2 < loud < 3.35


def test_the_in_step_stretch_shows_at_7_20_and_7_78_in_nature():
    assert [f"{1e4 / per_cm:.2f}" for per_cm in DOUBLET_CM] == ["7.20", "7.78"]


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"molecule": "h2o"}, "co2, c13o2, n2 or o2"),
        ({"wavelength_um": 2.99}, "3 to 30 micrometres"),
        ({"wavelength_um": math.nan}, "3 to 30 micrometres"),
        ({"celsius": 301.0}, "-50 to 300 degrees"),
    ],
)
def test_it_refuses_what_the_page_cannot_set(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        e.Light(**change)


def test_it_refuses_a_time_before_the_light():
    with pytest.raises(ValueError, match="naught or more"):
        e.swing(e.Light(), -1.0, False)


def test_every_check_holds_and_says_what_its_words_say():
    found = {result.key: result for result in results("carbondioxide")}
    assert list(found) == [case.key for case in checks.CASES]
    assert all(result.deviation <= result.tolerance for result in found.values())
    assert [key for key, result in found.items() if result.derived] == ["gives_back", "wait"]
    assert f"{found['bend'].expected:.0f}" == "666" and f"{found['in_step'].expected:.0f}" == "1335"
    assert f"{found['carbon13'].measured:.2f}" == "648.02" and f"{found['carbon13'].expected:.2f}" == "648.48"
    assert f"{found['gives_back'].measured:.2f}" == "1.51" and found["gives_back"].expected == 1.527
    assert f"{found['wait'].expected:.1f}" == "17.7" and f"{found['wait'].measured:.1f}" == "17.3"
    assert found["nitrogen"].measured == 0.0
