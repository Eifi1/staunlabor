"""The leaf that washes itself, checked: the angle of a drop on the tops alone against Cassie and Baxter's formula and with the
hollows full against Wenzel's; the roughness from which the air stays by itself against Naga and others' condition; what the
grains hold a drop back with against the 3 µN of Geyer and others, by their own equation and their own spring constant; the
hold of the drop's edge, the width worked out here a second way (derived); and a grain's hold on smooth wax against the most
that water can draw at it (derived).

What is measured is the engine's :func:`figures`, which the browser port (``simulate/lotus.ts``) is held to.

**No case for the tilt itself.** Geyer and others measured 9° to 10° for 6 µL on pillars that take up a sixteenth of the ground;
the engine gives 13.9° there. The page says so; a case would need half as much again for its tolerance.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lotus_leaf as engine

_ULTRA = "https://en.wikipedia.org/wiki/Ultrahydrophobicity"
_NAGA_CITE = (
    "A. Naga, L. R. J. Scarratt, C. Neto, P. Papadopoulos, D. Vollmer, “Drop Friction and Failure on Superhydrophobic and "
    "Slippery Surfaces”, ACS Nano (2025)"
)
_NAGA_URL = "https://doi.org/10.1021/acsnano.5c01142"
_GEYER_CITE = "F. Geyer et al., “When and how self-cleaning of superhydrophobic surfaces works”, Science Advances 6, eaaw9727 (2020)"
_GEYER_URL = "https://doi.org/10.1126/sciadv.aaw9727"

_CASSIE = Source(
    cite="Wikipedia, “Ultrahydrophobicity”, §Theory",
    url=_ULTRA,
    quote="Cassie and Baxter found that if the liquid is suspended on the tops of microstructures, θ will change to θCB* : "
    "cos θCB* = φ(cos θ + 1) – 1 where φ is the area fraction of the solid that touches the liquid.",
)
_WENZEL = Source(
    cite="Wikipedia, “Ultrahydrophobicity”, §Theory",
    url=_ULTRA,
    quote="Wenzel determined that when the liquid is in intimate contact with a microstructured surface, θ will change to "
    "θW* : cos θW* = r cos θ where r is the ratio of the actual area to the projected area.",
)
_AIR = Source(
    cite=f"{_NAGA_CITE}, §2.2, equation 4 (with Young's law, its equation 1, the first fraction is 1/(−cos Θe))",
    url=_NAGA_URL,
    quote="we can deduce that air pockets are favored when the roughness factor of the surface exceeds, "
    "r > (1 − f)γDA/(γSD − γSA) + f",
)
_FURMIDGE = Source(
    cite=f"{_NAGA_CITE}, equation 7",
    url=_NAGA_URL,
    quote="When this line integral is evaluated at the onset of motion, we obtain Fs = kγDAw(cos Θr − cos Θa) Here, w is the "
    "width of the base of the drop, and Θr and Θa are the apparent receding and advancing contact angles, respectively.",
)
_CATENOID = Source(
    cite=f"{_NAGA_CITE}, equation 8",
    url=_NAGA_URL,
    quote="Reyssat and Quéré’s model can be used in conjunction with the Furmidge equation (eq 7 with k = 24/π³) to obtain an "
    "expression relating the friction force to the solid fraction, F/(γDAw) = (6/π³) ξ ϕ ln(π/ϕ)",
)
_THREE_EIGHT = Source(
    cite="B. Bolteau et al., “Digital microfluidics – How magnetically driven orientation of pillars influences droplet "
    "positioning”, arXiv 2310.10116 (2023), at equation 2",
    url="https://arxiv.org/abs/2310.10116",
    quote="This has been described either by by Rivetti et al. and by Reyssat and Quéré. In this later study, they considered "
    "the variation of contact angle hysteresis to vary with the surface fraction corrected by a term due to the distortion of "
    "the contact line at the scale of a pillar, following equation 2. In their case, they found a value for a of 3.8.",
)
_LIFTING = Source(
    cite=f"{_GEYER_CITE}, “Quantifying the forces during self-cleaning”, equation 5",
    url=_GEYER_URL,
    quote="FL ≈ w (1/10R²) (1/2k) [(3/2)πRφΔγ]² = 1.1 wφ²Δγ²/k … With w ≈ 0.5 mm and k = 0.082 N m−1 for R = 25 µm, the "
    "lateral adhesion force is FL ≈ 3 µN",
)
_CLINGING = Source(
    cite=f"{_GEYER_CITE}, “Quantifying the forces during self-cleaning”, equation 2",
    url=_GEYER_URL,
    quote="FAdh ≈ (3/2)πRφΔγ Here, Δγ is the work of adhesion between the hydrophobic substrate and the particle surface … We "
    "estimate it to be in the order of ∆γ = 0.11 N m−1. To take into account that superhydrophobic surfaces are rough and "
    "roughness greatly reduces the effective contact area between the particle and the surface, we added φ, which is the "
    "surface fraction in contact with the particle surface as compared with the apparent contact area. From SEM images, we "
    "estimate it to be φ ≈ 0.2.",
)

#: The sources' numbers, written out again.
_GAMMA = 0.0728
_WORK = 0.11
#: A drop that stands on 0.5 mm, as Geyer's.
_HALF_MM_UL = 1.95
_COS_WAX = math.cos(math.radians(105))


def _width_mm(volume_ul: float, angle: float) -> float:
    """The drop's width on the ground a second way: Young and Laplace's equation along the drop's side in small equal lengths
    (the engine goes by equal turns), the curvature at the top found by halving."""
    length_mm = 1000 * math.sqrt(_GAMMA / (998 * 9.81))

    def drop(top: float) -> tuple[float, float]:
        ds, turned, volume = top / 2000, 1e-3, 0.0
        x, z = top * turned, top * turned**2 / 2
        while True:
            bend = 2 / top + z / length_mm**2 - math.sin(turned) / x
            half = turned + bend * ds / 2
            x_half, z_half = x + math.cos(turned) * ds / 2, z + math.sin(turned) * ds / 2
            after = turned + (2 / top + z_half / length_mm**2 - math.sin(half) / x_half) * ds
            share = min(1.0, (angle - turned) / (after - turned))
            volume += share * math.pi * x_half**2 * math.sin(half) * ds
            x, z = x + share * math.cos(half) * ds, z + share * math.sin(half) * ds
            if share < 1:
                return 2 * x, volume
            turned = after

    low, high = 0.5, 5.0
    for _ in range(30):
        middle = (low + high) / 2
        low, high = (middle, high) if drop(middle)[1] < volume_ul else (low, middle)
    return drop(low)[0]


def _held_un() -> float:
    """``F = (6/π³)·3.8·φ·ln(π/φ)·γ·w`` for the page's drop, 10 µL on 2 % of tops."""
    width = _width_mm(10.0, math.acos(0.02 * (_COS_WAX + 1) - 1))
    return 1000 * 6 / math.pi**3 * 3.8 * 0.02 * math.log(math.pi / 0.02) * _GAMMA * width


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start, and what the case changes."""
    out: dict[str, float | str] = {
        "surface": "air",
        "volume_ul": 10.0,
        "tilt_deg": 15.0,
        "wax_deg": 105.0,
        "share_pct": 2.0,
        "roughness": 2.0,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="tops",
        unit="°",
        # 0.02 · (cos 105° + 1) − 1 = −0.98518: 170.1°.
        expected=lambda: math.degrees(math.acos(0.02 * (_COS_WAX + 1) - 1)),
        measured=lambda: engine.figures(engine.Setup()).apparent_deg,
        tolerance=1e-9,
        sources=(_CASSIE,),
        setting=_setting(),
    ),
    Case(
        key="soaked",
        unit="°",
        # 2 · cos 105° = −0.5176: 121.2°.
        expected=lambda: math.degrees(math.acos(2 * _COS_WAX)),
        measured=lambda: engine.figures(engine.Setup(surface="wet")).apparent_deg,
        tolerance=1e-9,
        sources=(_WENZEL,),
        setting=_setting(surface="wet"),
    ),
    Case(
        key="air",
        unit="",
        # 0.98/0.25882 + 0.02 = 3.806.
        expected=lambda: 0.98 / -_COS_WAX + 0.02,
        measured=lambda: engine.figures(engine.Setup()).air_from or 0.0,
        tolerance=1e-9,
        sources=(_AIR,),
        setting=_setting(),
    ),
    Case(
        key="dust",
        unit="µN",
        # 1.1 · 0.5 mm · 0.2² · (0.11 N/m)²/(0.082 N/m) = 3.25 µN: the source's "≈ 3 µN".
        expected=lambda: 1.1 * 0.5e-3 * 0.2**2 * _WORK**2 / 0.082 * 1e6,
        measured=lambda: engine.figures(engine.Setup(volume_ul=_HALF_MM_UL)).dirt_un,
        # The source rounds 1.11 to 1.1 and its spring constant to two digits.
        tolerance=0.01,
        sources=(_LIFTING,),
        setting=_setting(volume_ul=_HALF_MM_UL),
    ),
    Case(
        key="edge",
        unit="µN",
        # 0.1935 · 3.8 · 0.02 · ln(157.08) · 72.8 mN/m · 1.226 mm = 6.64 µN.
        expected=_held_un,
        measured=lambda: engine.figures(engine.Setup()).hold_un,
        # The second way goes in steps of a two-thousandth of the drop's radius at its top.
        tolerance=1e-5,
        sources=(_FURMIDGE, _CATENOID, _THREE_EIGHT),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="grain",
        unit="",
        # (3/2)·π·R·0.11 over 2·π·R·0.0728: 1.133 for any R.
        expected=lambda: 0.75 * _WORK / _GAMMA,
        measured=lambda: engine.figures(engine.Setup(surface="smooth")).grip,
        tolerance=1e-9,
        sources=(_CLINGING,),
        derived=True,
        setting=_setting(surface="smooth"),
    ),
)
