// Cache-caca : fouiller le salon de Noël pour retrouver les 6 cacas.
import { C, auHasard, boite, bonhomme, bulle, caca, etoile, fumet, frimousse, ligne, lune, ombre, ovale, paquet, peindre, poly, rond, sapin, texteContour } from '../art.js'

const L = 360
const H = 560
const NB = 6

const BLAGUES_GAGNE = [
  'Six sur six ! Le salon sent de nouveau… enfin, non, pas vraiment.',
  'Bravo, détective ! Sherlock Crotte n’aurait pas fait mieux.',
  'Tous retrouvés ! Ils boudent : ils voulaient jouer jusqu’au réveillon.',
]
const BLAGUES_PERDU = [
  'Temps écoulé ! Il en reste un quelque part. Bon appétit pour le réveillon.',
  'Raté ! Les cacas sont champions du monde de cache-cache.',
  'Trop tard : mamie vient de s’asseoir sur l’un d’eux.',
]

function chaussette(g, couleur, t) {
  g.save()
  g.rotate(Math.sin(t * 1.4) * 0.03)
  ligne(g, [0, -36, 0, -28], C.trait, 3)
  g.beginPath()
  g.moveTo(-14, -28)
  g.lineTo(14, -28)
  g.lineTo(14, 8)
  g.bezierCurveTo(18, 14, 30, 16, 28, 28)
  g.bezierCurveTo(24, 40, -2, 36, -12, 24)
  g.closePath()
  peindre(g, couleur)
  ovale(g, 20, 27, 7, 7, C.or, 0)
  boite(g, -18, -32, 36, 13, 6, C.blanc)
  g.restore()
}

// Chaque cachette : (x, y) = bas de l'objet, zone = [largeur, hauteur] touchable.
const CACHETTES = [
  {
    id: 'lutin', x: 56, y: 170, zone: [66, 78],
    surprise: ['Lutin vexé : « Hé ! Je faisais la sieste ! »', 'Le lutin : « Frappe avant d’entrer ! »'],
    son: 'saut',
    dessin(g, { t, a }) {
      const hop = -Math.sin(Math.min(1, a) * Math.PI) * 26
      g.translate(0, hop)
      ovale(g, -10, -3, 10, 5, C.rouge, 2.5)
      ovale(g, 10, -3, 10, 5, C.rouge, 2.5)
      poly(g, [-15, -6, -9, -34, 9, -34, 15, -6], C.sapin)
      boite(g, -12, -19, 24, 5, 2, C.trait, 0)
      poly(g, [-18, -48, -28, -55, -15, -40], C.peau, 2.5)
      poly(g, [18, -48, 28, -55, 15, -40], C.peau, 2.5)
      rond(g, 0, -45, 17, C.peau)
      frimousse(g, 0, -46, 9, a > 0 && a < 4 ? 'choque' : 'endormi')
      poly(g, [-18, -55, -2, -82, 24, -66, 18, -55], C.sapin)
      rond(g, 24, -66, 4.5, C.or, 2)
      boite(g, -19, -59, 38, 7, 3, C.rouge, 2.5)
    },
  },
  {
    id: 'bonhomme', x: 306, y: 172, zone: [66, 86],
    surprise: ['« Ma tête ! Rends-moi ma tête ! »', 'Rien… à part un cerveau en neige.'],
    son: 'pop',
    dessin(g, { t, a }) {
      bonhomme(g, 0, 0, 74, t, Math.sin(Math.min(1, a / 0.9) * Math.PI))
    },
  },
  {
    id: 'biscuits', x: 180, y: 232, zone: [70, 62],
    surprise: ['Plus un seul biscuit. Suspect : un homme en rouge.', 'Des miettes. Que des miettes.'],
    son: 'pop',
    dessin(g, { a }) {
      const leve = Math.sin(Math.min(1, a / 0.9) * Math.PI)
      boite(g, -27, -34, 54, 34, 7, '#4f7fd6')
      etoile(g, 0, -17, 10, C.or, 2)
      g.translate(-leve * 14, -34 - leve * 20)
      g.rotate(-leve * 0.45)
      boite(g, -30, -9, 60, 11, 5, '#4f7fd6')
      rond(g, 0, -12, 5, C.or, 2.5)
    },
  },
  {
    id: 'foyer', x: 180, y: 404, zone: [92, 82],
    surprise: ['De la suie partout. Tu ressembles à un ramoneur.', 'Une botte coincée ! « Au secours », dit une grosse voix.'],
    son: 'boum',
    dessin(g, { t }) {
      for (const [dx, angle] of [[-10, 0.25], [10, -0.25]]) {
        g.save()
        g.translate(dx, -9)
        g.rotate(angle)
        boite(g, -27, -7, 54, 13, 6, '#8a5530')
        g.restore()
      }
      for (let i = -1; i <= 1; i++) {
        const f = 1 + Math.sin(t * 9 + i * 2) * 0.16
        g.beginPath()
        g.moveTo(i * 17 - 10, -14)
        g.quadraticCurveTo(i * 17 - 13, -30, i * 17, -14 - (i ? 30 : 46) * f)
        g.quadraticCurveTo(i * 17 + 13, -30, i * 17 + 10, -14)
        g.closePath()
        peindre(g, '#ff9b3d', 2)
        ovale(g, i * 17, -20, 4.5, 9 * f, C.or, 0)
      }
    },
  },
  {
    id: 'chaussette-rouge', x: 134, y: 286, zone: [52, 70], ancre: -32,
    surprise: ['Une chaussette qui pue ! Au moins trois semaines.', 'Pouah ! Ça, c’est pire qu’un caca.'],
    son: 'petitProut',
    dessin(g, { t, a }) {
      g.translate(0, -36)
      chaussette(g, C.rouge, t)
      if (a > 0 && a < 1.8) fumet(g, 0, -26, 50, t, 0.8)
    },
  },
  {
    id: 'chaussette-verte', x: 228, y: 286, zone: [52, 70], ancre: -32,
    surprise: ['Une orange oubliée depuis 2019.', 'Trouée ! Ton gros orteil serait ravi.'],
    son: 'pop',
    dessin(g, { t }) {
      g.translate(0, -36)
      chaussette(g, C.sapin, t + 2)
    },
  },
  {
    id: 'sapin', x: 56, y: 428, zone: [92, 190],
    surprise: ['Une boule te tombe sur le nez. Bien fait !', 'Des aiguilles plein la main. Aïe !'],
    son: 'clochettes',
    dessin(g, { t, a }) {
      if (a > 0 && a < 1) g.rotate(Math.sin(a * 24) * 0.07 * (1 - a))
      sapin(g, 0, 0, 184, { decore: true, t, neige: false })
    },
  },
  {
    id: 'fauteuil', x: 298, y: 432, zone: [112, 112],
    surprise: ['La télécommande ! Disparue depuis la Toussaint.', 'Un vieux bonbon collé. Tu le gardes ?'],
    son: 'boum',
    dessin(g, { a }) {
      const leve = Math.sin(Math.min(1, a / 0.9) * Math.PI)
      boite(g, -40, -106, 80, 78, 24, C.rouge)
      boite(g, -44, -44, 88, 36, 8, C.rougeOmbre)
      g.save()
      g.translate(0, -48 - leve * 26)
      g.rotate(-leve * 0.3)
      boite(g, -34, -8, 68, 20, 9, '#f0667a')
      g.restore()
      boite(g, -55, -64, 22, 58, 11, C.rouge)
      boite(g, 33, -64, 22, 58, 11, C.rouge)
      for (const x of [-40, 40]) boite(g, x - 5, -8, 10, 9, 2, C.brun, 2.5)
    },
  },
  {
    id: 'chat', x: 58, y: 504, zone: [88, 68],
    surprise: ['Chat outré : « MIAOU ! Et les bonnes manières ?! »', 'Le chat te fixe. Il note ton nom.'],
    son: 'erreur',
    dessin(g, { t, a }) {
      const fache = a > 0 && a < 2
      const hop = fache ? -Math.sin(Math.min(1, a / 0.6) * Math.PI) * 30 : 0
      ombre(g, 0, 0, 40)
      g.translate(0, hop)
      const gris = '#8b90a6'
      ligne(g, [-28, -12, -42, -14, -42 + Math.sin(t * 2) * 5, -36], C.trait, 13)
      ligne(g, [-28, -12, -42, -14, -42 + Math.sin(t * 2) * 5, -36], gris, 7)
      ovale(g, -6, -18, 31, fache ? 23 : 18, gris)
      for (const x of [-18, -6, 6]) ligne(g, [x, -34, x + 3, -26], '#5d6177', 4)
      poly(g, [8, -42, 12, -60, 24, -48], gris)
      poly(g, [28, -48, 40, -58, 40, -38], gris)
      rond(g, 25, -31, 19, gris)
      if (fache) {
        frimousse(g, 25, -34, 9, 'choque')
        ligne(g, [13, -44, 21, -40], C.trait, 2.5)
        ligne(g, [37, -44, 29, -40], C.trait, 2.5)
      } else {
        frimousse(g, 25, -33, 9, 'endormi')
        texteContour(g, 'z', 46 + Math.sin(t * 2) * 3, -58 - ((t * 8) % 10), 13)
      }
      for (const s of [-1, 1]) ligne(g, [25 + s * 10, -23, 25 + s * 27, -25], C.blanc, 1.5)
      ovale(g, 8, -3, 8, 5, C.blanc, 2.5)
      ovale(g, 26, -3, 8, 5, C.blanc, 2.5)
    },
  },
  {
    id: 'paquet-rouge', x: 146, y: 478, zone: [72, 70],
    surprise: ['Encore des chaussettes. Merci, tata.', 'Un pull qui gratte, taille éléphant.'],
    son: 'pop',
    dessin(g, { a }) {
      ombre(g, 0, 0, 38)
      paquet(g, 0, 0, 58, 54, C.rouge, C.or, { ouvert: Math.sin(Math.min(1, a / 0.9) * Math.PI) })
    },
  },
  {
    id: 'paquet-bleu', x: 224, y: 536, zone: [86, 82],
    surprise: ['Un diable à ressort ! BOING !', 'Vide. Le cadeau, c’est la boîte.'],
    son: 'saut',
    dessin(g, { a }) {
      ombre(g, 0, 0, 46)
      paquet(g, 0, 0, 70, 64, '#4f7fd6', '#f2a7c0', { ouvert: Math.sin(Math.min(1, a / 0.9) * Math.PI) })
    },
  },
  {
    id: 'buche', x: 312, y: 508, zone: [88, 70],
    surprise: ['C’est bien du chocolat. Ouf.', 'La bûche est intacte. Plus pour longtemps.'],
    son: 'pop',
    dessin(g, { a }) {
      ombre(g, 0, 0, 46)
      ovale(g, 0, -6, 45, 11, C.blanc)
      const leve = Math.sin(Math.min(1, a / 0.9) * Math.PI)
      g.translate(0, -leve * 30)
      g.rotate(leve * 0.25)
      boite(g, -34, -38, 66, 30, 13, '#6b3a20')
      for (const y of [-31, -23, -16]) ligne(g, [-22, y, 12, y + 1], '#8f5634', 2.5)
      ovale(g, 27, -23, 9, 14, '#f3d3a0')
      ovale(g, 27, -23, 4, 7, null, 2)
      rond(g, -10, -40, 5, C.rouge, 2)
      poly(g, [-4, -40, 9, -50, 10, -38], C.sapin, 2)
    },
  },
  {
    id: 'botte', x: 122, y: 552, zone: [68, 68],
    surprise: ['Une botte pleine de neige fondue. Splouich.', 'Un marron glacé. Vraiment très glacé.'],
    son: 'splotch',
    dessin(g, { a }) {
      ombre(g, 4, 0, 36)
      if (a > 0 && a < 1) g.rotate(Math.sin(a * 16) * 0.45 * (1 - a))
      g.beginPath()
      g.moveTo(-20, -48)
      g.lineTo(8, -48)
      g.lineTo(9, -26)
      g.bezierCurveTo(28, -26, 34, -16, 32, -3)
      g.lineTo(-20, -3)
      g.closePath()
      peindre(g, '#2f3552')
      boite(g, -24, -56, 36, 13, 6, C.blanc)
      boite(g, -23, -6, 58, 8, 3, C.trait, 0)
    },
  },
]

function decor(g, t, haut, bas) {
  g.fillStyle = '#c8575f'
  g.fillRect(-200, haut, L + 400, 404 - haut)
  g.fillStyle = 'rgba(255,250,240,0.1)'
  for (let x = -198; x < L + 200; x += 30) g.fillRect(x, haut, 12, 404 - haut)
  g.fillStyle = '#b9804e'
  g.fillRect(-200, 404, L + 400, bas - 404)
  for (let y = 434, i = 0; y < bas; y += 34, i++) {
    ligne(g, [-200, y, L + 200, y], '#99653a', 2)
    for (let x = -180 + (i % 3) * 55; x < L + 200; x += 165) ligne(g, [x, y, x, y - 30], '#99653a', 2)
  }
  boite(g, -200, 396, L + 400, 12, 0, '#8a3a44', 2.5)
  ovale(g, 180, 490, 130, 56, '#2f7a63')
  ovale(g, 180, 490, 104, 42, null, 3)

  // Fenêtre enneigée.
  boite(g, 126, 30, 108, 108, 8, C.nuit, 6)
  lune(g, 206, 56, 12)
  g.fillStyle = C.blanc
  for (let i = 0; i < 14; i++) {
    const y = 34 + ((i * 29 + t * (12 + (i % 4) * 5)) % 100)
    g.fillRect(132 + ((i * 41) % 96), y, 3, 3)
  }
  ovale(g, 180, 134, 50, 9, C.neige, 0)
  ligne(g, [180, 30, 180, 138], C.blanc, 6)
  ligne(g, [126, 84, 234, 84], C.blanc, 6)
  boite(g, 118, 136, 124, 10, 4, C.blanc)

  // Guirlande.
  for (let i = 0; i < 2; i++) {
    g.beginPath()
    g.moveTo(-20 + i * 200, haut + 6)
    g.quadraticCurveTo(80 + i * 200, haut + 40, 180 + i * 200, haut + 6)
    peindre(g, null, 3)
    for (let k = 1; k < 6; k++) {
      const p = k / 6
      const x = -20 + i * 200 + p * 200
      const y = haut + 6 + 2 * p * (1 - p) * 34
      ovale(g, x, y + 7, 4.5, 6.5, Math.sin(t * 3 + k + i) > -0.4 ? [C.or, C.rouge, '#7ac7ff'][k % 3] : '#8d8fa8', 2)
    }
  }

  // Étagères.
  for (const x of [56, 306]) {
    const y = x < 180 ? 170 : 172
    boite(g, x - 40, y, 80, 9, 3, C.brun)
    poly(g, [x - 24, y + 9, x - 24, y + 24, x - 9, y + 9], C.brun, 2.5)
  }

  // Cheminée.
  boite(g, 98, 240, 164, 166, 4, '#a8504a', 4)
  for (let y = 258, i = 0; y < 400; y += 18, i++) {
    ligne(g, [101, y, 259, y], '#d98a7c', 2)
    for (let x = 101 + (i % 2) * 20 + 20; x < 259; x += 40) ligne(g, [x, y, x, y - 17], '#d98a7c', 2)
  }
  g.beginPath()
  g.roundRect(132, 312, 96, 94, [44, 44, 0, 0])
  peindre(g, '#2a1a1c', 4)
  boite(g, 90, 232, 180, 16, 5, C.brun, 4)
}

export default {
  id: 'cache',
  titre: 'Cache-caca',
  consigne: 'Six petits cacas jouent à cache-cache dans le salon. Fouille partout !',
  objectif: 'Trouve les 6 cacas en 45 secondes',
  geste: { type: 'toucher', texte: 'Touche un objet pour le fouiller. Surveille les fumets verts !' },

  icone(g, x, y, s, t = 0) {
    g.save()
    g.translate(x, y)
    g.scale(s / 100, s / 100)
    caca(g, 6, 22, 30, { t, expr: 'malicieux' })
    paquet(g, -4, 46, 62, 46, C.rouge, C.or, { ouvert: 0.05 })
    g.restore()
  },

  create(ctx) {
    const duree = ctx.facile ? 60 : 45
    const spots = CACHETTES.map((c) => ({ ...c, cache: false, fouille: false, a: 0, trouveDepuis: 0 }))
    const melange = [...spots]
    for (let i = melange.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[melange[i], melange[j]] = [melange[j], melange[i]]
    }
    for (const s of melange.slice(0, NB)) s.cache = true

    let echelle = 1
    let ox = 0
    let oy = 0
    let H0 = 0
    let temps = duree
    let t = 0
    let trouves = 0
    let parle = null
    let indice = null
    let prochainIndice = 1.2
    let finDans = null

    function resize(l, h) {
      echelle = Math.min(l / L, (h - 8) / H)
      ox = (l - L * echelle) / 2
      oy = (h - H * echelle) * 0.5
      H0 = h
    }
    resize(ctx.w, ctx.h)

    const versEcran = (x, y) => [ox + x * echelle, oy + y * echelle]
    const centre = (s) => [s.x, s.y - s.zone[1] / 2]

    function fouiller(s) {
      const [cx, cy] = versEcran(...centre(s))
      if (s.fouille) {
        s.a = 0.55
        ctx.son('clic')
        return
      }
      s.fouille = true
      s.a = 0.001
      if (s.cache) {
        trouves++
        ctx.son('pop')
        ctx.son('prout')
        ctx.vibrer(40)
        ctx.particules.etoiles(cx, cy, 10)
        ctx.particules.texte(cx, cy - 34, `${trouves}/${NB} !`, C.or, 26)
        if (indice?.s === s) indice = null
        parle = null
        if (trouves === NB) {
          finDans = 1.5
          ctx.son('clochettes')
          ctx.particules.confettis(ctx.w / 2, ctx.h * 0.6, 70)
        }
      } else {
        if (!ctx.facile) {
          temps -= 1
          ctx.particules.texte(cx, cy - 20, '-1 s', C.rose, 20)
        }
        ctx.son(s.son)
        ctx.vibrer(20)
        parle = { s, texte: auHasard(s.surprise), age: 0 }
      }
    }

    return {
      resize,
      destroy() {},
      pointer(type, x, y) {
        if (type !== 'down' || finDans !== null) return
        const px = (x - ox) / echelle
        const py = (y - oy) / echelle
        // Le dernier dessiné est au-dessus.
        for (let i = spots.length - 1; i >= 0; i--) {
          const s = spots[i]
          if (Math.abs(px - s.x) <= s.zone[0] / 2 && py <= s.y + 6 && py >= s.y - s.zone[1]) return fouiller(s)
        }
      },
      update(dt) {
        t += dt
        for (const s of spots) {
          if (s.a > 0) s.a += dt
          if (s.cache && s.fouille) s.trouveDepuis += dt
        }
        if (parle && (parle.age += dt) > 2.2) parle = null
        if (indice && (indice.age += dt) > 2.2) indice = null
        if (finDans !== null) {
          finDans -= dt
          if (finDans <= 0) {
            if (trouves === NB) ctx.win(auHasard(BLAGUES_GAGNE))
            else ctx.lose(auHasard(BLAGUES_PERDU))
          }
        } else {
          temps -= dt
          if ((prochainIndice -= dt) <= 0) {
            const restants = spots.filter((s) => s.cache && !s.fouille && s !== indice?.s)
            if (restants.length) indice = { s: auHasard(restants), age: 0 }
            prochainIndice = ctx.facile ? 1.6 : 2.8
          }
          if (temps <= 0) {
            temps = 0
            finDans = 0.9
            ctx.son('erreur')
          }
        }
        ctx.setHud({ objectif: `Trouvés : ${trouves}/${NB}`, temps })
      },
      draw(g) {
        g.save()
        g.translate(ox, oy)
        g.scale(echelle, echelle)
        decor(g, t, -oy / echelle, (H0 - oy) / echelle)
        for (const s of spots) {
          g.save()
          g.translate(s.x, s.y)
          s.dessin(g, { t, a: s.a })
          g.restore()
        }
        // Indices : fumet, et pendant un court instant des yeux qui dépassent.
        const visibles = ctx.facile ? spots.filter((s) => s.cache && !s.fouille) : indice ? [indice.s] : []
        for (const s of visibles) {
          const age = ctx.facile ? (t + s.x) % 2.8 : indice.age
          const haut = s.y - s.zone[1] + (s.ancre ? 16 : 14)
          fumet(g, s.x, haut + 6, 56, t, ctx.facile ? 0.9 : Math.min(1, (2.2 - age) * 2))
          if (age < 0.9) {
            const monte = Math.sin((age / 0.9) * Math.PI)
            g.save()
            g.beginPath()
            g.rect(s.x - 30, haut - 30, 60, 34)
            g.clip()
            const y = haut + 24 - monte * 28
            ovale(g, s.x, y + 6, 20, 16, C.brun)
            frimousse(g, s.x, y, 10, 'malicieux', [Math.sin(t * 6), 0])
            g.restore()
          }
        }
        for (const s of spots) {
          if (!s.fouille) continue
          if (s.cache) {
            // Le caca bondit hors de sa cachette puis reste là, tout fier.
            const p = Math.min(1, s.trouveDepuis / 0.5)
            const saut = Math.sin(p * Math.PI) * 46
            const atterri = s.trouveDepuis - 0.5
            const squash = p < 1 ? -0.2 : Math.cos(atterri * 18) * 0.3 * Math.exp(-atterri * 5)
            const y = s.y - (1 - p) * s.zone[1] * 0.4 - saut - 1
            caca(g, s.x, y, 23 * Math.min(1, 0.4 + p), { t, squash, expr: s.trouveDepuis < 1 ? 'content' : 'malicieux', bonnet: true })
          } else {
            const x = s.x + s.zone[0] / 2 - 14
            const y = s.y - 10
            rond(g, x, y, 9, '#7d86a3', 2.5)
            ligne(g, [x - 3.5, y - 3.5, x + 3.5, y + 3.5], C.blanc, 2.5)
            ligne(g, [x + 3.5, y - 3.5, x - 3.5, y + 3.5], C.blanc, 2.5)
          }
        }
        g.restore()
        if (parle) {
          const [x, y] = versEcran(parle.s.x, parle.s.y - parle.s.zone[1] + 8)
          bulle(g, parle.texte, x, Math.max(y, 86), ctx.w, { taille: 15, max: 220, echelle: Math.min(1, parle.age * 9) })
        }
      },
      etat() {
        return {
          temps,
          score: trouves,
          total: NB,
          cachettes: spots.map((s) => {
            const [x, y] = versEcran(...centre(s))
            return { id: s.id, x, y, l: s.zone[0] * echelle, h: s.zone[1] * echelle, caca: s.cache, fouille: s.fouille }
          }),
        }
      },
    }
  },
}
