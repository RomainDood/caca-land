// Livraison express : lâcher des colis parfumés dans les cheminées depuis le traîneau.
import { C, auHasard, attelage, boite, bulle, caca, ciel, creerNeige, dessinerNeige, ligne, lune, ovale, poly, rond, sapin, texteContour } from '../art.js'

const BUT = 7
const RATES = 5
const GRAVITE = 700
const ELAN = 90
const FREIN = 1.3

const MERCI = ['Oh, merci ?', 'C’est… odorant !', 'Juste ce qu’il me manquait !', 'Quel parfum !', 'Encore mieux qu’un pull !']
const TOIT = ['Mon toit tout neuf !', 'Qui fait ça là-haut ?!', 'Il pleut… du caca ?', 'Raté, Père Noël !']
const MUR = ['Ma fenêtre !', 'Je venais de laver les carreaux !', 'Non mais ça va pas ?!']
const SOL = ['Hé ! Mon bonnet !', 'Voisin mécontent !', 'Juste devant ma porte…']
const BLAGUES_GAGNE = [
  'Sept colis livrés ! Les familles sont… sans voix.',
  'Tournée terminée ! Le renne a perdu son ventre ballonné.',
  'Bravo ! Le Père Noël te propose un CDD jusqu’au 25.',
]
const BLAGUES_PERDU = [
  'Six colis écrasés ! Le service client est débordé.',
  'Les voisins ont porté plainte contre le Père Noël.',
  'Astuce : lâche le colis quand la cible passe sur la cheminée.',
]

const entre = (a, b) => a + Math.random() * (b - a)

export default {
  id: 'livraison',
  titre: 'Livraison express',
  consigne: 'Le renne a trop mangé. Profites-en : livre ses colis dans les cheminées !',
  objectif: '7 livraisons, 5 ratés permis',
  geste: { type: 'toucher', texte: 'Touche quand la cible est sur la cheminée.' },

  icone(g, x, y, s, t = 0) {
    g.save()
    g.translate(x, y)
    g.scale(s / 100, s / 100)
    boite(g, -18, 2, 36, 44, 3, '#a8504a')
    boite(g, -24, -6, 48, 14, 4, C.blanc)
    const p = t % 1.3
    g.translate(0, -30 + (p < 1 ? p * p * 16 : 16))
    colis(g, 0, 0, 34, t)
    g.restore()
  },

  create(ctx) {
    const facile = ctx.facile
    const vitesse = facile ? 82 : 108
    const demi = facile ? 36 : 26
    const neige = creerNeige(ctx.reduit ? 25 : 60, 17)
    let l = ctx.w
    let h = ctx.h
    let t = 0
    let score = 0
    let rates = 0
    let attente = 0
    let lance = 1
    let colisEnVol = []
    let maisons = []
    let finDans = null
    let defile = 0
    let numero = 0
    let gaz = []
    let prochainGaz = 1

    const traineau = () => ({ x: l * 0.25, y: Math.max(64, h * 0.15) + Math.sin(t * 2) * 5, s: Math.min(112, l * 0.29) })
    const depart = () => ({ x: l * 0.25, y: Math.max(64, h * 0.15) + 26 })
    const sol = () => h - 34

    function ajouterMaison(x) {
      const largeur = 136
      const cote = Math.random() < 0.5 ? 0.24 : 0.76
      maisons.push({
        x,
        l: largeur,
        mur: entre(0.14, 0.29),
        cote,
        couleur: ['#c98a4b', '#8a62b8', '#4f7fd6', '#d0706a', '#3f9a78'][numero % 5],
        livree: 0,
        taches: [],
        dit: null,
        n: numero++,
      })
    }
    ajouterMaison(Math.max(l * 0.85, 250))

    const eave = (m) => sol() - Math.max(64, h * m.mur)
    const faitage = (m) => eave(m) - 54
    const toit = (m, x) => {
      const p = Math.max(0, 1 - Math.abs(x - (m.x + m.l / 2)) / (m.l / 2 + 8))
      return eave(m) + (faitage(m) - eave(m)) * p
    }
    const cheminee = (m) => ({ x: m.x + m.l * m.cote, y: faitage(m) - 16 })

    const xColis = (age) => depart().x + (ELAN / FREIN) * (1 - Math.exp(-FREIN * age))
    const yColis = (y0, age) => y0 + 0.5 * GRAVITE * age * age

    /** Où (en coordonnées actuelles de la ville) un colis lâché maintenant atteindrait la hauteur y. */
    function viser(y) {
      const age = Math.sqrt(Math.max(0, (2 * (y - depart().y)) / GRAVITE))
      return xColis(age) + vitesse * age
    }

    const cible = () => maisons.find((m) => !m.livree && cheminee(m).x > viser(cheminee(m).y) - demi - 14)

    function lacher() {
      if (attente > 0 || finDans !== null) return
      colisEnVol.push({ age: 0, y0: depart().y, y: depart().y, x: depart().x, rot: 0 })
      attente = 0.55
      lance = 0
      ctx.son('lacher')
      ctx.son('petitProut')
      ctx.vibrer(20)
    }

    function ecraser(m, x, y, textes) {
      rates++
      ctx.son('splotch')
      ctx.vibrer(60)
      ctx.secousse(6)
      ctx.particules.eclats(x, y, 14, C.brun, 150)
      ctx.particules.texte(x, y - 24, 'SPLAT !', C.rose, 24)
      if (m) {
        m.taches.push({ dx: x - m.x, y })
        m.dit = { texte: auHasard(textes), age: 0 }
      } else {
        ctx.particules.texte(Math.max(100, Math.min(l - 100, x)), y - 54, auHasard(textes), C.blanc, 17)
      }
      if (rates > RATES && finDans === null) finDans = 1.5
    }

    function livrer(m, c) {
      m.livree = 0.001
      m.dit = { texte: auHasard(MERCI), age: 0 }
      score++
      ctx.son('pop')
      ctx.son('clochettes')
      ctx.vibrer(35)
      ctx.particules.etoiles(c.x, c.y, 10)
      ctx.particules.texte(c.x, c.y - 30, `${score}/${BUT} !`, C.or, 26)
      if (score === BUT && finDans === null) {
        finDans = 1.6
        ctx.particules.confettis(l / 2, h * 0.5, 80)
      }
    }

    return {
      resize(nl, nh) {
        l = nl
        h = nh
      },
      destroy() {},
      pointer(type) {
        if (type === 'down') lacher()
      },
      update(dt) {
        t += dt
        attente -= dt
        lance += dt
        const dx = vitesse * dt
        defile += dx
        for (const m of maisons) {
          m.x -= dx
          if (m.livree) m.livree += dt
          if (m.dit && (m.dit.age += dt) > 1.8) m.dit = null
        }
        maisons = maisons.filter((m) => m.x + m.l > -40)
        while (maisons.at(-1).x < l + 40) ajouterMaison(maisons.at(-1).x + entre(246, 300))

        if ((prochainGaz -= dt) <= 0) {
          const tr = traineau()
          gaz.push({ x: tr.x + tr.s * 0.95, y: tr.y + 6, age: 0 })
          prochainGaz = entre(1.2, 2.4)
          ctx.son('petitProut')
        }
        for (const n of gaz) {
          n.age += dt
          n.x -= 70 * dt
        }
        gaz = gaz.filter((n) => n.age < 1.2)

        for (const c of colisEnVol) {
          const avantY = c.y
          c.age += dt
          c.x = xColis(c.age)
          c.y = yColis(c.y0, c.age)
          c.rot += dt * 4
          for (const m of maisons) {
            const ch = cheminee(m)
            if (avantY <= ch.y && c.y >= ch.y && Math.abs(c.x - ch.x) <= demi) {
              c.fini = true
              if (!m.livree) livrer(m, ch)
              else ecraser(m, c.x, ch.y, ['Une seule fois suffit !', 'Ça déborde !'])
              break
            }
            if (c.x >= m.x - 4 && c.x <= m.x + m.l + 4 && c.y >= toit(m, c.x)) {
              c.fini = true
              ecraser(m, c.x, c.y, c.y > eave(m) - 6 ? MUR : TOIT)
              break
            }
          }
          if (!c.fini && c.y >= sol() - 8) {
            c.fini = true
            ecraser(null, c.x, sol() - 8, SOL)
          }
        }
        colisEnVol = colisEnVol.filter((c) => !c.fini)

        if (finDans !== null && (finDans -= dt) <= 0) {
          if (score >= BUT) ctx.win(auHasard(BLAGUES_GAGNE))
          else ctx.lose(auHasard(BLAGUES_PERDU))
        }
        ctx.setHud({ objectif: `Livrés : ${score}/${BUT}`, vies: { texte: `Ratés ${Math.min(rates, RATES)}/${RATES}` } })
      },
      draw(g) {
        ciel(g, l, h, '#0f1634', '#3f54a0')
        lune(g, l * 0.82, h * 0.34, 28)
        g.fillStyle = 'rgba(255,250,240,0.8)'
        for (let i = 0; i < 30; i++) g.fillRect((((i * 131 - defile * 0.08) % l) + l) % l, (i * 67) % (h * 0.55), 2, 2)
        // Ville lointaine et sapins, avec parallaxe.
        for (let i = -1; i < 9; i++) {
          const x = i * 70 - ((defile * 0.3) % 70)
          const hb = 70 + (((Math.floor((defile * 0.3) / 70) + i) * 37) % 50 + 50) % 50
          poly(g, [x, h, x, sol() - hb, x + 34, sol() - hb - 26, x + 68, sol() - hb, x + 68, h], '#2b3768', 0)
        }
        for (let i = -1; i < 5; i++) sapin(g, i * 140 + 100 - ((defile * 0.6) % 140), sol() + 6, 90, { neige: true })

        for (const m of maisons) {
          const e = eave(m)
          const f = faitage(m)
          const ch = cheminee(m)
          // Cheminée derrière le toit.
          boite(g, ch.x - demi + 5, ch.y, demi * 2 - 10, e - ch.y - 6, 2, '#a8504a')
          for (let y = ch.y + 20; y < e - 12; y += 13) ligne(g, [ch.x - demi + 7, y, ch.x + demi - 7, y], '#d98a7c', 2)
          boite(g, m.x + 8, e - 4, m.l - 16, h - e + 8, 4, m.couleur)
          for (const fx of [0.2, 0.62]) {
            const x = m.x + m.l * fx
            const y = e + 16
            boite(g, x, y, 30, 30, 5, m.livree ? '#ffe39a' : '#8ea2d8')
            ligne(g, [x + 15, y, x + 15, y + 30], C.trait, 2.5)
            ligne(g, [x, y + 15, x + 30, y + 15], C.trait, 2.5)
            boite(g, x - 3, y + 28, 36, 8, 4, C.blanc, 2)
          }
          // Toit : on laisse la cheminée dépasser devant sa base.
          poly(g, [m.x - 8, e, m.x + m.l / 2, f, m.x + m.l + 8, e], '#6d3138', 3.5)
          ligne(g, [m.x - 6, e - 3, m.x + m.l / 2, f - 2, m.x + m.l + 6, e - 3], C.blanc, 9)
          const pied = toit(m, ch.x)
          boite(g, ch.x - demi + 5, ch.y, demi * 2 - 10, Math.max(14, pied - ch.y + 4), 2, '#a8504a')
          ligne(g, [ch.x - demi + 8, ch.y + 16, ch.x + demi - 8, ch.y + 16], '#d98a7c', 2)
          boite(g, ch.x - demi, ch.y - 8, demi * 2, 13, 4, m.livree ? '#8ee0a0' : C.blanc)
          ovale(g, ch.x, ch.y - 7, demi - 7, 3.5, '#2a1a1c', 0)
          if (m.livree) {
            const p = Math.min(1, m.livree / 0.4)
            // Le colis remonte dire bonjour.
            caca(g, ch.x, ch.y - 6 - Math.sin(p * Math.PI) * 14, 14 * p, { t, bonnet: true })
          }
          for (const s of m.taches) {
            ovale(g, m.x + s.dx, s.y, 17, 9, C.brun, 2.5)
            ovale(g, m.x + s.dx - 8, s.y + 10, 4, 7, C.brun, 2)
            ovale(g, m.x + s.dx + 9, s.y + 8, 3, 5, C.brun, 2)
          }
        }
        boite(g, -10, sol(), l + 20, h - sol() + 10, 0, C.neige)

        // Repère d'aide : là où tombera le colis.
        const m = cible()
        if (m && finDans === null && cheminee(m).x < l + 10) {
          const ch = cheminee(m)
          const x = viser(ch.y)
          const aligne = facile && Math.abs(x - ch.x) <= demi
          g.save()
          g.globalAlpha = aligne ? 1 : 0.75
          g.setLineDash([5, 5])
          ovale(g, x, ch.y - 8, 16, 7, null, 0)
          g.lineWidth = 3
          g.strokeStyle = aligne ? '#8ee0a0' : C.or
          g.stroke()
          g.restore()
          poly(g, [x - 7, ch.y - 34, x + 7, ch.y - 34, x, ch.y - 23], aligne ? '#8ee0a0' : C.or, 2)
        }

        for (const n of gaz) {
          g.save()
          g.globalAlpha = 0.75 * (1 - n.age / 1.2)
          for (const [dx, dy, r] of [[0, 0, 9], [10, -5, 7], [9, 6, 6]]) rond(g, n.x + dx, n.y + dy, r * (1 + n.age), '#a4dc45', 0)
          g.restore()
        }
        const tr = traineau()
        attelage(g, tr.x, tr.y, tr.s, { t, lance: Math.max(0, 1 - lance * 4) })
        if (attente <= 0 && finDans === null) colis(g, depart().x, depart().y, 22, t)
        for (const c of colisEnVol) {
          g.save()
          g.translate(c.x, c.y)
          g.rotate(Math.sin(c.rot * 2) * 0.35)
          colis(g, 0, 0, 30, t)
          g.restore()
        }
        dessinerNeige(g, neige, l, h, t)
        for (const maison of maisons) {
          if (maison.dit && maison.x + maison.l / 2 > 0 && maison.x + maison.l / 2 < l) bulle(g, maison.dit.texte, maison.x + maison.l / 2, faitage(maison) - 34, l, { taille: 14, max: 160, echelle: Math.min(1, maison.dit.age * 8) })
        }
        if (t < 4 && !score) texteContour(g, 'Touche pour lâcher !', l / 2, h * 0.34, 22, C.or)
      },
      etat() {
        const m = cible()
        return {
          score,
          total: BUT,
          rates,
          pret: attente <= 0,
          vitesse,
          demi,
          ecart: m ? cheminee(m).x - viser(cheminee(m).y) : null,
        }
      },
    }
  },
}

/** Un caca emballé cadeau, centré en (x, y). */
function colis(g, x, y, s, t) {
  g.save()
  g.translate(x, y)
  caca(g, 0, -s * 0.18, s * 0.44, { t })
  boite(g, -s / 2, -s * 0.2, s, s * 0.7, s * 0.1, C.sapin, Math.max(2, s * 0.08))
  boite(g, -s * 0.1, -s * 0.2, s * 0.2, s * 0.7, 0, C.or, 1.5)
  boite(g, -s * 0.56, -s * 0.26, s * 1.12, s * 0.18, s * 0.08, C.rouge, Math.max(1.5, s * 0.07))
  g.restore()
}
