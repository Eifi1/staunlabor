"""The check cases of the twenty-first series, merged into ``CASES`` in ``_catalogue``;
that file and ``_catalogue_latest`` are near the size limit: a new exhibit adds its
import and its line here, not there.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case

# The twenty-first series' cases: `from staunlabor.domain.checks import <id>`, a line each.
from staunlabor.domain.checks import activecarbon
from staunlabor.domain.checks import adaptivemirror
from staunlabor.domain.checks import aeolian
from staunlabor.domain.checks import airless
from staunlabor.domain.checks import aluminium
from staunlabor.domain.checks import banana
from staunlabor.domain.checks import barberpole
from staunlabor.domain.checks import bikedynamo
from staunlabor.domain.checks import birdwire
from staunlabor.domain.checks import bloodflow
from staunlabor.domain.checks import bowlinghook
from staunlabor.domain.checks import bubbleraft
from staunlabor.domain.checks import buswait
from staunlabor.domain.checks import cableecho
from staunlabor.domain.checks import candlesync
from staunlabor.domain.checks import carballoon
from staunlabor.domain.checks import carbondioxide
from staunlabor.domain.checks import cardhouse
from staunlabor.domain.checks import chalksqueak
from staunlabor.domain.checks import chilli
from staunlabor.domain.checks import contrastchart
from staunlabor.domain.checks import cycloidpendulum
from staunlabor.domain.checks import decaychain
from staunlabor.domain.checks import despin
from staunlabor.domain.checks import dimmer
from staunlabor.domain.checks import docking
from staunlabor.domain.checks import dram
from staunlabor.domain.checks import dryice
from staunlabor.domain.checks import dtmf
from staunlabor.domain.checks import earthbulge
from staunlabor.domain.checks import einsteindehaas
from staunlabor.domain.checks import electriceel
from staunlabor.domain.checks import elnino
from staunlabor.domain.checks import equalloud
from staunlabor.domain.checks import falseclimb
from staunlabor.domain.checks import fanboat
from staunlabor.domain.checks import findred
from staunlabor.domain.checks import fingerball
from staunlabor.domain.checks import flashcharge
from staunlabor.domain.checks import forecast
from staunlabor.domain.checks import franckhertz
from staunlabor.domain.checks import fridgeopen
from staunlabor.domain.checks import glugging
from staunlabor.domain.checks import goldilocks
from staunlabor.domain.checks import goldorigin
from staunlabor.domain.checks import gong
from staunlabor.domain.checks import guitarpickup
from staunlabor.domain.checks import hattile
from staunlabor.domain.checks import illusorytriangle
from staunlabor.domain.checks import implant
from staunlabor.domain.checks import io
from staunlabor.domain.checks import ionwind
from staunlabor.domain.checks import jelly
from staunlabor.domain.checks import jetlag
from staunlabor.domain.checks import knucklecrack
from staunlabor.domain.checks import lakeice
from staunlabor.domain.checks import leapyear
from staunlabor.domain.checks import matchstick
from staunlabor.domain.checks import maxwelldemon
from staunlabor.domain.checks import mayonnaise
from staunlabor.domain.checks import megaphone
from staunlabor.domain.checks import melting
from staunlabor.domain.checks import mentalrotation
from staunlabor.domain.checks import neptune
from staunlabor.domain.checks import parking
from staunlabor.domain.checks import picturenails
from staunlabor.domain.checks import piezolighter
from staunlabor.domain.checks import planeholes
from staunlabor.domain.checks import recuperation
from staunlabor.domain.checks import rubblepile
from staunlabor.domain.checks import rulerdrop
from staunlabor.domain.checks import seawater
from staunlabor.domain.checks import secretshare
from staunlabor.domain.checks import seiche
from staunlabor.domain.checks import silver
from staunlabor.domain.checks import singersformant
from staunlabor.domain.checks import sizeweight
from staunlabor.domain.checks import solarstorm
from staunlabor.domain.checks import somersault
from staunlabor.domain.checks import soundflash
from staunlabor.domain.checks import spinlaunch
from staunlabor.domain.checks import startrails
from staunlabor.domain.checks import stereo
from staunlabor.domain.checks import streetpainting
from staunlabor.domain.checks import sunsync
from staunlabor.domain.checks import teleportation
from staunlabor.domain.checks import teslacoil
from staunlabor.domain.checks import tetherball
from staunlabor.domain.checks import thedress
from staunlabor.domain.checks import thermocouple
from staunlabor.domain.checks import tictactoe
from staunlabor.domain.checks import timpani
from staunlabor.domain.checks import toast
from staunlabor.domain.checks import tonethroughnoise
from staunlabor.domain.checks import trackballs
from staunlabor.domain.checks import waterhammer
from staunlabor.domain.checks import weighearth
from staunlabor.domain.checks import wheelie
from staunlabor.domain.checks import windowglass
from staunlabor.domain.checks import wineglass

TWENTYFIRST_CASES: dict[str, tuple[Case, ...]] = {
    # The twenty-first series.
    "carballoon": carballoon.CASES,
    "carbondioxide": carbondioxide.CASES,
    "mayonnaise": mayonnaise.CASES,
    "airless": airless.CASES,
    "goldilocks": goldilocks.CASES,
    "teslacoil": teslacoil.CASES,
    "mentalrotation": mentalrotation.CASES,
    "rubblepile": rubblepile.CASES,
    "falseclimb": falseclimb.CASES,
    "bikedynamo": bikedynamo.CASES,
    "recuperation": recuperation.CASES,
    "wheelie": wheelie.CASES,
    "bowlinghook": bowlinghook.CASES,
    "earthbulge": earthbulge.CASES,
    "einsteindehaas": einsteindehaas.CASES,
    "electriceel": electriceel.CASES,
    "contrastchart": contrastchart.CASES,
    "equalloud": equalloud.CASES,
    "fingerball": fingerball.CASES,
    "somersault": somersault.CASES,
    "spinlaunch": spinlaunch.CASES,
    "tetherball": tetherball.CASES,
    "cycloidpendulum": cycloidpendulum.CASES,
    "soundflash": soundflash.CASES,
    "despin": despin.CASES,
    "toast": toast.CASES,
    "sizeweight": sizeweight.CASES,
    "chilli": chilli.CASES,
    "megaphone": megaphone.CASES,
    "rulerdrop": rulerdrop.CASES,
    "flashcharge": flashcharge.CASES,
    "guitarpickup": guitarpickup.CASES,
    "thedress": thedress.CASES,
    "sunsync": sunsync.CASES,
    "findred": findred.CASES,
    "barberpole": barberpole.CASES,
    "streetpainting": streetpainting.CASES,
    "illusorytriangle": illusorytriangle.CASES,
    "trackballs": trackballs.CASES,
    "tonethroughnoise": tonethroughnoise.CASES,
    "birdwire": birdwire.CASES,
    "solarstorm": solarstorm.CASES,
    "dimmer": dimmer.CASES,
    "piezolighter": piezolighter.CASES,
    "dram": dram.CASES,
    "aluminium": aluminium.CASES,
    "cableecho": cableecho.CASES,
    "bloodflow": bloodflow.CASES,
    "thermocouple": thermocouple.CASES,
    "implant": implant.CASES,
    "docking": docking.CASES,
    "timpani": timpani.CASES,
    "ionwind": ionwind.CASES,
    "aeolian": aeolian.CASES,
    "gong": gong.CASES,
    "dtmf": dtmf.CASES,
    "lakeice": lakeice.CASES,
    "singersformant": singersformant.CASES,
    "stereo": stereo.CASES,
    "chalksqueak": chalksqueak.CASES,
    "startrails": startrails.CASES,
    "io": io.CASES,
    "goldorigin": goldorigin.CASES,
    "knucklecrack": knucklecrack.CASES,
    "adaptivemirror": adaptivemirror.CASES,
    "leapyear": leapyear.CASES,
    "neptune": neptune.CASES,
    "jetlag": jetlag.CASES,
    "candlesync": candlesync.CASES,
    "weighearth": weighearth.CASES,
    "seiche": seiche.CASES,
    "glugging": glugging.CASES,
    "elnino": elnino.CASES,
    "decaychain": decaychain.CASES,
    "teleportation": teleportation.CASES,
    "franckhertz": franckhertz.CASES,
    "windowglass": windowglass.CASES,
    "melting": melting.CASES,
    "maxwelldemon": maxwelldemon.CASES,
    "bubbleraft": bubbleraft.CASES,
    "matchstick": matchstick.CASES,
    "banana": banana.CASES,
    "wineglass": wineglass.CASES,
    "seawater": seawater.CASES,
    "dryice": dryice.CASES,
    "jelly": jelly.CASES,
    "planeholes": planeholes.CASES,
    "silver": silver.CASES,
    "waterhammer": waterhammer.CASES,
    "fanboat": fanboat.CASES,
    "activecarbon": activecarbon.CASES,
    "forecast": forecast.CASES,
    "buswait": buswait.CASES,
    "parking": parking.CASES,
    "cardhouse": cardhouse.CASES,
    "fridgeopen": fridgeopen.CASES,
    "secretshare": secretshare.CASES,
    "tictactoe": tictactoe.CASES,
    "picturenails": picturenails.CASES,
    "hattile": hattile.CASES,
}
