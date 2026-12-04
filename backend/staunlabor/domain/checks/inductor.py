"""Current from the Earth's field, checked: the generator's peak voltage on
an upright axle against the World Magnetic Model's horizontal part at
Winterthur, the east–west axle's against the north and down parts, the dip at
which the needle stays still against the model's inclination, the needle's
steady swing against the driven oscillator's, and the hand's work against
the heat in the wire.

The page draws the browser port (``simulate/inductor.ts``), held to this
engine by ``engine-cases.json``. What is measured here is what the page
shows: the voltage the crank's angle gives (:func:`voltage_v`), the needle
stepped frame by frame (:func:`run`), and the field's brake on the coil
(:func:`brake_n_m`). The expected values are worked out here from the
sources' formulas and with the calculator's own numbers, written out again
rather than taken from the engine.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import bisect
from staunlabor.domain.experiments import inductor as engine

_GENERATOR = Source(
    cite="OpenStax, University Physics Volume 2, §13.6 Electric Generators and Back Emf, Eqs. 13.16 and 13.18",
    url="https://openstax.org/books/university-physics-volume-2/pages/13-6-electric-generators-and-back-emf",
    quote="Noting that the area of the loop is A = lw, and allowing for N loops, we find that ε = NBA ω sin(ωt). "
    "(13.16) This is the emf induced in a generator coil of N turns and area A rotating at a constant angular "
    "velocity ω in a uniform magnetic field B. … where ε₀ = NABω (13.18) is the peak emf",
)
_WINTERTHUR = Source(
    cite="British Geological Survey, World Magnetic Model 2025 calculator, 47.5 °N, 8.72 °E, 0.44 km, 2026-12-03",
    url="https://geomag.bgs.ac.uk/web_service/GMModels/wmm/2025/?latitude=47.5&longitude=8.72&altitude=0.44"
    "&date=2026-12-03&format=json",
    quote='"model": "wmm", "model_revision": "2025" … "total-intensity": {"units": "nT", "value": 48449}, '
    '"declination": {"units": "deg (east)", "value": 3.706}, "inclination": {"units": "deg (down)", "value": '
    '63.644}, "north-intensity": {"units": "nT", "value": 21464}, "east-intensity": {"units": "nT", "value": '
    '1390}, "vertical-intensity": {"units": "nT", "value": 43412}, "horizontal-intensity": {"units": "nT", '
    '"value": 21509}',
)
_WMM = Source(
    cite="Wikipedia, “World Magnetic Model”, lead",
    url="https://en.wikipedia.org/wiki/World_Magnetic_Model",
    quote="The World Magnetic Model (WMM) is a large spatial-scale representation of the Earth's magnetic field. "
    "It was developed jointly by the US National Geophysical Data Center and the British Geological Survey.",
)
_PARTS = Source(
    cite="Wikipedia, “Earth's magnetic field”, §Characteristics",
    url="https://en.wikipedia.org/wiki/Earth%27s_magnetic_field",
    quote="At any location, the Earth's magnetic field can be represented by a three-dimensional vector. … Facing "
    "magnetic North, the angle the field makes with the horizontal is the inclination (I) or magnetic dip. … "
    "Another common representation is in X (North), Y (East) and Z (Down) coordinates.",
)
_EARTH_INDUCTOR = Source(
    cite="Wikipedia, “Inklination (Magnetismus)”, §Beobachtung",
    url="https://de.wikipedia.org/wiki/Inklination_(Magnetismus)",
    quote="Zur genaueren Messung diente früher ein Erdinduktor. Dieser enthielt eine drehbar gelagerte Spule, die "
    "so orientiert wurde, dass ihre Achse parallel zum Erdmagnetfeld steht, erkennbar am Verschwinden der "
    "induzierten Wechselspannung.",
)
_DRIVEN = Source(
    cite="Wikipedia, “Harmonic oscillator”, §Sinusoidal driving force",
    url="https://en.wikipedia.org/wiki/Harmonic_oscillator",
    quote="d²x/dt² + 2ζω₀ dx/dt + ω₀²x = (1/m) F₀ sin(ωt) … The steady-state solution is proportional to the "
    "driving force with an induced phase change φ: x(t) = F₀/(m Z_m ω) sin(ωt + φ), where "
    "Z_m = √((2ω₀ζ)² + (1/ω²)(ω₀² − ω²)²)",
)
_GALVANOMETER = Source(
    cite="Wikipedia, “Galvanometer”, §Operation",
    url="https://en.wikipedia.org/wiki/Galvanometer",
    quote="Careful design of the pole pieces ensures that the magnetic field is uniform so that the angular "
    "deflection of the pointer is proportional to the current. A useful meter generally contains a provision for "
    "damping the mechanical resonance of the moving coil and pointer, so that the pointer settles quickly to its "
    "position without oscillation.",
)
_COPPER = Source(
    cite="Wikipedia, “Electrical resistivity and conductivity”, §Table, copper",
    url="https://en.wikipedia.org/wiki/Electrical_resistivity_and_conductivity",
    quote="This table shows the resistivity (ρ), conductivity and temperature coefficient of various materials at "
    "20 °C … Copper 1.68×10⁻⁸ 59.6×10⁶ 4.04×10⁻³",
)
_TORQUE = Source(
    cite="OpenStax, University Physics Volume 2, §11.5 Force and Torque on a Current Loop, Eqs. 11.21 and 11.22",
    url="https://openstax.org/books/university-physics-volume-2/pages/11-5-force-and-torque-on-a-current-loop",
    quote="If the loop contains N turns of wire, then its magnetic dipole moment is given by μ = NIA n̂. (11.21) "
    "In terms of the magnetic dipole moment, the torque on a current loop due to a uniform magnetic field can be "
    "written simply as τ = μ × B. (11.22)",
)
_BACK_EMF = Source(
    cite="OpenStax, University Physics Volume 2, §13.6 Electric Generators and Back Emf",
    url="https://openstax.org/books/university-physics-volume-2/pages/13-6-electric-generators-and-back-emf",
    quote="Lenz’s law tells us the emf opposes any change, so that the input emf that powers the motor is opposed "
    "by the motor’s self-generated emf, called the back emf of the motor",
)

#: The calculator's numbers, written out again: nT and degrees.
_NORTH_NT = 21464.0
_DOWN_NT = 43412.0
_HORIZONTAL_NT = 21509.0
_INCLINATION_DEG = 63.644

#: Copper at 20 °C, Ω·m, from the table.
_COPPER_OHM_M = 1.68e-8

#: The page's build: 300 turns of 1 mm wire on a ring 1 m across, a meter of
#: ±1 mA and 40 Ω whose needle swings once a second, damped at 0.7.
_COIL = engine.Coil()
_METER = engine.Meter()
_UPRIGHT = engine.preset("vertical")
_EAST_WEST = engine.preset("east_west")


def _setting(axle: engine.Axle, turns_per_s: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the axle, the crank's rate, and the
    build as the page starts it."""
    return {
        "azimuth_deg": axle.azimuth_deg,
        "dip_deg": axle.dip_deg,
        "turns_per_s": turns_per_s,
        "turns": _COIL.turns,
        "diameter_m": _COIL.diameter_m,
        "period_s": _METER.period_s,
    }


def _peak_hand_v(field_nt: float, turns_per_s: float) -> float:
    """``ε₀ = N·A·B·ω`` with ``A = π·D²/4`` and ``ω = 2π·f``."""
    area = math.pi * _COIL.diameter_m**2 / 4
    return _COIL.turns * area * field_nt * 1e-9 * 2 * math.pi * turns_per_s


def _peak_page_v(axle: engine.Axle, turns_per_s: float) -> float:
    """The page's voltage at its strongest over a turn: the best of the run's
    frames, then a golden-section search on the voltage between its
    neighbours."""
    rate = 2 * math.pi * turns_per_s
    frames = engine.run(_COIL, _METER, axle, turns_per_s, 1 / turns_per_s)
    best = max(range(len(frames.voltage_v)), key=lambda k: frames.voltage_v[k])
    lo, hi = frames.theta_rad[best] - rate * engine.FRAME_S, frames.theta_rad[best] + rate * engine.FRAME_S
    g = (math.sqrt(5) - 1) / 2

    def u(theta: float) -> float:
        return engine.voltage_v(_COIL, axle, theta, rate)

    a, b = hi - g * (hi - lo), lo + g * (hi - lo)
    for _ in range(200):
        if u(a) > u(b):
            hi, b = b, a
            a = hi - g * (hi - lo)
        else:
            lo, a = a, b
            b = lo + g * (hi - lo)
    return u((lo + hi) / 2)


def _still_dip_deg() -> float:
    """The axle in the compass's north–south plane, tilted down towards north
    until the needle stays still: where the page's voltage, with the coil
    turned into the upright plane through its axle, changes sign; the bracket
    from level to upright halved a hundred times."""
    north = engine.preset("field").azimuth_deg

    def short_of_it(dip: float) -> bool:
        return engine.voltage_v(_COIL, engine.Axle(azimuth_deg=north, dip_deg=dip), 0.0, 2 * math.pi) < 0

    return bisect(short_of_it, 0.0, 90.0, 100)


def _loop_hand_ohm() -> float:
    """The wire, ``ρ·N·π·D/(π·d²/4)``, and the meter."""
    wire = _COIL.turns * math.pi * _COIL.diameter_m
    return _COPPER_OHM_M * wire / (math.pi * _COIL.wire_diameter_m**2 / 4) + _METER.resistance_ohm


def _swing_hand(turns_per_s: float) -> float:
    """The source's steady amplitude, ``F₀/(m·Z_m·ω)``, with the needle's
    drive ``ω₀²·i/I_fs``: the current's peak over the full scale, divided by
    ``√((1 − r²)² + (2ζr)²)``, ``r = ω/ω₀``."""
    across_nt = math.hypot(_NORTH_NT, _DOWN_NT)
    current = _peak_hand_v(across_nt, turns_per_s) / _loop_hand_ohm()
    omega0 = 2 * math.pi / _METER.period_s
    omega = 2 * math.pi * turns_per_s
    z_m = math.sqrt((2 * omega0 * _METER.damping) ** 2 + (omega0**2 - omega**2) ** 2 / omega**2)
    return omega0**2 * current / _METER.full_scale_a / (z_m * omega)


def _swing_page(turns_per_s: float) -> float:
    """The needle after twenty seconds' turning, frame by frame, where the
    start has died away: its reading and its rate as one swing,
    ``√(s² + (ṡ/ω)²)``."""
    s, v = engine.run(_COIL, _METER, _EAST_WEST, turns_per_s, 20.0).last
    return math.hypot(s, v / (2 * math.pi * turns_per_s))


#: Ten turns at two a second.
_ENERGY_TURNS = 10
_ENERGY_RATE = 2.0


def _work_page_mj(steps: int = 20000) -> float:
    """The hand's work against the field's brake over the ten turns, ``−∫τ dθ``,
    by Simpson's rule over the page's torque, mJ."""
    rate = 2 * math.pi * _ENERGY_RATE
    span = 2 * math.pi * _ENERGY_TURNS
    h = span / steps
    total = sum(
        (1 if k in (0, steps) else 4 if k % 2 else 2) * engine.brake_n_m(_COIL, _METER, _EAST_WEST, k * h, rate)
        for k in range(steps + 1)
    )
    return -total * h / 3 * 1000


def _heat_hand_mj() -> float:
    """The wire's heat over the ten turns: the current's square averages to
    half its peak's, ``(ε₀/R)²·R/2·t``, mJ."""
    peak = _peak_hand_v(math.hypot(_NORTH_NT, _DOWN_NT), _ENERGY_RATE)
    return peak**2 / _loop_hand_ohm() / 2 * (_ENERGY_TURNS / _ENERGY_RATE) * 1000


CASES: tuple[Case, ...] = (
    Case(
        key="peak",
        unit="mV",
        expected=lambda: _peak_hand_v(_HORIZONTAL_NT, 1.0) * 1000,
        measured=lambda: _peak_page_v(_UPRIGHT, 1.0) * 1000,
        # The page's field is the calculator's three parts, each rounded to a
        # nanotesla, and its horizontal one comes out 0.04 nT under the
        # calculator's own: 1.8·10⁻⁶.
        tolerance=5e-5,
        sources=(_GENERATOR, _WINTERTHUR, _WMM),
        setting=_setting(_UPRIGHT, 1.0),
    ),
    Case(
        key="east_west",
        unit="mV",
        expected=lambda: _peak_hand_v(math.hypot(_NORTH_NT, _DOWN_NT), 1.0) * 1000,
        measured=lambda: _peak_page_v(_EAST_WEST, 1.0) * 1000,
        # The same three numbers on both sides: only the search's last bits.
        tolerance=1e-9,
        sources=(_GENERATOR, _PARTS, _WINTERTHUR),
        derived=True,
        setting=_setting(_EAST_WEST, 1.0),
    ),
    Case(
        key="dip",
        unit="°",
        expected=lambda: _INCLINATION_DEG,
        measured=_still_dip_deg,
        # As the first case: the calculator rounds the inclination to a
        # thousandth of a degree, and the page's parts give 63.6434°.
        tolerance=1e-4,
        sources=(_EARTH_INDUCTOR, _WINTERTHUR),
        setting=_setting(engine.preset("field"), 1.0),
    ),
    Case(
        key="needle",
        unit="",
        expected=lambda: _swing_hand(1.0),
        measured=lambda: _swing_page(1.0),
        # Runge–Kutta at a millisecond against the steady state: 2·10⁻¹¹.
        tolerance=1e-8,
        sources=(_DRIVEN, _GALVANOMETER, _COPPER),
        derived=True,
        setting=_setting(_EAST_WEST, 1.0),
    ),
    Case(
        key="energy",
        unit="mJ",
        expected=_heat_hand_mj,
        measured=_work_page_mj,
        # Simpson's rule over 20 000 strips of ten turns.
        tolerance=1e-9,
        sources=(_TORQUE, _BACK_EMF),
        derived=True,
        setting=_setting(_EAST_WEST, _ENERGY_RATE),
    ),
)
