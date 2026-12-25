// Sons synthétisés en WebAudio : aucun fichier à charger.
import { lire, ecrire } from './store.js'

let ctx = null
let sortie = null
let bruit = null
let muet = lire('caca:muet') === true

export const estMuet = () => muet

export function basculerMuet() {
  muet = !muet
  ecrire('caca:muet', muet)
  if (sortie) sortie.gain.value = muet ? 0 : 0.7
  return muet
}

/** À appeler depuis un geste : les téléphones n'autorisent le son qu'après un toucher. */
export function debloquer() {
  try {
    if (!ctx) {
      const Audio = window.AudioContext ?? window.webkitAudioContext
      if (!Audio) return
      ctx = new Audio()
      sortie = ctx.createGain()
      sortie.gain.value = muet ? 0 : 0.7
      sortie.connect(ctx.destination)
      bruit = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      const donnees = bruit.getChannelData(0)
      for (let i = 0; i < donnees.length; i++) donnees[i] = Math.random() * 2 - 1
    }
    // iOS passe aussi par « interrupted » après un appel ou un verrouillage.
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
  } catch {
    ctx = null
  }
}

const pret = () => ctx && !muet && ctx.state === 'running'

function enveloppe(debut, duree, volume, attaque = 0.01) {
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, debut)
  g.gain.exponentialRampToValueAtTime(volume, debut + attaque)
  g.gain.exponentialRampToValueAtTime(0.0001, debut + duree)
  g.connect(sortie)
  return g
}

function note(type, de, vers, duree, volume, delai = 0) {
  const t = ctx.currentTime + delai
  const o = ctx.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(de, t)
  o.frequency.exponentialRampToValueAtTime(Math.max(20, vers), t + duree)
  o.connect(enveloppe(t, duree, volume))
  o.start(t)
  o.stop(t + duree + 0.05)
}

function souffle(duree, de, vers, volume, delai = 0, type = 'lowpass') {
  const t = ctx.currentTime + delai
  const source = ctx.createBufferSource()
  source.buffer = bruit
  source.loop = true
  const filtre = ctx.createBiquadFilter()
  filtre.type = type
  filtre.frequency.setValueAtTime(de, t)
  filtre.frequency.exponentialRampToValueAtTime(vers, t + duree)
  source.connect(filtre).connect(enveloppe(t, duree, volume))
  source.start(t)
  source.stop(t + duree + 0.05)
}

// Un prout : une dent de scie grave, hachée par un second oscillateur.
function prout(duree, hauteur, volume = 0.5, delai = 0) {
  const t = ctx.currentTime + delai
  const o = ctx.createOscillator()
  o.type = 'sawtooth'
  o.frequency.setValueAtTime(hauteur * 1.3, t)
  o.frequency.linearRampToValueAtTime(hauteur * (0.6 + Math.random() * 0.8), t + duree)
  const hachoir = ctx.createOscillator()
  hachoir.type = 'square'
  hachoir.frequency.setValueAtTime(22 + Math.random() * 18, t)
  const profondeur = ctx.createGain()
  profondeur.gain.value = hauteur * 0.45
  hachoir.connect(profondeur).connect(o.frequency)
  const filtre = ctx.createBiquadFilter()
  filtre.type = 'lowpass'
  filtre.frequency.value = 700
  o.connect(filtre).connect(enveloppe(t, duree, volume, 0.02))
  o.start(t)
  hachoir.start(t)
  o.stop(t + duree + 0.05)
  hachoir.stop(t + duree + 0.05)
}

const SONS = {
  prout: () => prout(0.18 + Math.random() * 0.3, 70 + Math.random() * 70),
  petitProut: () => prout(0.14, 160 + Math.random() * 60, 0.35),
  grosProut: () => prout(0.7, 60, 0.7),
  splotch: () => {
    souffle(0.28, 2400, 120, 0.8)
    note('sine', 220, 50, 0.22, 0.5)
  },
  clic: () => note('triangle', 520, 380, 0.07, 0.25),
  pop: () => note('sine', 300, 900, 0.1, 0.35),
  saut: () => note('square', 260, 700, 0.18, 0.12),
  glisse: () => note('sine', 1100, 180, 0.55, 0.25),
  lacher: () => note('sine', 800, 300, 0.25, 0.2),
  boum: () => {
    souffle(0.35, 900, 80, 0.8)
    note('triangle', 130, 40, 0.3, 0.6)
  },
  erreur: () => note('square', 180, 110, 0.22, 0.15),
  alerte: () => {
    note('square', 620, 620, 0.09, 0.14)
    note('square', 830, 830, 0.14, 0.14, 0.12)
  },
  clochettes: () => {
    for (let i = 0; i < 5; i++) note('sine', [1568, 2093, 1760, 2349, 2637][i], [1568, 2093, 1760, 2349, 2637][i], 0.35, 0.14, i * 0.08)
  },
  victoire: () => {
    ;[523, 659, 784, 1047].forEach((f, i) => note('triangle', f, f, i === 3 ? 0.5 : 0.18, 0.3, i * 0.12))
    prout(0.25, 120, 0.3, 0.62)
  },
  echec: () => {
    ;[392, 370, 349].forEach((f, i) => note('sawtooth', f, f * 0.97, 0.22, 0.12, i * 0.22))
    prout(0.6, 75, 0.45, 0.68)
  },
  explosion: () => {
    souffle(0.8, 5000, 100, 1)
    prout(0.9, 65, 0.8)
    for (let i = 0; i < 6; i++) note('sine', 1200 + i * 260, 1200 + i * 260, 0.4, 0.12, 0.15 + i * 0.07)
  },
}

export function jouer(nom) {
  if (!pret()) return
  try {
    SONS[nom]?.()
  } catch {
    // Un son raté ne doit jamais arrêter le jeu.
  }
}

export function vibrer(motif) {
  try {
    navigator.vibrate?.(motif)
  } catch {
    // Non pris en charge.
  }
}

/** Prout de plus en plus gros pour le paquet cadeau. */
export function gonfle(n) {
  if (!pret()) return
  prout(0.2 + n * 0.12, 180 - n * 24, 0.3 + n * 0.09)
}
