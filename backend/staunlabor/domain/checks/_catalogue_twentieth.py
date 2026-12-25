"""The check cases of the twentieth series, merged into ``CASES`` in ``_catalogue``;
that file and ``_catalogue_latest`` are near the size limit: a new exhibit adds its
import and its line here, not there.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case
from staunlabor.domain.checks import analemma
from staunlabor.domain.checks import aurora
from staunlabor.domain.checks import balloon
from staunlabor.domain.checks import bayestest
from staunlabor.domain.checks import betadecay
from staunlabor.domain.checks import boatlift
from staunlabor.domain.checks import boatwalk
from staunlabor.domain.checks import chimneydraft
from staunlabor.domain.checks import chimneyfall
from staunlabor.domain.checks import chocolate
from staunlabor.domain.checks import claycooler
from staunlabor.domain.checks import climbingrope
from staunlabor.domain.checks import cochlea
from staunlabor.domain.checks import cocktail
from staunlabor.domain.checks import coffeespill
from staunlabor.domain.checks import colourblind
from staunlabor.domain.checks import compton
from staunlabor.domain.checks import condensate
from staunlabor.domain.checks import countercurrent
from staunlabor.domain.checks import crane
from staunlabor.domain.checks import crown
from staunlabor.domain.checks import cueball
from staunlabor.domain.checks import curling

from staunlabor.domain.checks import darkadapt
from staunlabor.domain.checks import darkroom
from staunlabor.domain.checks import defib
from staunlabor.domain.checks import diaper
from staunlabor.domain.checks import domains
from staunlabor.domain.checks import dome
from staunlabor.domain.checks import dunes
from staunlabor.domain.checks import editdistance
from staunlabor.domain.checks import firehose
from staunlabor.domain.checks import flashlag
from staunlabor.domain.checks import flicker
from staunlabor.domain.checks import fluteholes
from staunlabor.domain.checks import flutter
from staunlabor.domain.checks import fmradio
from staunlabor.domain.checks import foehn
from staunlabor.domain.checks import fogmirror
from staunlabor.domain.checks import forceplate
from staunlabor.domain.checks import freekick
from staunlabor.domain.checks import frisbee
from staunlabor.domain.checks import geostation
from staunlabor.domain.checks import gravitypendulum
from staunlabor.domain.checks import haircurl
from staunlabor.domain.checks import heatshield
from staunlabor.domain.checks import iondrive
from staunlabor.domain.checks import ketchup
from staunlabor.domain.checks import knots
from staunlabor.domain.checks import ladder
from staunlabor.domain.checks import lakefreeze
from staunlabor.domain.checks import machbands
from staunlabor.domain.checks import magiceye
from staunlabor.domain.checks import mapleseed
from staunlabor.domain.checks import missingtone
from staunlabor.domain.checks import moonlanding
from staunlabor.domain.checks import neckercube
from staunlabor.domain.checks import nightsound
from staunlabor.domain.checks import oceanacid
from staunlabor.domain.checks import oklo
from staunlabor.domain.checks import pagerank
from staunlabor.domain.checks import pelton
from staunlabor.domain.checks import penguins
from staunlabor.domain.checks import pianostretch
from staunlabor.domain.checks import pisa
from staunlabor.domain.checks import pistolshrimp
from staunlabor.domain.checks import popcorn
from staunlabor.domain.checks import pressurecooker
from staunlabor.domain.checks import quantumdice
from staunlabor.domain.checks import radiodish
from staunlabor.domain.checks import rcd
from staunlabor.domain.checks import reactionwheel
from staunlabor.domain.checks import redmoon
from staunlabor.domain.checks import rightangle
from staunlabor.domain.checks import ruin
from staunlabor.domain.checks import seismometer
from staunlabor.domain.checks import sevendigits
from staunlabor.domain.checks import shipgyro
from staunlabor.domain.checks import shockabsorber
from staunlabor.domain.checks import silo
from staunlabor.domain.checks import singingsand
from staunlabor.domain.checks import smokealarm
from staunlabor.domain.checks import solder
from staunlabor.domain.checks import softener
from staunlabor.domain.checks import soundbeam
from staunlabor.domain.checks import souprace
from staunlabor.domain.checks import spaceelevator
from staunlabor.domain.checks import spacejunk
from staunlabor.domain.checks import standup
from staunlabor.domain.checks import steel
from staunlabor.domain.checks import stoneskip
from staunlabor.domain.checks import superglue
from staunlabor.domain.checks import thermalbridge
from staunlabor.domain.checks import treewind
from staunlabor.domain.checks import vformation
from staunlabor.domain.checks import vinyl
from staunlabor.domain.checks import vulcanise
from staunlabor.domain.checks import whipcrack
from staunlabor.domain.checks import whitedwarf
from staunlabor.domain.checks import xraytube
# The twentieth series' cases: `from staunlabor.domain.checks import <id>`, a line each.

TWENTIETH_CASES: dict[str, tuple[Case, ...]] = {
    # The twentieth series.
    "reactionwheel": reactionwheel.CASES,
    "cueball": cueball.CASES,
    "stoneskip": stoneskip.CASES,
    "freekick": freekick.CASES,
    "curling": curling.CASES,
    "chimneyfall": chimneyfall.CASES,
    "shipgyro": shipgyro.CASES,
    "souprace": souprace.CASES,
    "mapleseed": mapleseed.CASES,
    "frisbee": frisbee.CASES,
    "flashlag": flashlag.CASES,
    "magiceye": magiceye.CASES,
    "missingtone": missingtone.CASES,
    "soundbeam": soundbeam.CASES,
    "sevendigits": sevendigits.CASES,
    "darkadapt": darkadapt.CASES,
    "darkroom": darkroom.CASES,
    "colourblind": colourblind.CASES,
    "neckercube": neckercube.CASES,
    "cocktail": cocktail.CASES,
    "flicker": flicker.CASES,
    "boatlift": boatlift.CASES,
    "boatwalk": boatwalk.CASES,
    "geostation": geostation.CASES,
    "crane": crane.CASES,
    "treewind": treewind.CASES,
    "singingsand": singingsand.CASES,
    "dunes": dunes.CASES,
    "ladder": ladder.CASES,
    "standup": standup.CASES,
    "machbands": machbands.CASES,
    "balloon": balloon.CASES,
    "crown": crown.CASES,
    "dome": dome.CASES,
    "fluteholes": fluteholes.CASES,
    "pistolshrimp": pistolshrimp.CASES,
    "silo": silo.CASES,
    "nightsound": nightsound.CASES,
    "cochlea": cochlea.CASES,
    "vinyl": vinyl.CASES,
    "analemma": analemma.CASES,
    "pisa": pisa.CASES,
    "moonlanding": moonlanding.CASES,
    "whipcrack": whipcrack.CASES,
    "aurora": aurora.CASES,
    "whitedwarf": whitedwarf.CASES,
    "heatshield": heatshield.CASES,
    "pianostretch": pianostretch.CASES,
    "spaceelevator": spaceelevator.CASES,
    "redmoon": redmoon.CASES,
    "superglue": superglue.CASES,
    "smokealarm": smokealarm.CASES,
    "haircurl": haircurl.CASES,
    "iondrive": iondrive.CASES,
    "softener": softener.CASES,
    "radiodish": radiodish.CASES,
    "solder": solder.CASES,
    "spacejunk": spacejunk.CASES,
    "diaper": diaper.CASES,
    "oceanacid": oceanacid.CASES,
    "firehose": firehose.CASES,
    "ketchup": ketchup.CASES,
    "steel": steel.CASES,
    "vulcanise": vulcanise.CASES,
    "forceplate": forceplate.CASES,
    "chocolate": chocolate.CASES,
    "rightangle": rightangle.CASES,
    "compton": compton.CASES,
    "popcorn": popcorn.CASES,
    "pelton": pelton.CASES,
    "thermalbridge": thermalbridge.CASES,
    "climbingrope": climbingrope.CASES,
    "claycooler": claycooler.CASES,
    "pressurecooker": pressurecooker.CASES,
    "penguins": penguins.CASES,
    "lakefreeze": lakefreeze.CASES,
    "chimneydraft": chimneydraft.CASES,
    "condensate": condensate.CASES,
    "fogmirror": fogmirror.CASES,
    "xraytube": xraytube.CASES,
    "flutter": flutter.CASES,
    "oklo": oklo.CASES,
    "betadecay": betadecay.CASES,
    "quantumdice": quantumdice.CASES,
    "domains": domains.CASES,
    "gravitypendulum": gravitypendulum.CASES,
    "seismometer": seismometer.CASES,
    "coffeespill": coffeespill.CASES,
    "fmradio": fmradio.CASES,
    "shockabsorber": shockabsorber.CASES,
    "pagerank": pagerank.CASES,
    "rcd": rcd.CASES,
    "defib": defib.CASES,
    "vformation": vformation.CASES,
    "editdistance": editdistance.CASES,
    "bayestest": bayestest.CASES,
    "countercurrent": countercurrent.CASES,
    "foehn": foehn.CASES,
    "ruin": ruin.CASES,
    "knots": knots.CASES,
}
