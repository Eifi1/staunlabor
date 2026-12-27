"""Particles going round, checked: the radio wave that keeps time with protons at 5250 gauss, against Lawrence's patent; the
energy at the edge of the page's small machine, against Wikipedia's ``q²B²r²/(2m)``; how much more slowly a fast proton goes
round, against Wikipedia's relation of frequency, field and radius; the speed at 72 MeV, against PSI's "approximately 37 %";
the energy at 4.5 m in the growing field, against PSI's 590 MeV (derived, the field from PSI's injection); and the ceiling
of an even field, against the integral of Seidel's two equations (derived).

Read on 2026-12-25: the patent in the scan at Google Patents (page 5; the page's text there is OCR), Wikipedia's "Cyclotron"
as wikitext, NIST's CODATA pages, PSI's two pages, Seidel's and Kleeven and Zaremba's CERN lectures at arXiv. The paper of
Lawrence and Livingston (Phys. Rev. 40, 19, 1932) and that of Bethe and Rose (Phys. Rev. 52, 1254, 1937) stand behind the
publisher's bot check and were not read; nothing here rests on them.

What is measured is the engine as the page shows it (:func:`cyclotron.figures`); the expected values are the sources'
formulas worked by hand, in SI units with the masses in kilograms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import cyclotron as engine

_URL_WIKI = "https://en.wikipedia.org/wiki/Cyclotron"
_CITE_SEIDEL = "M. Seidel, “Cyclotrons and Fixed Field Alternating Gradient Accelerators”, arXiv:2105.04477"
_URL_SEIDEL = "https://arxiv.org/abs/2105.04477"

_PATENT = Source(
    cite="E. O. Lawrence, “Method and apparatus for the acceleration of ions”, US patent 1,948,384 (1934), p. 5",
    url="https://patents.google.com/patent/US1948384A/en",
    quote="It is seen that collector currents are obtained for magnetic fields in two very restricted regions only, that "
    "of 5250 and 10,500 gauss. These magnetic fields are those calculated from the theory to cause protons and H2+ ions "
    "respectively to resonate with the oscillating electric field of 37.5 meters wave length.",
)
_PROTON = Source(
    cite="NIST, CODATA 2022, “proton mass”",
    url="https://physics.nist.gov/cgi-bin/cuu/Value?mp",
    quote="Concise form 1.672 621 925 95(52) x 10-27 kg",
)
_ENERGY = Source(
    cite="Wikipedia, “Cyclotron”, §Particle energy",
    url=_URL_WIKI,
    quote="The kinetic energy for particles with speed v is therefore given by: E = ½mv² = q²B²r²/(2m) where r is the "
    "radius at which the energy is to be determined.",
)
_RELATION = Source(
    cite="Wikipedia, “Cyclotron”, §Relativistic considerations",
    url=_URL_WIKI,
    quote="Expressing the speed in this equation in terms of frequency and radius v = 2πfr yields the connection between "
    "the magnetic field strength, frequency, and radius: (1/(2πf))² = (m₀/(qB))² + (r/c)²",
)
_PSI = Source(
    cite="Paul Scherrer Institute, “The PSI proton accelerator”",
    url="https://www.psi.ch/en/research/the-psi-proton-accelerator",
    quote="protons are accelerated to their terminal speed of almost 80% of the speed of light (equivalent to a kinetic "
    "energy of 590 MeV). Protons fed into the large ring cyclotron already have a speed of approximately 37% of the speed "
    "of light (72 MeV) … The principle components of the large PSI ring cyclotron are eight sector magnets and four "
    "accelerator cavities.",
)
_RING = Source(
    cite="Paul Scherrer Institute, “The Ring Cyclotron”",
    url="https://www.psi.ch/en/cas/ring",
    quote="The 72 MeV proton beam from the Injector 2 cyclotron enters the Ring from the back and is injected at a radius "
    "of 2.1 m. The protons are accelerated in about 180 revolutions and are then extracted at the full energy at a radius "
    "of 4.5 m.",
)
_SCALING = Source(
    cite=f"{_CITE_SEIDEL}, equation 6",
    url=_URL_SEIDEL,
    quote="for constant revolution frequency in a cyclotron the following scaling of orbit radius and bending field is "
    "required: R ∝ β, Bz ∝ γ.",
)
_PUSH = Source(
    cite=f"{_CITE_SEIDEL}, §4",
    url=_URL_SEIDEL,
    quote="Taking into account the variation in arrival time, the energy gain of the particles is given by ∆Ek = eVg sin φ, "
    "where φ is the phase of the particle wrt. the RF phase. During the acceleration process the phase change per turn can "
    "be calculated by ∆φ = 2π (B(r) − Biso)/Biso",
)
_LIMIT = Source(
    cite=f"{_CITE_SEIDEL}, §3",
    url=_URL_SEIDEL,
    quote="Historically the development started with the classical cyclotron that is simple to build but is limited by "
    "relativistic effects at proton kinetic energies of roughly 10 MeV.",
)

#: The sources' numbers, in SI units, not taken from the engine: CODATA's proton, the exact charge and speed of light.
_M = 1.67262192595e-27
_E = 1.602176634e-19
_C = 299_792_458.0
_MEV = _E * 1e6
_SMALL = engine.Machine()
_LARGE = engine.Machine(field_t=0.55, radius_m=4.5, gap_kv=1400.0)
_GROWING = engine.Machine(field_t=0.55, radius_m=4.5, gap_kv=1400.0, field="growing")
#: The large machine at 10 kV: 320 pushes to its ceiling, so that the sum is close to the integral.
_WEAK = engine.Machine(field_t=0.55, radius_m=4.5, gap_kv=10.0)


def _setting(m: engine.Machine) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "particle": m.particle,
        "field_t": m.field_t,
        "radius_m": m.radius_m,
        "gap_kv": m.gap_kv,
        "tuned_percent": m.tuned_percent,
        "field": m.field,
    }


def _slower_mhz() -> float:
    """The source's relation solved for ``f``, at the circle where the large machine's protons are fastest."""
    r = engine.figures(_LARGE).top_radius_m
    return 1 / (2 * math.pi * math.hypot(_M / (_E * 0.55), r / _C)) / 1e6


CASES: tuple[Case, ...] = (
    Case(
        key="wave",
        unit="m",
        # The patent's 37.5 m; the formula with today's constants gives 37.457 m.
        expected=lambda: 37.5,
        measured=lambda: _C / (engine.figures(_SMALL).beat_mhz * 1e6),
        # The patent gives three digits: half a unit of the last is 0.13 %.
        tolerance=1.4e-3,
        sources=(_PATENT,),
        setting=_setting(_SMALL),
    ),
    Case(
        key="edge",
        unit="MeV",
        # (1.602e-19 C · 0.525 T · 0.115 m)² / (2 · 1.6726e-27 kg) = 0.17458 MeV.
        expected=lambda: (_E * 0.525 * 0.115) ** 2 / (2 * _M) / _MEV,
        measured=lambda: engine.figures(_SMALL).edge_mev or 0.0,
        # The source's formula is the slow particle's: relativity takes off E/(2mc²) = 9.3e-5 of it.
        tolerance=1e-4,
        sources=(_ENERGY, _PROTON),
        setting=_setting(_SMALL),
    ),
    Case(
        key="slower",
        unit="MHz",
        # At 1.424 m: 8.134 MHz, where a slow proton makes 8.385.
        expected=_slower_mhz,
        measured=lambda: engine.figures(_LARGE).top_turn_mhz,
        # The same relation by another way, the mass in kilograms instead of MeV: CODATA's last digits.
        tolerance=1e-8,
        sources=(_RELATION, _PROTON),
        setting=_setting(_LARGE),
    ),
    Case(
        key="injected",
        unit="",
        # PSI's 37 % at 72 MeV; the engine's proton has 37.08 %.
        expected=lambda: 0.37,
        measured=lambda: engine.share("proton", 72.0),
        # PSI gives two digits: half a unit of the last is 1.4 %.
        tolerance=1.4e-2,
        sources=(_PSI,),
        setting=_setting(_GROWING),
    ),
    Case(
        key="ring",
        unit="MeV",
        # PSI's 590 MeV at 4.5 m. The page's 0.55 T are the rounded field that puts 72 MeV at 2.1 m (0.5525 T).
        expected=lambda: 590.0,
        measured=lambda: engine.figures(_GROWING).edge_mev or 0.0,
        # Half a unit of the last digit of 2.1 m is 2.4 %, and an energy near light's speed goes with more than its square.
        tolerance=5e-2,
        sources=(_RING, _PSI, _SCALING),
        derived=True,
        setting=_setting(_GROWING),
    ),
    Case(
        key="ceiling",
        unit="MeV",
        # √(2 · 0.01 MeV · 938.272 MeV/π) = 2.4440 MeV.
        expected=lambda: math.sqrt(2 * 0.01 * (_M * _C**2 / _MEV) / math.pi),
        measured=lambda: engine.figures(_WEAK).top_mev,
        # 320 single pushes against the integral over them.
        tolerance=1e-5,
        sources=(_PUSH, _RELATION, _LIMIT),
        derived=True,
        setting=_setting(_WEAK),
    ),
)
