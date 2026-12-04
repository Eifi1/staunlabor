"""The jumping ring: the held ring's phasors against the stepped circuits, the
force formula against the time loop, the float height against the floating
ring, the slit ring that stays put, the energy account, the switch, every
figure the page's prose states, and its checks.

The figures are asserted twice where the catalogue states them: the engine's
number, and the German sentence that quotes it (the fallback language, from
which the six others are translated), so a sentence cannot keep a figure the
engine no longer gives.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import ring as r
from staunlabor.domain.experiments import ring_figures
from staunlabor.domain.experiments.constants import G

pytestmark = pytest.mark.unit

ROOT = Path(__file__).resolve().parents[3]
DE = json.loads((ROOT / "frontend/src/shared/i18n/locales/de-CH.json").read_text(encoding="utf-8"))["experiments"]
PAGE = DE["ring"]
CASES = DE["checks"]["cases"]["ring"]

COIL = r.Coil()
ALUMINIUM, COPPER, SLIT, COLD = r.EXHIBIT_RINGS


def _de(x: float, digits: int) -> str:
    """A number as the German page writes it: a decimal point."""
    return f"{x:.{digits}f}"


@pytest.fixture(scope="module")
def figures() -> dict[str, r.RingFigures]:
    return {
        name: ring_figures(COIL, ring) for name, ring in zip(("al", "cu", "slit", "cold"), r.EXHIBIT_RINGS, strict=True)
    }


def _until(ring: r.Ring, done, state: r.State | None = None, coil: r.Coil = COIL) -> r.State:
    s = state or r.close(r.State())
    for _ in range(round(r.MAX_DURATION_S / r.STEP_S)):
        s = r.advance(coil, ring, s)
        if done(s):
            return s
    raise AssertionError("never got there")


# ── the ring, the core and the phasors ───────────────────────────────────────


def test_the_ring_s_resistance_and_mass_come_from_its_size_and_the_tables():
    a, w, h = ALUMINIUM.mean_radius_m, ALUMINIUM.width_m, ALUMINIUM.height_m
    assert r.resistance_ohm(ALUMINIUM) == pytest.approx(26.50e-9 * 2 * math.pi * a / (w * h), rel=1e-14)
    assert r.resistance_ohm(COLD) == pytest.approx(2.45e-9 * 2 * math.pi * a / (w * h), rel=1e-14)
    assert r.mass_kg(COPPER) / r.mass_kg(ALUMINIUM) == pytest.approx(8960 / 2700, rel=1e-14)
    # Outside 52 mm, inside 36 mm, 20 mm high.
    assert (2 * (a + w / 2), 2 * (a - w / 2), h) == pytest.approx((0.052, 0.036, 0.020), abs=1e-12)


def test_the_held_ring_s_phasors_are_where_the_stepped_circuits_settle():
    for ring in (ALUMINIUM, COPPER, COLD):
        for z in (0.0, 0.05):
            run = r.run(COIL, ring, 1.2, press_s=None, clamped_at_m=z)
            # Ten whole cycles from 1 s, when even the cooled ring's slow
            # transient (its L/R some 60 ms) is gone; the last sample left out.
            window = [n for n, t in enumerate(run.t_s) if 1.0 - 1e-9 <= t < 1.2 - 1e-9]
            mean = sum(run.force_n[n] for n in window) / len(window)
            rms1 = math.sqrt(sum(run.coil_a[n] ** 2 for n in window) / len(window))
            rms2 = math.sqrt(sum(run.ring_a[n] ** 2 for n in window) / len(window))
            held = r.steady(COIL, ring, z)
            assert mean == pytest.approx(held.force_n, rel=1e-6)
            assert rms1 == pytest.approx(held.coil_a, rel=1e-6)
            assert rms2 == pytest.approx(held.ring_a, rel=1e-6)


def test_the_average_push_is_the_formula_with_the_coil_s_current():
    w = 2 * math.pi * COIL.frequency_hz
    l2, res = r.self_inductance_h(ALUMINIUM), r.resistance_ohm(ALUMINIUM)
    for z in (0.0, 0.02, 0.1):
        held = r.steady(COIL, ALUMINIUM, z)
        m = r.mutual_h(COIL, ALUMINIUM, z)
        formula = held.coil_a**2 * w * w * l2 * m * (m / COIL.reach_m) / (res * res + (w * l2) ** 2)
        assert held.force_n == pytest.approx(formula, rel=1e-12)


def test_a_ring_whose_current_lagged_by_a_quarter_period_only_would_feel_nothing_on_average():
    # i₁ = sin ωt and i₂ = −cos ωt (a pure resistance: the EMF's quarter
    # period and no more) average to nothing over a cycle; the ring's own
    # lag φ = atan(ωL₂/R) is what leaves a push, ⟨i₁·i₂⟩ = −sin(φ)/2.
    n = 2000

    def mean(phi: float) -> float:
        return sum(math.sin(2 * math.pi * k / n) * -math.cos(2 * math.pi * k / n - phi) for k in range(n)) / n

    assert abs(mean(0.0)) < 1e-12
    lag = math.radians(r.lag_deg(COIL, ALUMINIUM))
    assert mean(lag) == pytest.approx(-math.sin(lag) / 2, rel=1e-12)


def test_the_push_falls_more_than_twice_as_fast_as_the_core_s_flux():
    top = r.steady(COIL, ALUMINIUM, 0.0).force_n
    for z in (0.02, 0.05, 0.1):
        assert r.steady(COIL, ALUMINIUM, z).force_n / top < math.exp(-2 * z / COIL.reach_m)
    # The coil draws less with the ring away: 14.44 A on the coil, 12.13 A without it.
    assert r.steady(COIL, ALUMINIUM, 1.0).coil_a == pytest.approx(r.steady(COIL, SLIT, 0.0).coil_a, rel=1e-9)


def test_the_float_height_is_where_the_push_carries_the_weight(figures):
    for name, ring in (("al", ALUMINIUM), ("cu", COPPER), ("cold", COLD)):
        z = figures[name].float_height_m
        assert z is not None
        assert r.steady(COIL, ring, z).force_n == pytest.approx(r.mass_kg(ring) * G, rel=1e-9)
    assert figures["slit"].float_height_m is None
    # At 20 V the warm rings cannot lift themselves; the cooled one just can.
    weak = r.Coil(voltage_v=20.0)
    assert r.float_height_m(weak, ALUMINIUM) is None
    assert 0 < r.float_height_m(weak, COLD) < 0.003


# ── the run ──────────────────────────────────────────────────────────────────


def test_a_press_throws_the_ring_and_the_energy_account_closes():
    run = r.run(COIL, ALUMINIUM, 1.0)
    e = run.energy
    assert abs(e.unaccounted_j) < 1e-7 * e.supplied_j
    assert run.peak_m == pytest.approx(r.launch_height_m(COIL, ALUMINIUM), rel=1e-12)
    # After the switch opens only the rub takes from the flight: 2 % of the
    # weight against the motion, so the ring rises as if gravity were 2 % more.
    assert e.rubbed_j > 0
    assert e.mechanical_change_j < r.mass_kg(ALUMINIUM) * G * run.peak_m


def test_the_rub_costs_a_launch_2_percent_of_its_height(monkeypatch: pytest.MonkeyPatch):
    rub = r.RUB
    rubbed = [r.launch_height_m(COIL, ring) for ring in (ALUMINIUM, COPPER, COLD)]
    monkeypatch.setattr(r, "RUB", 0.0)
    free = [r.launch_height_m(COIL, ring) for ring in (ALUMINIUM, COPPER, COLD)]
    for with_rub, without in zip(rubbed, free, strict=True):
        assert with_rub / without == pytest.approx(1 / (1 + rub), abs=1e-3)


def test_the_slit_ring_never_leaves_the_coil_and_carries_no_current():
    run = r.run(COIL, SLIT, 1.0)
    assert run.peak_m == 0.0
    assert set(run.ring_a) == {0.0}
    assert set(run.force_n) == {0.0}


def test_the_switch_opens_where_the_coil_s_current_passes_zero_and_the_ring_keeps_its_flux():
    s = r.close(r.State())
    for _ in range(1000):
        s = r.advance(COIL, ALUMINIUM, s)
    s = r.let_go(s)
    before = s
    while s.closed:
        before, s = s, r.advance(COIL, ALUMINIUM, s)
    assert s.coil_a == 0.0 and not s.opening
    # Within a step of a zero: the step before still had the current's sign.
    assert before.coil_a != 0.0
    m, l2 = r.mutual_h(COIL, ALUMINIUM, s.z_m), r.self_inductance_h(ALUMINIUM)
    # What the switch took is the coil's field less what the ring's flux carries on.
    assert s.switched_j > 0
    assert s.switched_j < COIL.inductance_h * before.coil_a**2  # a part of the last step's field at most
    assert m < math.sqrt(COIL.inductance_h * l2)


def test_a_ring_that_lands_stops_on_the_coil():
    run = r.run(COIL, COPPER, 1.2)
    assert run.energy.landed_j > 0
    assert run.z_m[-1] == 0.0


def _float_run() -> tuple[r.RingRun, float]:
    run = r.run(COIL, ALUMINIUM, 8.0, press_s=None, ramp_s=r.RAMP_S)
    z = r.float_height_m(COIL, ALUMINIUM)
    assert z is not None
    return run, z


def _window(run: r.RingRun, a: float, b: float) -> list[float]:
    return [h for t, h in zip(run.t_s, run.z_m, strict=True) if a <= t < b]


def test_without_the_rub_the_floating_ring_bobs_ever_wider(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setattr(r, "RUB", 0.0)
    run, z = _float_run()
    early, late = _window(run, 3, 4), _window(run, 7, 8)
    # About 2 cm across a second after the voltage is up, 3 cm at 7 s.
    assert 0.015 < max(early) - min(early) < 0.025
    assert 0.025 < max(late) - min(late) < 0.035
    assert sum(early) / len(early) == pytest.approx(z, rel=2e-2)


def test_with_the_rub_the_floating_ring_settles_as_the_voltage_comes_up():
    run, z = _float_run()
    settled = max(t for t, h in zip(run.t_s, run.z_m, strict=True) if abs(h - z) >= 1e-3)
    # Within a millimetre of its height a tenth of a second after the ramp.
    assert r.RAMP_S < settled < r.RAMP_S + 0.1
    # Then it only trembles with the force's 100 Hz ripple, by hundredths of a millimetre.
    still = _window(run, 3, 8)
    assert (max(still) - min(still)) / 2 < 1e-4
    assert sum(still) / len(still) == pytest.approx(z, rel=2e-4)


def test_the_engine_refuses_what_it_does_not_model():
    with pytest.raises(ValueError):
        r.Coil(coupling=1.0)
    with pytest.raises(ValueError):
        r.Coil(voltage_v=0.0)
    with pytest.raises(ValueError):
        r.Ring(material="plastic")  # type: ignore[arg-type]
    with pytest.raises(ValueError):
        r.Ring(width_m=0.03)
    with pytest.raises(ValueError):
        r.run(COIL, ALUMINIUM, 0.0)
    with pytest.raises(ValueError):
        r.run(COIL, ALUMINIUM, 1.0, press_s=-1.0)
    with pytest.raises(ValueError):
        r.close(r.State(), -1.0)


# ── what the page says ───────────────────────────────────────────────────────


def test_the_rings_the_exhibit_shows_and_their_jumps(figures):
    al, cu, cold = figures["al"], figures["cu"], figures["cold"]
    assert al.launch_height_m > 1.0 and cold.launch_height_m > al.launch_height_m
    assert figures["slit"].launch_height_m == 0.0
    assert "über einen Meter" in DE["exhibits"]["ring"]["summary"]
    assert "über einen Meter" in PAGE["at"]["press"]
    assert cu.launch_height_m < al.launch_height_m  # the question's answer: no
    copper = PAGE["sweet"]["copper"]
    assert f"springt {_de(cu.launch_height_m, 2)} m hoch" in copper
    assert f"Aluminium {_de(al.launch_height_m, 2)} m" in copper


def test_the_model_s_figures(figures):
    al, cu, cold = figures["al"], figures["cu"], figures["cold"]
    model = PAGE["model"]
    assert f"im Aluminiumring {_de(al.ring_a / 1000, 1)} kA" in model["intro"]
    assert f"um {_de(al.lag_deg, 1)}°" in model["lag"]
    assert f"um {_de(cu.lag_deg, 1)}°" in model["lag"]
    assert f"um {_de(cold.lag_deg, 1)}°" in model["lag"]
    push = r.steady(COIL, ALUMINIUM, 0.0).force_n
    assert f"mit {push:.0f} N, dem {al.push_per_weight:.0f}-fachen" in model["mean"]
    assert f"ihr Strom ist dabei {_de(al.coil_a, 1)} A" in model["mean"]
    assert f"alle {COIL.reach_m * 100:.0f} cm" in model["float"]
    assert f"{_de(al.float_height_m * 100, 1)} cm über der Spule" in model["float"]
    assert f"{_de(26.50 / 2.45, 1)}-mal besser" in model["cold"]
    assert f"{cold.push_per_weight:.0f}-fache des Gewichts" in model["cold"]


def test_the_trick_s_figures(figures):
    al, cu, cold = figures["al"], figures["cu"], figures["cold"]
    sweet = PAGE["sweet"]
    assert f"um {_de(al.lag_deg, 1)}°" in sweet["lag"]
    copper = sweet["copper"]
    assert f"{_de(26.50 / 16.78, 1)}-mal besser" in copper
    assert f"mehr nach, {_de(cu.lag_deg, 1)}°" in copper
    pushes = (r.steady(COIL, COPPER, 0.0).force_n, r.steady(COIL, ALUMINIUM, 0.0).force_n)
    assert f"mit {pushes[0]:.0f} N statt {pushes[1]:.0f} N" in copper
    assert f"{_de(8960 / 2700, 1)}-mal so schwer" in copper
    assert f"wiegt {cu.mass_kg * 1000:.0f} g statt {al.mass_kg * 1000:.0f} g" in copper
    assert f"das {cu.push_per_weight:.0f}-fache seines Gewichts statt das {al.push_per_weight:.0f}-fache" in copper
    cooled = sweet["cold"]
    assert f"um {_de(cold.lag_deg, 1)}° nach" in cooled
    assert f"das {cold.push_per_weight:.0f}-fache" in cooled
    assert f"springt {_de(cold.launch_height_m, 2)} m hoch" in cooled
    assert f"bei {_de(cold.float_height_m * 100, 1)} cm statt {_de(al.float_height_m * 100, 1)} cm" in cooled


def test_the_computed_part_s_figures():
    computed = PAGE["computed"]
    assert f"Schritten von {_de(r.STEP_S * 1000, 1)} ms" in computed["intro"]
    assert round(1 / (COIL.frequency_hz * r.STEP_S)) == 200 and "200 je Periode" in computed["intro"]
    switch = computed["switch"]
    assert r.SWITCH_PHASE_DEG == 90.0 and f"nach {_de(r.PRESS_S, 1)} s" in switch
    # Thirty milliseconds after the press.
    s = r.close(r.State())
    for _ in range(round(0.03 / r.STEP_S)):
        s = r.advance(COIL, ALUMINIUM, s)
    assert f"{s.z_m * 100:.0f} cm hoch und {_de(s.v_m_s, 1)} m/s schnell" in switch
    assert f"L₁/R₁ = {COIL.inductance_h / COIL.resistance_ohm * 1000:.0f} ms" in switch
    surge = (r.launch_height_m(COIL, ALUMINIUM, 0.0), r.launch_height_m(COIL, COLD, 0.0))
    assert f"flöge {_de(surge[0], 2)} m hoch, der gekühlte {_de(surge[1], 2)} m" in switch
    assert "weniger als 10⁻⁷" in switch
    build = computed["build"]
    assert f"{COIL.voltage_v:.0f} V und {COIL.frequency_hz:.0f} Hz" in build
    assert f"{COIL.inductance_h * 1000:.0f} mH und {COIL.resistance_ohm:.0f} Ω" in build
    assert f"Spule {_de(COIL.coupling, 1)}" in build
    assert f"{_de(r.self_inductance_h(ALUMINIUM) * 1e6, 3)} µH" in build
    assert r.ON_CORE == 3.0 and "dreimal" in build
    assert f"mit {r.RUB * 100:.0f} % seines Gewichts" in build
    left_out = computed["left_out"]
    assert f"kostet sie {r.RUB * 100:.0f} % der Höhe" in left_out
    assert "Wippen wüchse langsam" in left_out and "steht er still, sobald der Strom oben ist" in left_out
    play = PAGE["play"]
    assert r.PRESS_S == 0.2 and "Fünftelsekunde" in play["hint"]
    assert r.RAMP_S == 2.0 and "zwei Sekunden" in play["hint"] and "zwei Sekunden" in play["hold_hint"]


def test_every_check_meets_its_tolerance_and_its_words_quote_its_figures():
    results = {res.key: res for res in checks.results("ring")}
    assert set(results) == {c.key for c in checks.cases("ring")}
    for res in results.values():
        assert res.deviation <= res.tolerance, res.key
    assert f"{_de(results['lag'].expected, 3)}°" in CASES["lag"]["why"]
    assert results["lag"].deviation < 1e-9 and "10⁻⁹" in CASES["lag"]["why"]
    assert f"{_de(results['push'].expected, 3)} N" in CASES["push"]["why"]
    assert results["push"].deviation < 1e-7 and "10⁻⁷" in CASES["push"]["why"]
    held, bare = r.steady(COIL, ALUMINIUM, 0.0).coil_a, r.steady(COIL, SLIT, 0.0).coil_a
    assert f"{_de(held, 2)} A statt {_de(bare, 2)} A" in CASES["push"]["why"]
    assert f"{_de(results['float'].expected, 3)} cm" in CASES["float"]["why"]
    assert f"{_de(results['float'].measured, 3)} cm" in CASES["float"]["why"]
    assert f"{results['float'].deviation:.0e}" == "1e-04" and "um 10⁻⁴ höher" in CASES["float"]["why"]
    assert "von 3 s bis 4 s" in CASES["float"]["setting"]
    assert f"{_de(results['cold'].expected, 2)}-mal" in CASES["cold"]["why"]
    assert f"{_de(bare, 2)} A" in CASES["slit"]["why"]
    e = r.run(COIL, ALUMINIUM, 1.0).energy
    why = CASES["energy"]["why"]
    assert f"{_de(e.supplied_j, 2)} J; {_de(e.coil_heat_j, 2)} J" in why
    assert f"{_de(e.ring_heat_j, 2)} J den Ring, {_de(e.mechanical_change_j, 2)} J" in why
    run = r.run(COIL, ALUMINIUM, 1.0)
    assert f"tragen den Ring {_de(run.peak_m, 2)} m hoch" in why
    assert f"{e.rubbed_j * 1000:.0f} mJ gehen an die Reibung" in why
    assert f"{_de(e.switched_j * 1000, 1)} mJ" in why
    assert f"{results['energy'].deviation:.0e}" == "2e-08" and "2 · 10⁻⁸" in why
