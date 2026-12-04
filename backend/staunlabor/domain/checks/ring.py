"""The jumping ring, checked: the stepped circuits against the phase lag of an
RL circuit and the time-averaged force between two circuits, the held ring
against the height where that force carries its weight, the cooled ring's
resistance against the tables, the slit ring against the demonstration, and
the run's energy account.

The ring's resistance and its own inductance are worked out here again from
the ring's size, the tables' resistivity and the loop formula; only the
assumed build (the coil, the coupling and reach, the core's factor on the
ring's inductance) is taken from the engine's inputs.
"""

from __future__ import annotations

import cmath
import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G, bisect
from staunlabor.domain.experiments import ring as engine

_REACTANCE = Source(
    cite="OpenStax, University Physics Volume 2, §15.2 Simple AC Circuits, Eq. 15.8",
    url="https://openstax.org/books/university-physics-volume-2/pages/15-2-simple-ac-circuits",
    quote="V0/I0 = ωL = XL … the current through an inductor lags the potential difference across an inductor by π/2 rad, or a quarter of a cycle.",
)
_PHASE = Source(
    cite="OpenStax, University Physics Volume 2, §15.3 RLC Series Circuits with AC, Eq. 15.9 and 15.10",
    url="https://openstax.org/books/university-physics-volume-2/pages/15-3-rlc-series-circuits-with-ac",
    quote="For the phase angle, … ϕ = tan⁻¹((X_L − X_C)/R) … I0 = V0/Z = V0/√(R² + (X_L − X_C)²)",
)
_FORCE = Source(
    cite="K. V. Poletkin, “Calculation of force and torque between two arbitrarily oriented circular filaments using Kalantarov-Zeitlin's method” (2021), Eq. 13",
    url="https://ar5iv.labs.arxiv.org/html/2106.09496",
    quote="Hence, force can be calculated by F_g = I_p I_s ∂M/∂g,",
)
_COUPLED = Source(
    cite="Wikipedia, “Inductance”, §“Derivation of mutual inductance” and §“Coupling coefficient”",
    url="https://en.wikipedia.org/wiki/Inductance",
    quote="λ_m = N_m Φ_m = Σ_{n=1}^K L_{m,n} i_n … v_m = dλ_m/dt = N_m dΦ_m/dt = Σ_{n=1}^K L_{m,n} di_n/dt … M = k √(L_1 L_2)",
)
_LOOP = Source(
    cite="Wikipedia, “Inductance”, table “Self-inductance of thin wire shapes”, circular loop, and the note on Y",
    url="https://en.wikipedia.org/wiki/Inductance",
    quote="L = μ₀r [ln(8r/a) − 2 + ¼Y + O(a²/r²)] … Y = 1 when the current is evenly spread over the cross-section of the wire (direct current)",
)
_ENERGY = Source(
    cite="Wikipedia, “Inductance”, §“Mutual inductance and magnetic field energy”",
    url="https://en.wikipedia.org/wiki/Inductance",
    quote="The integral of the energy transfer is the magnetic field energy as a function of the currents, W(i) = ½ Σ_{m,n=1}^K i_m L_{m,n} i_n.",
)
_METALS = Source(
    cite="Wikipedia, “Electrical resistivities of the elements (data page)”, the CRC's values, aluminium",
    url="https://en.wikipedia.org/wiki/Electrical_resistivities_of_the_elements_(data_page)",
    quote="T 80 K (−193 °C) 273 K (0 °C) 293 K (20 °C) … 13 Al aluminium use 2.45 nΩm 24.17 nΩm 26.50 nΩm",
)
_DEMONSTRATION = Source(
    cite="Simon Fraser University, Physics Demonstrations, “5K20.30 Jumping Rings”, Overview",
    url="https://www.sfu.ca/physics/demos/demos-experiments/jumping-rings-burnaby.html",
    quote="The slit ring, iron ring, and acrylic ring will not jump at room temperature. A ring cooled in liquid nitrogen will jump higher than an identical ring that is at room temperature.",
)

#: The tables' resistivity of aluminium at 293 K and at 80 K, Ω·m.
AL_WARM_OHM_M = 26.50e-9
AL_COLD_OHM_M = 2.45e-9
MU0 = 4e-7 * math.pi

_COIL = engine.Coil()
_RING = engine.Ring()
_SLIT = engine.Ring(slit=True)

#: The held ring's currents are read over ten whole cycles from 0.4 s, long
#: after the start's transients have died away (the slowest in a few 10 ms).
_FROM_S, _CYCLES = 0.4, 10
#: The floating ring's mean height is read from 3 s to 4 s: the voltage is up
#: at 2 s, and the rub has calmed its bob a tenth of a second later.
_FLOAT_FROM_S, _FLOAT_TO_S = 3.0, 4.0


def _ring_ohm() -> float:
    """``ρ·2πa/(w·h)``, the tables' aluminium at 20 °C."""
    return AL_WARM_OHM_M * 2 * math.pi * _RING.mean_radius_m / (_RING.width_m * _RING.height_m)


def _ring_h() -> float:
    """The loop formula with ``Y = 1`` for a round wire of the ring's
    cross-section, times the core's factor of the assumed build."""
    a, r = _RING.mean_radius_m, math.sqrt(_RING.width_m * _RING.height_m / math.pi)
    return engine.ON_CORE * MU0 * a * (math.log(8 * a / r) - 2 + 1 / 4)


def _omega() -> float:
    return 2 * math.pi * _COIL.frequency_hz


def _mutual(z: float) -> float:
    return _COIL.coupling * math.sqrt(_COIL.inductance_h * _ring_h()) * math.exp(-z / _COIL.reach_m)


def _coil_rms_a(z: float) -> float:
    """The coil's rms current with the ring held at ``z``: from the two
    circuits' equations, ``U = Z₁·I₁ + jωM·I₂`` and ``0 = jωM·I₁ + Z₂·I₂``."""
    w = _omega()
    z1 = complex(_COIL.resistance_ohm, w * _COIL.inductance_h)
    z2 = complex(_ring_ohm(), w * _ring_h())
    m = _mutual(z)
    return abs(_COIL.voltage_v / (z1 - (1j * w * m) ** 2 / z2))


def _push_hand_n(z: float) -> float:
    """``⟨F⟩ = I₁²·ω²·L₂·M·(−M')/(R² + ω²·L₂²)``: the time average of
    ``i₁·i₂·M'`` with the ring's current ``−jωM·I₁/(R + jωL₂)``."""
    w, l2, r = _omega(), _ring_h(), _ring_ohm()
    m = _mutual(z)
    return _coil_rms_a(z) ** 2 * w * w * l2 * m * (m / _COIL.reach_m) / (r * r + (w * l2) ** 2)


def _held() -> engine.RingRun:
    return engine.run(_COIL, _RING, _FROM_S + _CYCLES / _COIL.frequency_hz, press_s=None, clamped_at_m=0.0)


def _window(run: engine.RingRun) -> list[int]:
    end = _FROM_S + _CYCLES / _COIL.frequency_hz
    return [n for n, t in enumerate(run.t_s) if _FROM_S - 1e-9 <= t < end - 1e-9]


def _phase_deg(run: engine.RingRun, values: tuple[float, ...]) -> float:
    """A sampled current's phase over whole cycles, against ``sin ωt``."""
    w = _omega()
    picked = _window(run)
    s = sum(values[n] * math.sin(w * run.t_s[n]) for n in picked)
    c = sum(values[n] * math.cos(w * run.t_s[n]) for n in picked)
    return math.degrees(cmath.phase(complex(s, c)))


def _lag_page() -> float:
    """How far the ring's current is behind the coil's, from the held run."""
    run = _held()
    return (_phase_deg(run, run.coil_a) - _phase_deg(run, run.ring_a)) % 360


def _lag_hand() -> float:
    """A quarter period, the EMF's ``−M·di₁/dt`` behind the coil's current,
    and ``tan⁻¹(ωL₂/R)`` more in the ring."""
    return 90 + math.degrees(math.atan(_omega() * _ring_h() / _ring_ohm()))


def _push_page() -> float:
    run = _held()
    picked = _window(run)
    return sum(run.force_n[n] for n in picked) / len(picked)


def _float_hand_cm() -> float:
    """Where ``⟨F⟩ = m·g``: halving from the coil's top to ten reaches up."""
    weight = 2700.0 * 2 * math.pi * _RING.mean_radius_m * _RING.width_m * _RING.height_m * G
    return 100 * bisect(lambda z: _push_hand_n(z) > weight, 0.0, 10 * _COIL.reach_m, 60)


def _float_page_cm() -> float:
    """The held ring's mean height while it floats, the voltage turned up."""
    run = engine.run(_COIL, _RING, _FLOAT_TO_S, press_s=None, ramp_s=engine.RAMP_S)
    heights = [z for t, z in zip(run.t_s, run.z_m, strict=True) if _FLOAT_FROM_S <= t < _FLOAT_TO_S]
    return 100 * sum(heights) / len(heights)


def _launch() -> engine.EnergyAccount:
    return engine.run(_COIL, _RING, 1.0).energy


def _spent_j() -> float:
    e = _launch()
    return (
        e.coil_heat_j
        + e.ring_heat_j
        + e.rubbed_j
        + e.landed_j
        + e.switched_j
        + e.field_change_j
        + e.mechanical_change_j
    )


CASES: tuple[Case, ...] = (
    Case(
        key="lag",
        unit="°",
        expected=_lag_hand,
        measured=_lag_page,
        # Ten whole cycles of 200 steps; what is left of the start's surge
        # after 0.4 s is under 10⁻⁹ of the currents.
        tolerance=1e-6,
        sources=(_REACTANCE, _PHASE, _LOOP),
        derived=True,
        setting={"ring": "aluminium", "voltage_v": 230.0},
    ),
    Case(
        key="push",
        unit="N",
        expected=lambda: _push_hand_n(0.0),
        measured=_push_page,
        tolerance=1e-6,
        sources=(_FORCE, _COUPLED, _PHASE, _LOOP),
        derived=True,
        setting={"ring": "aluminium", "voltage_v": 230.0},
    ),
    Case(
        key="float",
        unit="cm",
        expected=_float_hand_cm,
        measured=_float_page_cm,
        # The ring trembles at 100 Hz with the force's ripple, by some
        # hundredths of a millimetre, and the push grows faster below its
        # height than it falls above: the mean lies 10⁻⁴ higher.
        tolerance=1e-3,
        sources=(_FORCE, _COUPLED, _PHASE),
        derived=True,
        setting={"ring": "aluminium", "voltage_v": 230.0, "start": "hold"},
    ),
    Case(
        key="cold",
        unit="",
        expected=lambda: AL_WARM_OHM_M / AL_COLD_OHM_M,
        measured=lambda: engine.resistance_ohm(_RING) / engine.resistance_ohm(engine.Ring(cold=True)),
        tolerance=1e-12,
        sources=(_METALS, _DEMONSTRATION),
        setting={"ring": "cold", "voltage_v": 230.0},
    ),
    Case(
        key="slit",
        unit="m",
        expected=lambda: 0.0,
        measured=lambda: engine.run(_COIL, _SLIT, 1.0).peak_m,
        tolerance=0.0,
        sources=(_DEMONSTRATION, _FORCE),
        setting={"ring": "slit", "voltage_v": 230.0, "start": "press"},
    ),
    Case(
        key="energy",
        unit="J",
        expected=lambda: _launch().supplied_j,
        measured=_spent_j,
        # The step's own error: a part in 10⁸ of what the mains gave.
        tolerance=1e-6,
        sources=(_ENERGY, _FORCE),
        derived=True,
        setting={"ring": "aluminium", "voltage_v": 230.0, "start": "press"},
    ),
)
