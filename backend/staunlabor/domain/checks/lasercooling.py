"""Cooling with light, checked: rubidium's push by one photon and its Doppler limit against Steck's table; the
photons an atom at rest takes, against his formula; the temperature a line's width below the line, against Chang and
others' formula; sodium's limit against the 240 µK measured in 1985; and the photons that bring an atom from an
airliner's speed to rest (derived from the momentum of light).

Read on 2026-12-24: D. A. Steck, "Rubidium 87 D Line Data" and "Sodium D Line Data" (the PDFs' text), Chang and others
(arXiv 1409.2519), English Wikipedia's "Optical molasses", "Doppler cooling", "Laser cooling", "Recoil temperature" and
"Zeeman slower" (wikitext). The Nobel press release of 1997, which the task names, answered 403 and was not read.
The expected values are the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import laser_cooling as engine

_STECK = "D. A. Steck, “Rubidium 87 D Line Data”"
_STECK_URL = "https://steck.us/alkalidata/rubidium87numbers.pdf"

_RECOIL = Source(
    cite=f"{_STECK}, §2 and Table 3 (D2 line)",
    url=_STECK_URL,
    quote="The recoil velocity vr is the change in the 87Rb atomic velocity when absorbing or emitting a resonant "
    "photon, and is given by vr = ħkL/m. … Recoil Velocity vr 5.8845 mm/s",
)
_LIMIT = Source(
    cite=f"{_STECK}, §2, eq. 10, and Table 3 (D2 line)",
    url=_STECK_URL,
    quote="The Doppler temperature, TD = ħΓ/2kB, is the lowest temperature to which one expects to be able to cool "
    "two-level atoms in optical molasses, due to a balance of Doppler cooling and recoil heating … Doppler "
    "Temperature TD 145.57 µK",
)
_WIDTH = Source(
    cite=f"{_STECK}, Table 3 (D2 line)",
    url=_STECK_URL,
    quote="Wavelength (Vacuum) λ 780.241 209 686(13) nm … Decay Rate/Natural Line Width (FWHM) Γ "
    "38.117(11) × 10⁶ s⁻¹, 2π · 6.0666(18) MHz",
)
_RATE = Source(
    cite=f"{_STECK}, §4.2, eq. 48",
    url=_STECK_URL,
    quote="The (steady state) total photon scattering rate (integrated over all directions and frequencies) is then "
    "given by Γρee(t → ∞): Rsc = (Γ/2) · (I/Isat)/(1 + 4(∆/Γ)² + (I/Isat)).",
)
_CHANG = Source(
    cite="R. Chang and others, “Three-Dimensional Laser Cooling at the Doppler limit”, Phys. Rev. A 90, 063407 "
    "(2014), eq. 3 (arXiv 1409.2519)",
    url="https://arxiv.org/abs/1409.2519",
    quote="the temperature of a 3D molasses formed by three orthogonal pairs of counter-propagating laser beams is, "
    "kB T2level = (ħΓ/2) · (1 + Itot/Isat + (2δ/Γ)²)/(4|δ|/Γ), where the Itot = 6I is the total intensity resulting "
    "from all six laser beams. In the Doppler regime, the minimum possible temperature is achieved for a detuning "
    "δ = −Γ/2 and vanishing intensity.",
)
_CHU = Source(
    cite="Wikipedia, “Optical molasses”, §History (on S. Chu and others, Phys. Rev. Lett. 55, 48 (1985))",
    url="https://en.wikipedia.org/wiki/Optical_molasses",
    quote="The authors measured laser cooling of neutral sodium atoms down to the theoretical Doppler cooling limit by "
    "observing the fluorescence of a hot atomic beam. … The kinetic temperature they obtained was T ≈ 240 μK, not "
    "very different from the Doppler cooling limit in the two-level approximation.",
)
_MASS = Source(
    cite=f"{_STECK}, Tables 1 and 2",
    url=_STECK_URL,
    quote="Atomic Mass m 86.909 180 520(15) u, 1.443 160 895 00(50) × 10⁻²⁵ kg … Planck's Constant h "
    "6.626 070 15 × 10⁻³⁴ J·s (exact)",
)

#: The sources' numbers, written out again by hand.
_H = 6.62607015e-34
_KB = 1.380649e-23
_GAMMA = 38.117e6


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the atom, the tuning in line widths, a beam's strength."""
    out: dict[str, float | str] = {"atom": "rubidium", "detuning": -0.5, "power": 0.1}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="recoil",
        unit="mm/s",
        expected=lambda: 5.8845,
        measured=lambda: engine.figures(engine.Setup()).recoil_m_s * 1000,
        # The table's five digits.
        tolerance=1e-5,
        sources=(_RECOIL,),
        setting=_setting(),
    ),
    Case(
        key="limit",
        unit="µK",
        expected=lambda: 145.57,
        measured=lambda: engine.figures(engine.Setup()).limit_k * 1e6,
        # The table's five digits.
        tolerance=4e-5,
        sources=(_LIMIT,),
        setting=_setting(),
    ),
    Case(
        key="photons",
        unit="1/ms",
        # Six beams of a tenth each: I/Isat = 0.6 on the line, 38.117e6/2 · 0.6/1.6 = 7.147e6 a second.
        expected=lambda: _GAMMA / 2 * 0.6 / 1.6 / 1000,
        measured=lambda: engine.figures(engine.Setup(detuning=0.0)).photons_ms,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_RATE, _WIDTH),
        setting=_setting(detuning=0.0),
    ),
    Case(
        key="tuned",
        unit="µK",
        # δ = −Γ: 145.57 µK · (1 + 0.6 + 4)/4 = 203.8 µK.
        expected=lambda: _H / (2 * math.pi) * _GAMMA / (2 * _KB) * (1 + 0.6 + 4) / 4 * 1e6,
        measured=lambda: (engine.figures(engine.Setup(detuning=-1.0)).settled_k or 0.0) * 1e6,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_CHANG, _WIDTH),
        setting=_setting(detuning=-1.0),
    ),
    Case(
        key="sodium",
        unit="µK",
        # Measured in 1985; the page's limit is 235 µK.
        expected=lambda: 240.0,
        measured=lambda: engine.figures(engine.Setup("sodium", -0.5, 0.02)).limit_k * 1e6,
        # A measured value given as "≈ 240".
        tolerance=0.03,
        sources=(_CHU,),
        setting=_setting(atom="sodium", power=0.02),
    ),
    Case(
        key="stop",
        unit="",
        # m·v/(h/λ): 3.608e-23 over 8.492e-28 kg·m/s.
        expected=lambda: 1.443160895e-25 * 250 / (_H / 780.241209686e-9),
        measured=lambda: engine.figures(engine.Setup()).stop_photons,
        # The same quotient by another hand.
        tolerance=1e-9,
        sources=(_RECOIL, _MASS, _WIDTH),
        derived=True,
        setting=_setting(),
    ),
)
