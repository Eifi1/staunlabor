"""The ski jump's landing, checked: how hard one lands at the construction point and at the end of the landing area against what FIS's rules plan
with; the landing speed against the rules' own short formula; a jump of 130 m against a study's simulation of the same hill in 2025; and,
derived, a flight without air by its energy and the page's jump summed up in small steps.

No measured landing on this hill was found: the rules' and the study's figures are plans and simulations themselves.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ski_jump_landing as engine

_GASSER = "H.-H. Gasser, Grundlagen der Auslegung des Längsprofils einer Skisprungschanze, FIS, June 2008"
_GASSER_URL = "https://assets.fis-ski.com/f/252177/08fcdef335/grundlagen-f-c3-bcr-die-auslegung.pdf"

_AT_K = Source(
    cite=f"{_GASSER}, chapter 3",
    url=_GASSER_URL,
    quote="Aus langjähriger Erfahrung weiss man, dass 0.90 m für gute Springer ein gutes Mass ist. … Sie ergeben Geschwindigkeiten von "
    "4.2 m/s bzw. 3.7 m/s und sind gleichzusetzen mit der Landegeschwindigkeitskomponente senkrecht zum Aufsprungprofil in K.",
)
_AT_L = Source(
    cite=f"{_GASSER}, chapter 4",
    url=_GASSER_URL,
    quote="Für diese möglichen Grösstweiten bei L soll eine äquivalente Landehöhe von 1.60 m eingeplant werden. Messungen anlässlich der "
    "Skiflug-WM 1976 in Oberstdorf haben gezeigt, dass die damit verbundene Landegeschwindigkeitskomponente senkrecht zum Aufsprungprofil "
    "v┴ von 5.6 m/s noch gestanden werden kann.",
)
_SHORT = Source(
    cite=f"{_GASSER}, equation (11)",
    url=_GASSER_URL,
    quote="gilt mit ausreichender Genauigkeit die lineare Beziehung vK = 0.68*v0 + 12.44.",
)
_FLIGHT = Source(
    cite=f"{_GASSER}, equations (3) and (4)",
    url=_GASSER_URL,
    quote="v̇ = g*sinφ – kW*v²; φ̇ = (g*cosφ – kA*v²)*180/π/v",
)
_CERTIFICATE = Source(
    cite="FIS certificate of jumping hill No. 289 / NOR 39, Trondheim, Granåsen HS 138, 27 August 2024 (scan at skisprungschanzen.com)",
    url="https://skisprungschanzen.com/photos/nor/trondheim_granaasen/HS138_2024.pdf",
    quote="βp = 37,27 ° … β = 33,78 ° … βL = 31,37 ° … rL = 320,00 m … h = 60,70 m … n = 107,24 m … s = 3,00 m … α = 11,50 °",
)
_STUDY = Source(
    cite="M. Virmavirta and others, Front. Sports Act. Living 7:1693699 (2025), table 3, suit 1, a jump of 130 m at Granåsen",
    url="https://doi.org/10.3389/fspor.2025.1693699",
    quote="hmax … (m) 3.65 … Vp … (m s⁻¹) 4.22 … he … (m) 0.91 … Vl … (m s⁻¹) 29.25",
)
_FALL = Source(
    cite="N. Petrone, M. Cognolato, J. A. McNeil, M. Hubbard, arXiv:1611.04448, introduction",
    url="https://arxiv.org/abs/1611.04448",
    quote="it is common to define an “equivalent fall height” (EFH), the kinetic energy associated with the landing velocity component "
    "perpendicular to the landing surface divided by mg",
)

_PAGE = engine.Jump()
#: The second group to K and to L, the first to K and to 130 m, by a tenth of a km/h.
_TO_K = engine.Jump(speed_m_s=97.3 / 3.6)
_TO_L = engine.Jump(speed_m_s=100.0 / 3.6)
_FIRST = engine.Jump(speed_m_s=97.2 / 3.6, flyer="first")
_FAR = engine.Jump(speed_m_s=98.3 / 3.6, flyer="first")
_BARE = engine.Jump(flyer="none")
_G = 9.81


def _bare_landing() -> float:
    """Without air the speed at the landing follows from the drop alone."""
    drop = -engine.track(_BARE)[-1].z_m
    return math.sqrt(27.0**2 + 2.2**2 + 2 * _G * drop)


def _pull(vx: float, vz: float) -> tuple[float, float]:
    """Gravity and the second group's air, across and up: the drag against the way, the lift across it."""
    speed = math.hypot(vx, vz)
    place = math.degrees(math.atan2(-vz, vx)) / 2
    line = int(place)
    drag, lift = (
        1e-5 * (row[line] * (line + 1 - place) + row[line + 1] * (place - line))
        for row in (engine.DRAG["second"], engine.LIFT["second"])
    )
    return speed * (-drag * vx - lift * vz), speed * (-drag * vz + lift * vx) - _G


def _length_in_steps() -> float:
    """The page's jump in steps of a tenth of a millisecond, across and up instead of along the path, to the hill between P and L."""
    step = 1e-4
    table, push = math.radians(11.5), 2.2
    x = z = 0.0
    vx = 27.0 * math.cos(table) + push * math.sin(table)
    vz = -27.0 * math.sin(table) + push * math.cos(table)
    # The circle's middle: 320 m from K, square to the slope of 33.78° there.
    slope = math.radians(33.78)
    middle = (107.24 + 320 * math.sin(slope), -60.70 + 320 * math.cos(slope))
    over = 1.0
    while over > 0:
        ax, az = _pull(vx, vz)
        ax, az = _pull(vx + ax * step / 2, vz + az * step / 2)
        x, z = x + vx * step + ax * step**2 / 2, z + vz * step + az * step**2 / 2
        vx, vz = vx + ax * step, vz + az * step
        # Under the arc only once past P, 91.4 m out.
        before, over = over, (320 - math.hypot(x - middle[0], z - middle[1]) if x > 91.4 else 1.0)
    past = -over / (before - over) * step if x > 91.4 else 0.0
    return 1.005 * math.hypot(x - past * vx, z - past * vz)


CASES: tuple[Case, ...] = (
    Case(
        key="at_k",
        unit="m/s",
        expected=lambda: 4.2,
        measured=lambda: engine.figures(_TO_K).into_m_s,
        # The rule's figure has two digits.
        tolerance=0.012,
        sources=(_AT_K, _CERTIFICATE),
        setting=dict(asdict(_TO_K)),
    ),
    Case(
        key="at_l",
        unit="m",
        expected=lambda: 1.60,
        measured=lambda: engine.figures(_TO_L).height_m,
        tolerance=0.02,
        sources=(_AT_L, _CERTIFICATE),
        setting=dict(asdict(_TO_L)),
    ),
    Case(
        key="landing_speed",
        unit="m/s",
        expected=lambda: 0.68 * 27.0 + 12.44,
        measured=lambda: engine.figures(_FIRST).speed_m_s,
        # Gasser allows such short formulas a few per cent.
        tolerance=0.02,
        sources=(_SHORT, _CERTIFICATE),
        setting=dict(asdict(_FIRST)),
    ),
    Case(
        key="study",
        unit="m",
        expected=lambda: 0.91,
        measured=lambda: engine.figures(_FAR).height_m,
        # Another model, with suits of 2025; its jumper lands 6 % slower.
        tolerance=0.1,
        sources=(_STUDY, _FALL),
        setting=dict(asdict(_FAR)),
    ),
    Case(
        key="bare",
        unit="m/s",
        expected=_bare_landing,
        measured=lambda: engine.figures(_BARE).speed_m_s,
        tolerance=1e-6,
        sources=(_FLIGHT,),
        setting=dict(asdict(_BARE)),
        derived=True,
    ),
    Case(
        key="steps",
        unit="m",
        expected=_length_in_steps,
        measured=lambda: engine.figures(_PAGE).length_m,
        # The table's straight lines meet in corners, which the engine's steps of 0.02 s cut by a millionth.
        tolerance=2e-6,
        sources=(_FLIGHT, _CERTIFICATE),
        setting=dict(asdict(_PAGE)),
        derived=True,
    ),
)
