"""The ship that sails with cylinders, checked: how much more the trial's rotors gave than its propeller, the lift coefficient at a
spin ratio of 3, the spin ratio itself, the ship's speed in 5 m/s beside a reckoning of 1925 (all sourced); the balance of thrust and
resistance, and how far off the bow the wind must come (both derived).

The speed is held to 30 % only: F. Rizzo multiplied wind-tunnel coefficients of a cylinder between two walls by the wind alone,
without the ship's headwind, for rotors 18.5 m high and a heavier resistance. The text on the page says so.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import flettner_rotor as engine

_TRIAL = Source(
    cite="F. Ahlborn, “The Magnus Effect in Theory and in Reality”, NACA Technical Memorandum No. 567 (1930), W. Hoff’s reply, p. 37",
    url="https://ntrs.nasa.gov/api/citations/19930094847/downloads/19930094847.pdf",
    quote="In the propulsion of a ship by a screw propeller (i.e., without rotors), the ship acquired a maximum speed of 7.85 knots "
    "with 134 hp (trip No. 4 of November 24, 1924). When the same ship was operated as a rotor ship (without using the screw "
    "propeller), it acquired a maximum speed of 8.2 knots, 33.4 hp being used to turn the rotors (trip No. 7 of January 6, 1925). "
    "… η = (8.2/7.85)³ 134/33.4 η₀ = 4.58 η₀.",
)
_TILLIG = "F. Tillig, J. W. Ringsberg, “Design, operation and analysis of wind-assisted cargo ships”, Ocean Engineering 211, 107603 (2020)"
_TILLIG_URL = "https://research.chalmers.se/publication/517710/file/517710_Fulltext.pdf"
_LIFT = Source(
    cite=f"{_TILLIG}, section 3.4",
    url=_TILLIG_URL,
    quote="At a spin ratio of SR = 3, for example, the results from (Bordogna et al., 2020) show a lift coefficient of about 6.5, the "
    "results from (Li et al., 2012) about 8.5 and the ShipCLEAN simulations of the full-scale measurements give a lift coefficient "
    "of about 9.5.",
)
_FITS = Source(
    cite=f"{_TILLIG}, equations (2), (7) and (8)",
    url=_TILLIG_URL,
    quote="With the local apparent wind direction, the lift and drag forces can be converted into thrust (T) and side (S) forces, as "
    "expressed in equations (2) and (3). … cL = −0.0046 SR⁵ + 0.1145 SR⁴ − 0.9817 SR³ + 3.1309 SR² − 0.1039 SR (7) "
    "cD = −0.0017 SR⁵ + 0.0464 SR⁴ − 0.4424 SR³ + 1.7243 SR² − 1.641 SR + 0.6375 (8)",
)
_RIZZO = "F. Rizzo, “The Flettner Rotor Ship in the Light of the Kutta-Joukowski Theory and of Experimental Results”, NACA Technical Note No. 228"
_RIZZO_URL = "https://ntrs.nasa.gov/api/citations/19930080992/downloads/19930080992.pdf"
_RATIO = Source(
    cite=f"{_RIZZO} (1925), pp. 10–11",
    url=_RIZZO_URL,
    quote="two cylinders 18.5 m (60.7 ft.) high and 2.8 m (9.2 ft.) in diameter which are revolved at the rate of 120 R.P.M. … by using "
    "wind tunnel data for the same condition, namely, 5 m/s and 120 R.P.M., we get: Fz = 2 Cc Aq = 2 (8.59) (51.7) 1.535 = 1368 kg "
    "= 3016 lb. where Cc corresponding to r = 3.45 is taken from Fig. 6",
)
_SPEED = Source(
    cite=f"{_RIZZO} (1925), pp. 10–11 and Table II",
    url=_RIZZO_URL,
    quote="Under ordinary winds, it has been reported that it makes five or six knots. … The speed corresponding to this propulsive "
    "force is V = 12 (3010/12450)^1/2 = 5.90 knots.",
)

_START = engine.Trip()
_TRIP = engine.Trip(5.7, 90.0, 120.0)
_THREE = engine.Trip(4.56, 90.0, 120.0)
#: Straight against the wind the ship lies still, so the wind felt is the wind.
_STILL = engine.Trip(5.0, 0.0, 120.0)
_FIVE = engine.Trip(5.0, 90.0, 120.0)
_CLOSE = engine.Trip(8.0, 20.0, 120.0)


def _resisted() -> float:
    """Half of 134 hp over 7.85 knots, times the square of how much faster the ship goes now."""
    trial = 7.85 * 1852 / 3600
    return 0.5 * 134 * 735.49875 / trial * (engine.figures(_START).speed_kn / 7.85) ** 2


def _least() -> float:
    """Where ``c_L·sin β = c_D·cos β``, with the fits written out."""
    r = math.pi * 2.8 * 120 / 60 / 8
    lift = -0.0046 * r**5 + 0.1145 * r**4 - 0.9817 * r**3 + 3.1309 * r**2 - 0.1039 * r
    drag = -0.0017 * r**5 + 0.0464 * r**4 - 0.4424 * r**3 + 1.7243 * r**2 - 1.641 * r + 0.6375
    return math.degrees(math.atan(drag / lift))


CASES: tuple[Case, ...] = (
    Case(
        key="trial",
        unit="",
        expected=lambda: 4.58,
        measured=lambda: engine.propeller_w(engine.ROTOR_TRIAL_KN) / (engine.ROTOR_TRIAL_HP * engine.HP_W),
        # Three digits are given.
        tolerance=0.002,
        sources=(_TRIAL,),
        setting=dict(asdict(_TRIP)),
    ),
    Case(
        key="lift",
        unit="",
        expected=lambda: 9.5,
        measured=lambda: engine.coefficients(engine.figures(_THREE).push.ratio or 0.0)[0],
        # "About".
        tolerance=0.01,
        sources=(_LIFT,),
        setting=dict(asdict(_THREE)),
    ),
    Case(
        key="ratio",
        unit="",
        expected=lambda: 3.45,
        measured=lambda: engine.figures(_STILL).push.ratio or 0.0,
        # He reads it off rounded; 17.6 over 5 is 3.52.
        tolerance=0.025,
        sources=(_RATIO,),
        setting=dict(asdict(_STILL)),
    ),
    Case(
        key="speed",
        unit="kn",
        expected=lambda: 5.90,
        measured=lambda: engine.figures(_FIVE).speed_kn,
        # Two reckonings with different rotors, coefficients and hulls; see above.
        tolerance=0.3,
        sources=(_SPEED,),
        setting=dict(asdict(_FIVE)),
    ),
    Case(
        key="balance",
        unit="N",
        expected=_resisted,
        measured=lambda: engine.figures(_START).push.thrust_n,
        tolerance=1e-6,
        sources=(_TRIAL,),
        setting=dict(asdict(_START)),
        derived=True,
    ),
    Case(
        key="close",
        unit="°",
        expected=_least,
        measured=lambda: engine.figures(_CLOSE).least_deg or 0.0,
        tolerance=1e-6,
        sources=(_FITS,),
        setting=dict(asdict(_CLOSE)),
        derived=True,
    ),
)
