// Le sapin de caca : empiler 9 étages bien alignés.
import { C, auHasard, boite, ciel, creerNeige, dessinerNeige, etageCaca, etoile, frimousse, lune, ombre, ovale, paquet, peindre, rond, texteContour } from '../art.js'

const BUT = 9
const PARFAIT = ['Parfait !', 'Magnifique !', 'Au poil !', 'Quel artiste !']
const BLAGUES_GAGNE = [
  'Le plus beau sapin du quartier. Ne le sens pas de trop près.',
  'Sapin homologué : ne perd pas ses aiguilles, juste son odeur.',
  'Chef-d’œuvre ! Le musée veut l’exposer, fenêtres ouvertes.',
]
const BLAGUES_PERDU = [
  'Patatras ! L’étage est tombé sur le chat.',
  'À côté ! La nappe blanche s’en souviendra.',
  'Raté. Même un sapin en plastique rigole.',
]

export default {
  id: 'sapin',
  titre: 'Le sapin de caca',
  consigne: 'La touche finale : construis le plus odorant des sapins de Noël.',
  objectif: '9 étages, puis l’étoile !',
  geste: { type: 'toucher', texte: 'Touche pour lâcher l’étage. Vise bien le milieu !' },

  icone(g, x, y, s, t = 0) {
    g.save()
    g.translate(x, y)
    g.scale(s / 100, s / 100)
    ;[76, 58, 40].forEach((l, i) => etageCaca(g, 0, 42 - i * 22, l, 26, 4))
    etoile(g, 0, -31 + Math.sin(t * 4) * 2, 17, C.or, 3.5)
    g.restore()
  },

  create(ctx) {
    const facile = ctx.facile
    const neige = creerNeige(ctx.reduit ? 25 : 60, 23)
    let l = ctx.w
    let h = ctx.h
    let t = 0
    let w0 = Math.min(250, l * 0.68)
    const retrait = () => w0 * (facile ? 0.055 : 0.065)
    const tolerance = facile ? 13 : 7
    let etages = [] // { dx (depuis le centre), l, parfait, age }
    let piece = null
    let chutes = []
    let parfaits = 0
    let finDans = null
    let couronne = 0
    let pause = 0.25

    const e = () => Math.max(30, Math.min(48, h * 0.058))
    const sol = () => h - Math.max(70, h * 0.11)
    const yEtage = (i) => sol() - 34 - i * e() * 0.92
    const support = () => etages.at(-1) ?? { dx: 0, l: w0 }

    function nouvellePiece() {
      const largeur = Math.max(26, support().l - retrait())
      const amplitude = Math.max(40, (l - largeur) / 2 - 8)
      const vitesse = facile ? 92 + etages.length * 6 : 128 + etages.length * 13
      piece = { l: largeur, amplitude, vitesse, parcours: Math.random() < 0.5 ? 0 : amplitude * 2, dx: 0, tombe: null }
      placer()
    }

    // Va-et-vient à vitesse constante : facile à anticiper.
    function placer() {
      const a = piece.amplitude
      const p = piece.parcours % (a * 4)
      piece.dx = p < a * 2 ? p - a : a * 3 - p
    }
    nouvellePiece()

    function poser() {
      const s = support()
      const i = etages.length
      const gauche = Math.max(piece.dx - piece.l / 2, s.dx - s.l / 2)
      const droite = Math.min(piece.dx + piece.l / 2, s.dx + s.l / 2)
      const commun = droite - gauche
      const y = yEtage(i)
      if (commun < 12) {
        chutes.push({ x: l / 2 + piece.dx, y, l: piece.l, vx: Math.sign(piece.dx - s.dx) * 90, vy: 0, rot: 0 })
        piece = null
        finDans = 1.4
        ctx.son('glisse')
        ctx.son('erreur')
        ctx.vibrer(200)
        return
      }
      const parfait = Math.abs(piece.dx - s.dx) <= tolerance
      if (parfait) {
        parfaits++
        etages.push({ dx: s.dx, l: piece.l, parfait: true, age: 0 })
        ctx.son('clochettes')
        ctx.vibrer([20, 30, 20])
        ctx.particules.etoiles(l / 2 + s.dx, y - e() / 2, 10)
        // Sous le pot : au-dessus, le texte cacherait l'étage suivant qui se balance.
        ctx.particules.texte(l / 2, sol() + 56, auHasard(PARFAIT), C.or, 26)
      } else {
        etages.push({ dx: (gauche + droite) / 2, l: commun, parfait: false, age: 0 })
        const depasse = piece.l - commun
        if (depasse > 2) {
          const cote = piece.dx > s.dx ? 1 : -1
          chutes.push({ x: l / 2 + (cote > 0 ? droite + depasse / 2 : gauche - depasse / 2), y, l: depasse, vx: cote * 80, vy: -60, rot: 0 })
          ctx.son('petitProut')
        }
        ctx.son('splotch')
        ctx.vibrer(30)
      }
      ctx.secousse(3)
      piece = null
      if (etages.length === BUT) {
        couronne = 0.001
        finDans = 3.2
      } else pause = 0.3
    }

    return {
      resize(nl, nh) {
        const k = Math.min(250, nl * 0.68) / w0
        w0 *= k
        for (const f of etages) {
          f.l *= k
          f.dx *= k
        }
        l = nl
        h = nh
        if (piece && !piece.tombe) nouvellePiece()
      },
      destroy() {},
      pointer(type) {
        if (type !== 'down' || !piece || piece.tombe !== null || finDans !== null) return
        piece.tombe = 0
        ctx.son('lacher')
      },
      update(dt) {
        t += dt
        for (const f of etages) f.age += dt
        if (piece) {
          if (piece.tombe === null) {
            piece.parcours += piece.vitesse * dt
            placer()
          } else if ((piece.tombe += dt) >= 0.18) poser()
        } else if (finDans === null && (pause -= dt) <= 0) nouvellePiece()
        for (const c of chutes) {
          c.vy += 900 * dt
          c.x += c.vx * dt
          c.y += c.vy * dt
          c.rot += dt * Math.sign(c.vx) * 4
        }
        chutes = chutes.filter((c) => c.y < h + 80)
        if (couronne) {
          const avant = couronne
          couronne += dt
          if (avant < 1.1 && couronne >= 1.1) {
            const haut = support()
            ctx.son('victoire')
            ctx.son('clochettes')
            ctx.particules.confettis(l / 2 + haut.dx, yEtage(BUT) - 10, 90)
            ctx.particules.etoiles(l / 2 + haut.dx, yEtage(BUT) - 8, 14)
          }
        }
        if (finDans !== null && (finDans -= dt) <= 0) {
          if (etages.length >= BUT) ctx.win(auHasard(BLAGUES_GAGNE))
          else ctx.lose(auHasard(BLAGUES_PERDU))
        }
        ctx.setHud({ objectif: `Étages : ${etages.length}/${BUT}`, vies: { texte: `★\uFE0E ${parfaits}` } })
      },
      draw(g) {
        const cx = l / 2
        const he = e()
        const fini = couronne > 1.1
        ciel(g, l, h, fini ? '#0a0f28' : '#141d40', fini ? '#26346b' : '#465a9a')
        lune(g, l * 0.13, h * 0.11, 22)
        dessinerNeige(g, neige, l, h, t)
        ovale(g, cx, h + 20, l * 0.9, h - sol() + 30, C.neige)
        if (fini) {
          const d = g.createRadialGradient(cx, yEtage(4), 20, cx, yEtage(4), l * 0.75)
          d.addColorStop(0, 'rgba(255,201,77,0.4)')
          d.addColorStop(1, 'rgba(255,201,77,0)')
          g.fillStyle = d
          g.fillRect(0, 0, l, h)
        }
        paquet(g, cx - w0 * 0.58, sol() + 26, 46, 40, '#4f7fd6', C.or)
        paquet(g, cx + w0 * 0.6, sol() + 34, 38, 34, C.sapin, C.rouge)
        // Le pot.
        ombre(g, cx, sol() + 6, w0 * 0.56, 10)
        g.beginPath()
        g.moveTo(cx - w0 * 0.42, sol() - 26)
        g.lineTo(cx + w0 * 0.42, sol() - 26)
        g.lineTo(cx + w0 * 0.32, sol() + 8)
        g.lineTo(cx - w0 * 0.32, sol() + 8)
        g.closePath()
        peindre(g, C.rouge, 3.5)
        boite(g, cx - w0 / 2, sol() - 36, w0, 14, 6, C.or, 3.5)

        etages.forEach((f, i) => {
          const ecrase = Math.cos(f.age * 20) * 0.22 * Math.exp(-f.age * 7)
          const x = cx + f.dx
          const y = yEtage(i)
          etageCaca(g, x, y, f.l * (1 + ecrase), he * 1.1 * (1 - ecrase), 3)
          if (f.parfait || fini) {
            // Guirlande.
            const demi = f.l * 0.42
            g.beginPath()
            g.moveTo(x - demi, y - he * 0.66)
            g.quadraticCurveTo(x, y - he * 0.1, x + demi, y - he * 0.66)
            peindre(g, null, 2.5, C.sapin)
            const n = Math.max(2, Math.floor(f.l / 34))
            for (let k = 0; k <= n; k++) {
              const p = k / n
              const bx = x - demi + p * demi * 2
              const by = y - he * 0.66 + 2 * p * (1 - p) * he * 0.56
              const allume = Math.sin(t * 6 + k * 2 + i) > -0.3
              rond(g, bx, by + 2, 4.5, allume ? [C.or, C.rouge, '#7ac7ff', '#fff'][(k + i) % 4] : '#8d8fa8', 1.8)
            }
          }
        })
        if (fini && etages.length) frimousse(g, cx + etages[0].dx, yEtage(0) - he * 0.66, 13, 'content')

        // La petite pointe torsadée du dernier étage : c’est bien un sapin de caca.
        if (etages.length && !couronne) {
          const f = support()
          const x = cx + f.dx
          const y = yEtage(etages.length - 1) - he * 1.02
          g.beginPath()
          g.moveTo(x - 17, y + 3)
          g.quadraticCurveTo(x - 12, y - 13, x + 3, y - 14)
          g.quadraticCurveTo(x + 14, y - 17, x + 9, y - 26)
          g.quadraticCurveTo(x + 27, y - 15, x + 14, y - 6)
          g.quadraticCurveTo(x + 20, y - 3, x + 18, y + 3)
          peindre(g, C.brun, 3)
        }

        for (const c of chutes) {
          g.save()
          g.translate(c.x, c.y - he / 2)
          g.rotate(c.rot)
          etageCaca(g, 0, he / 2, Math.max(8, c.l), he, 3)
          g.restore()
        }

        if (piece) {
          const i = etages.length
          const haut = yEtage(i) - Math.max(34, he)
          const chute = piece.tombe === null ? 0 : (piece.tombe / 0.18) ** 2
          const y = haut + (yEtage(i) - haut) * Math.min(1, chute)
          const x = cx + piece.dx
          etageCaca(g, x, y, piece.l, he * 1.1 * (1 + chute * 0.15), 3)
          const r = Math.min(11, piece.l * 0.11)
          frimousse(g, x, y - he * 0.62, r, piece.tombe === null ? 'malicieux' : 'choque', [Math.sin(t * 3), 0])
        }
        if (couronne) {
          const haut = support()
          const p = Math.min(1, couronne / 1.1)
          const arrivee = yEtage(BUT - 1) - he * 1.1 - 14
          const y = -30 + (arrivee + 30) * (1 - (1 - p) ** 2)
          const pulse = fini ? 1 + Math.sin(t * 7) * 0.08 : 1
          if (fini) {
            g.save()
            g.globalAlpha = 0.3
            rond(g, cx + haut.dx, y, 40 * pulse, C.or, 0)
            g.restore()
          }
          etoile(g, cx + haut.dx, y, 25 * pulse, C.or, 3.5, (1 - p) * 9)
          if (fini) texteContour(g, 'Joyeux Noël !', cx, Math.max(26, y - 58), 30, C.or)
        } else if (!etages.length && t < 4) texteContour(g, 'Touche pour lâcher !', cx, h * 0.24, 22, C.or)
      },
      etat() {
        return {
          score: etages.length,
          total: BUT,
          parfaits,
          piece: piece && piece.tombe === null ? { dx: piece.dx, l: piece.l, vitesse: piece.vitesse } : null,
          support: { dx: support().dx, l: support().l },
        }
      },
    }
  },
}
