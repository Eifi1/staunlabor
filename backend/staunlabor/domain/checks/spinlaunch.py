"""The sling into space, checked: the load's weight on the arm against the example in SpinLaunch's own patent, the pull on
the arm against a school team's report on the planned machine; the material's own speed and the mass of the tapered arm
against another patent's two formulas, for its own fibre; the highest point straight up without air against the same
report's reckoning; and the highest point of the page's throw without air against the ellipse it must be (derived).

The arm's mass is an integral in the engine, summed by Simpson's rule; the source gives it with the error function. The
team's report counts the earth's pull as the same at every height; the engine lets it weaken, and climbs a little
higher. SpinLaunch's figures are the company's, by way of its patent, a trade magazine and Wikipedia; no
source read has the large machine they are for as built.

The page draws the browser port (``simulate/spinlaunch.ts``), held to this engine by ``simulate/cases``; what is
measured here is the engine's :func:`figures`, the numbers the page shows.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import spin_launch as engine

_URL_SLING = "https://patents.google.com/patent/US10202210B2/en"
_URL_TETHER = "https://patents.google.com/patent/US6290186B1/en"
_URL_TEAM = "https://www.auckland.ac.nz/assets/des/Docs/1187.pdf"
_TEAM = (
    "Team 1187, a school team's report, “What's the largest payload that could be launched into orbit by slingshot?”, "
    "NZ Engineering Science Competition 2022, University of Auckland"
)
_TESTING = (
    "J. Roper, “Can we reach space a different way by the end of this decade?”, Aerospace Testing International (2022)"
)
_URL_TESTING = "https://aerospacetestinginternational.com/?p=15068"

_PATENT = Source(
    cite="US patent 10,202,210 B2, “Circular mass accelerator” (SpinLaunch)",
    url=_URL_SLING,
    quote="At 535 RPM, the tip of the launch vehicle tether 125 is travelling at 2,800 m/s and is in tension with "
    "16,000 g of radial acceleration (assuming a launch vehicle tether 125 length of 50 m).",
)
_WIKIPEDIA = Source(
    cite="Wikipedia, “SpinLaunch”",
    url="https://en.wikipedia.org/wiki/SpinLaunch",
    quote="The vacuum-sealed centrifuge is able to spin a rocket at speeds of up to 4,700 mph (7,500 km/h; 2.1 km/s) "
    "before releasing it on a trajectory path headed towards low Earth orbit. Once the rocket reaches an altitude of "
    "roughly 200,000 ft (60 km), the rocket would then ignite its engines in order to reach an orbital speed of "
    "17,150 mph (27,600 km/h; 7.666 km/s). Such rockets would be able to carry payloads of up to 440 lb (200 kg), "
    "with a peak centrifugal acceleration of approximately 10,000 g.",
)
_FLIGHTS = Source(
    cite="Wikipedia, “SpinLaunch”",
    url="https://en.wikipedia.org/wiki/SpinLaunch",
    quote="This test accelerator, which is situated at 32°53'6\"N 106°56'18\"W, is 108 ft (33 m) in diameter, which "
    "makes it a one-third scale of the operational system that is being designed. The company's first 10 test flights "
    "reached as much as 30,000 feet (9,100 m) in altitude.",
)
_TURNS = Source(
    cite=_TESTING,
    url=_URL_TESTING,
    quote="“In the laboratory, we have operated above 2km/s [7,200km/h] – the fastest speed ever achieved by a physical "
    "rotating system,” says Wrenn. “That requires thousands of RPM at 12m scale, but about 450 on a 100m system.”",
)
_HOUR = Source(
    cite="P. E. Ross, “Spin Me Up, Scotty—Up Into Orbit”, IEEE Spectrum (21 January 2022)",
    url="https://spectrum.ieee.org/spin-me-up-scotty-up-into-orbit",
    quote="Rather than shoot the satellite in a gun, SpinLaunch would sling it from the end of a carbon-fiber tether that "
    "spins around in a vacuum chamber for as long as an hour before reaching terminal speed.",
)
_PULL = Source(
    cite=f"{_TEAM}, Theoretical approach",
    url=_URL_TEAM,
    quote="This powerful centripetal accelerator has a radius of 45m, with the potential to release an object of mass "
    "11,200kg at a velocity of 8,000km/h. Using the above equation, we can calculate the centripetal force created by "
    "the L100 SpinLaunch. Fc = 1.2291 * 10⁹ N",
)
_ANGLE = Source(
    cite=f"{_TEAM}, Appendix",
    url=_URL_TEAM,
    quote="… a height less than that of the suborbital as it is placed on the ground at a launch angle of 35º.",
)
_LIMIT = Source(
    cite="R. P. Hoyt, R. L. Forward, US patent 6,290,186 B1, “Planar hoytether failure resistant multiline tether”, eq. 1",
    url=_URL_TETHER,
    quote="Vc = √(2T/(F·d)), where T is the tensile strength of the material, F is the design safety factor, and d is "
    "the material density. For Spectra 2000, the best fiber presently available in quantity, T=3.25 GPa, d=0.97 g/cc, "
    "and thus Vc=1.83 km/s for a safety factor of F=2.",
)
_UNTAPERED = Source(
    cite="A. R. Howe, “A tether-assisted space launch system for super-Earths”, arXiv:1805.06438, §3",
    url="https://arxiv.org/abs/1805.06438",
    quote="The functional limit of a momentum exchange tether is given by a characteristic speed of the material, vc, "
    "which is the maximum speed at which an untapered cable can rotate without breaking.",
)
_ARM = Source(
    cite="R. P. Hoyt, R. L. Forward, US patent 6,290,186 B1, eq. 2",
    url=_URL_TETHER,
    quote="A tapered tether capable of giving a payload with mass Mp a velocity increment ΔV has a mass MT given by "
    "MT = Mp √π (ΔV/Vc) e^(ΔV²/Vc²) erf{ΔV/Vc}, where erf {x} is the error function of x.",
)
_UP = Source(
    cite=f"{_TEAM}, Model #1",
    url=_URL_TEAM,
    quote="As a result, in model 1 the distance the projectile is travelling is 160km. To find the maximum mass of the "
    "payload, our final velocity is 0 … Vf² = Vi² + 2ad, Vi = 1771.78 ms⁻¹. … Note that gravitational deceleration is "
    "estimated as -9.81ms-2.",
)
_ENERGY = Source(
    cite="Wikipedia, “Vis-viva equation”",
    url="https://en.wikipedia.org/wiki/Vis-viva_equation",
    quote="It is the direct result of the principle of conservation of mechanical energy which applies when the only "
    "force acting on an object is its own weight which is the gravitational force determined by the product of the "
    "mass of the object and the strength of the surrounding gravitational field.",
)

_PAGE = engine.Sling()
_EXAMPLE = engine.Sling(speed_m_s=2800.0, arm_m=50.0, mass_kg=2000.0)
#: 8,000 km/h, to the hundredth of a metre a second.
_PLANNED = engine.Sling(speed_m_s=2222.22)
_FIBRE = engine.Sling(material="spectra")
_UPWARDS = engine.Sling(speed_m_s=1771.78, angle_deg=90.0)
#: The earth's radius, m, and its pull times that squared, m³/s².
_EARTH_M, _GM = 6_371_000.0, 3.986004418e14


def _figures(s: engine.Sling) -> engine.SpinlaunchFigures:
    return engine.figures(s, engine.fly(s, True), engine.fly(s, False))


def _ellipse_m() -> float:
    """The highest point of a body thrown at 2100 m/s and 35 degrees with no air: there its speed is level, so its
    angular momentum is ``r·v``, and its energy is what it was: ``E·r² + GM·r − L²/2 = 0``, the farther root."""
    energy = 2100**2 / 2 - _GM / _EARTH_M
    swing = _EARTH_M * 2100 * math.cos(math.radians(35))
    return (-_GM - math.sqrt(_GM**2 + 2 * energy * swing**2)) / (2 * energy) - _EARTH_M


def _setting(s: engine.Sling) -> dict[str, float | str]:
    """What "Set it up" sets."""
    return {
        "speed_m_s": s.speed_m_s,
        "arm_m": s.arm_m,
        "material": s.material,
        "safety": s.safety,
        "mass_kg": s.mass_kg,
        "width_m": s.width_m,
        "angle_deg": s.angle_deg,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="weight",
        unit="g",
        expected=lambda: 16_000.0,
        # 2800² / 50 / 9.80665 = 15,989.
        measured=lambda: _figures(_EXAMPLE).load_g,
        # A thousandth: the source rounds to a thousand g.
        tolerance=1e-3,
        sources=(_PATENT, _WIKIPEDIA, _TURNS, _HOUR, _FLIGHTS),
        setting=_setting(_EXAMPLE),
    ),
    Case(
        key="pull",
        unit="N",
        expected=lambda: 1.2291e9,
        # 11,200 · 2222.22² / 45 = 1.22909e9 N.
        measured=lambda: _figures(_PLANNED).pull_n,
        # Five digits in the source.
        tolerance=5e-5,
        sources=(_PULL, _ANGLE),
        setting=_setting(_PLANNED),
    ),
    Case(
        key="limit",
        unit="m/s",
        expected=lambda: 1830.0,
        # √(2 · 3.25e9 / (2 · 970)) = 1830.4 m/s.
        measured=lambda: _figures(_FIBRE).limit_m_s,
        # Three digits in the source.
        tolerance=3e-3,
        sources=(_LIMIT, _UNTAPERED),
        setting=_setting(_FIBRE),
    ),
    Case(
        key="arm",
        unit="",
        # u = 2100/1830.4 = 1.1473: √π · u · e^(u²) · erf(u) = 6.789 loads.
        expected=lambda: (
            math.sqrt(math.pi * 2100**2 * 970 / 3.25e9)
            * math.exp(2100**2 * 970 / 3.25e9)
            * math.erf(math.sqrt(2100**2 * 970 / 3.25e9))
        ),
        measured=lambda: _figures(_FIBRE).arm_loads,
        # A sum of 400 panels against the closed form.
        tolerance=1e-8,
        sources=(_ARM, _LIMIT),
        setting=_setting(_FIBRE),
    ),
    Case(
        key="upwards",
        unit="m",
        expected=lambda: 160_000.0,
        measured=lambda: _figures(_UPWARDS).free_top_m,
        # Three hundredths: the source's pull does not weaken with the height; the page's does, and it climbs 164 km.
        tolerance=0.03,
        sources=(_UP,),
        setting=_setting(_UPWARDS),
    ),
    Case(
        key="ellipse",
        unit="m",
        expected=_ellipse_m,
        measured=lambda: _figures(_PAGE).free_top_m,
        # The stepped path against the closed form.
        tolerance=1e-6,
        sources=(_ENERGY, _ANGLE),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
