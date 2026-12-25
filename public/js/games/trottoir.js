// Trottoir miné : poser des cacas que la neige recouvre avant l'arrivée des passants.
import { C, POLICE, auHasard, boite, bulle, caca, ciel, creerNeige, dessinerNeige, etoile, fumet, ligne, lune, ombre, ovale, passant, peindre, poly, rond, sapin, texteContour } from '../art.js'

const BUT = 6
const MAX = 3
const TYPES = ['mamie', 'affaires', 'livreur', 'enfant', 'touriste']

const SPLOTCH = {
  mamie: ['Oh ! Mon dentier !', 'De mon temps, les crottes étaient polies !', 'Youpi… ah non.'],
  affaires: ['Je vous rappelle, je glisse !', 'Mon beau costume !', 'Ça, ce n’est pas dans l’agenda.'],
  livreur: ['Colis fragiiiile !', 'Livraison express… sur les fesses !'],
  enfant: ['ENCORE ! ENCORE !', 'Maman, j’ai fait un dérapage !'],
  touriste: ['Magnifique ! Photo !', 'Spécialité locale ?', 'Oh là là, so French !'],
}
const ESQUIVE = {
  mamie: ['Pas folle, la mamie !', 'Hop là !'],
  affaires: ['Bien tenté.', 'J’ai l’œil !'],
  livreur: ['Raté !', 'Pas aujourd’hui !'],
  enfant: ['Saut périlleux !', 'Même pas peur !'],
  touriste: ['Attention, the caca !', 'Oups là !'],
}
const BLAGUES_GAGNE = [
  'Six victimes ! La mairie cherche le coupable. Chut…',
  'Le trottoir est officiellement classé zone glissante.',
  'Bravo ! Les passants marchent désormais sur les mains.',
]
const BLAGUES_PERDU = [
  'La rue est restée propre. Quel scandale !',
  'Temps écoulé : les passants ont tous regardé leurs pieds.',
  'Astuce de pro : pose ton piège loin devant eux, la neige fait le reste.',
]

const BOUTIQUES = [
  { nom: 'Jouets', mur: '#8a62b8', store: C.or },
  { nom: 'Bûches', mur: '#d0706a', store: C.sapin },
  { nom: 'Chocolats', mur: '#4f7fd6', store: C.rouge },
  { nom: 'Sapins', mur: '#c98a4b', store: '#4f7fd6' },
]

export default {
  id: 'trottoir',
  titre: 'Trottoir miné',
  consigne: 'Pose un caca sur le trottoir et laisse la neige le cacher avant qu’un passant arrive.',
  objectif: '6 glissades en 45 secondes',
  geste: { type: 'toucher', texte: 'Touche le trottoir, bien en avance sur les passants. 3 pièges à la fois.' },

  icone(g, x, y, s, t = 0) {
    g.save()
    g.translate(x, y)
    g.scale(s / 100, s / 100)
    passant(g, 4, 24, 76, 'mamie', { pose: 'chute', rot: -0.85 + Math.sin(t * 5) * 0.08, expr: 'choc' })
    caca(g, -12, 46, 23, { t })
    g.restore()
  },

  create(ctx) {
    const duree = ctx.facile ? 60 : 45
    const delaiNeige = ctx.facile ? 0.45 : 0.8
    const neige = creerNeige(ctx.reduit ? 30 : 80, 5)
    let l = ctx.w
    let h = ctx.h
    let sol = h * 0.72
    let taille = 100
    let t = 0
    let temps = duree
    let score = 0
    let pieges = []
    let passants = []
    let arrivee = 0.2
    let dernierType = ''
    let dernierSens = 1
    let finDans = null
    let aide = 4

    function resize(nl, nh) {
      for (const p of passants) p.x *= nl / l
      for (const c of pieges) c.x *= nl / l
      l = nl
      h = nh
      sol = Math.round(h * 0.72)
      taille = Math.max(76, Math.min(112, h * 0.15))
    }
    resize(l, h)

    function faireArriver() {
      let type = auHasard(TYPES)
      while (type === dernierType) type = auHasard(TYPES)
      dernierType = type
      dernierSens = Math.random() < 0.75 ? -dernierSens : dernierSens
      const dir = dernierSens
      const x = dir > 0 ? -45 : l + 45
      if (passants.some((p) => p.dir === dir && Math.abs(p.x - x) < 90)) return
      const base = type === 'enfant' ? 66 : type === 'mamie' ? 44 : type === 'affaires' ? 64 : 54
      passants.push({ type, dir, x, v: base * (ctx.facile ? 0.85 : 1) * (0.9 + Math.random() * 0.2), phase: Math.random() * 6, etat: 'marche', age: 0, victime: false, dit: null, ditAge: 0 })
    }
    faireArriver()

    const dire = (p, texte) => {
      p.dit = texte
      p.ditAge = 0
    }

    function glisser(p, c) {
      p.etat = 'chute'
      p.age = 0
      p.victime = true
      p.x0 = c.x
      pieges = pieges.filter((x) => x !== c)
      score++
      ctx.son('splotch')
      ctx.son('glisse')
      ctx.vibrer(60)
      ctx.secousse(9)
      ctx.particules.eclats(c.x, sol, 16)
      ctx.particules.eclats(c.x, sol, 8, C.brun, 150)
      ctx.particules.texte(Math.max(70, Math.min(l - 70, c.x)), sol - taille * 1.55, 'SPLOTCH !', C.or, 30)
      dire(p, auHasard(SPLOTCH[p.type]))
      if (score === BUT && finDans === null) finDans = 2
    }

    return {
      resize,
      destroy() {},
      pointer(type, x, y) {
        if (type !== 'down' || finDans !== null) return
        if (y < sol - taille * 1.15) {
          ctx.particules.texte(Math.max(100, Math.min(l - 100, x)), y, 'Plus bas, sur le trottoir !', C.blanc, 16)
          return
        }
        if (pieges.length >= MAX) {
          ctx.son('erreur')
          ctx.particules.texte(l / 2, sol - taille * 1.3, '3 pièges maximum !', C.rose, 19)
          return
        }
        const px = Math.max(22, Math.min(l - 22, x))
        if (pieges.some((c) => Math.abs(c.x - px) < 30)) return
        pieges.push({ x: px, age: 0 })
        aide = 0
        ctx.son('petitProut')
        ctx.vibrer(15)
        ctx.particules.eclats(px, sol, 6, C.neige, 90)
      },
      update(dt) {
        t += dt
        aide -= dt
        if (finDans !== null) {
          if ((finDans -= dt) <= 0) {
            if (score >= BUT) ctx.win(auHasard(BLAGUES_GAGNE))
            else ctx.lose(auHasard(BLAGUES_PERDU))
          }
        } else {
          temps -= dt
          if (temps <= 0) {
            temps = 0
            finDans = 0.9
            ctx.son('erreur')
          }
          if ((arrivee -= dt) <= 0) {
            faireArriver()
            arrivee = 1 + Math.random() * 0.7
          }
        }
        for (const c of pieges) c.age += dt
        // Au bout d'un moment, le piège est enfoui trop profond pour servir.
        pieges = pieges.filter((c) => {
          if (c.age < 9) return true
          ctx.particules.texte(c.x, sol - 24, 'Enfoui !', C.neige, 15)
          return false
        })
        for (const p of passants) {
          p.age += dt
          p.ditAge += dt
          if (p.dit && p.ditAge > 2) p.dit = null
          if (p.etat === 'marche') {
            const v = p.victime ? p.v * 2 : p.v
            p.x += p.dir * v * dt
            p.phase += dt * v * 0.14
            if (p.victime) continue
            for (const c of pieges) {
              const devant = (c.x - p.x) * p.dir
              if (devant < -10 || devant > 34) continue
              if (c.age < delaiNeige) {
                p.etat = 'saut'
                p.age = 0
                ctx.son('saut')
                dire(p, auHasard(ESQUIVE[p.type]))
                break
              }
              if (devant <= 4) {
                glisser(p, c)
                break
              }
            }
          } else if (p.etat === 'saut') {
            p.x += p.dir * Math.max(110, p.v * 1.6) * dt
            if (p.age >= 0.65) p.etat = 'marche'
          } else if (p.etat === 'chute') {
            const q = Math.min(1, p.age / 0.75)
            p.x = p.x0 + p.dir * 34 * q
            if (q === 1) {
              p.etat = 'assis'
              p.age = 0
              ctx.son('boum')
              ctx.secousse(6)
              ctx.particules.eclats(p.x, sol, 14)
            }
          } else if (p.etat === 'assis' && p.age > 1.1) {
            p.etat = 'marche'
          }
        }
        passants = passants.filter((p) => p.x > -70 && p.x < l + 70)
        ctx.setHud({ objectif: `Glissades : ${score}/${BUT}`, temps })
      },
      draw(g) {
        ciel(g, l, h)
        lune(g, l * 0.82, h * 0.09, 22)
        // Maisons et boutiques.
        const n = 3
        const lm = l / n
        const hm = Math.min(sol - 110, Math.max(190, h * 0.4))
        for (let i = 0; i < n; i++) {
          const b = BOUTIQUES[i]
          const x = i * lm
          const haut = sol - 16 - hm + (i === 1 ? -26 : 0)
          boite(g, x + 1, haut, lm - 2, sol - haut, 4, b.mur)
          boite(g, x - 3, haut - 10, lm + 6, 16, 8, C.blanc)
          for (let k = 0; k < 2; k++) {
            const fx = x + lm * (0.13 + k * 0.43)
            const fy = haut + 24
            const fh = Math.min(44, hm * 0.2)
            boite(g, fx, fy, lm * 0.31, fh, 5, Math.sin(t * 0.6 + i * 2 + k * 3) > -0.6 ? '#ffe39a' : '#54608c')
            ligne(g, [fx + lm * 0.155, fy, fx + lm * 0.155, fy + fh], C.trait, 2.5)
            boite(g, fx - 2, fy + fh - 2, lm * 0.31 + 4, 8, 4, C.blanc, 2)
          }
          const vy = sol - hm * 0.4
          boite(g, x + 10, vy, lm - 20, sol - 18 - vy, 6, '#ffe9b0')
          boite(g, x + lm * 0.62, vy + 12, lm * 0.24, sol - 18 - vy - 12, 4, C.brun)
          rond(g, x + lm * 0.66, vy + (sol - vy) * 0.5, 2.5, C.or, 0)
          sapin(g, x + lm * 0.3, sol - 20, Math.max(30, (sol - vy) * 0.6), { decore: true, t: t + i })
          for (let k = 0; k < 5; k++) {
            const sx = x + 6 + (k * (lm - 12)) / 5
            poly(g, [sx, vy - 20, sx + (lm - 12) / 5, vy - 20, sx + (lm - 12) / 5, vy + 2, sx + (lm - 12) / 10, vy + 10, sx, vy + 2], k % 2 ? C.blanc : b.store, 2.5)
          }
          boite(g, x + 8, vy - 48, lm - 16, 27, 7, C.blanc)
          g.fillStyle = C.trait
          g.font = `900 ${Math.min(16, lm * 0.15)}px ${POLICE}`
          g.textAlign = 'center'
          g.textBaseline = 'middle'
          g.fillText(b.nom, x + lm / 2, vy - 34)
        }
        // Trottoir et route.
        boite(g, -10, sol - 18, l + 20, 52, 0, C.neige)
        for (let x = 20; x < l; x += 62) ligne(g, [x, sol - 14, x - 12, sol + 30], '#c3d2ec', 2)
        boite(g, -10, sol + 34, l + 20, 12, 0, '#98a9cc')
        g.fillStyle = '#4b557a'
        g.fillRect(-10, sol + 46, l + 20, h - sol)
        for (let x = 16; x < l; x += 74) boite(g, x, sol + 46 + (h - sol - 46) * 0.5, 36, 7, 3, '#dfe4f0', 0)

        for (const c of pieges) {
          const q = Math.min(1, c.age / delaiNeige)
          const pose = Math.min(1, c.age / 0.25)
          ombre(g, c.x, sol + 4, 19)
          caca(g, c.x, sol + 4, 17, { t, squash: Math.sin(pose * Math.PI) * 0.35, expr: 'malicieux' })
          if (q < 1) {
            g.save()
            g.beginPath()
            g.rect(c.x - 30, sol + 6 - 46 * q, 60, 46 * q + 6)
            g.clip()
            ovale(g, c.x, sol + 3, 25, 34, C.blanc)
            g.restore()
            g.fillStyle = C.blanc
            for (let i = 0; i < 6; i++) g.fillRect(c.x - 20 + ((i * 17) % 40), sol - 50 + ((c.age * 90 + i * 13) % 40), 4, 4)
          } else {
            // Recouvert : un petit monticule, repérable par le joueur.
            g.beginPath()
            g.moveTo(c.x - 27, sol + 6)
            g.bezierCurveTo(c.x - 18, sol - 22, c.x + 18, sol - 22, c.x + 27, sol + 6)
            g.closePath()
            peindre(g, C.blanc, 2.5, '#7f93bd')
            ovale(g, c.x + 3, sol - 14, 4, 3, C.brun, 2)
            if ((t + c.x) % 1.6 < 0.8) fumet(g, c.x, sol - 14, 24, t, 0.8)
          }
        }

        for (const p of passants) {
          let y = sol + 2
          let rot = 0
          let pose = 'marche'
          let expr = p.victime ? 'fache' : 'normal'
          if (p.etat === 'saut') {
            y -= Math.sin((p.age / 0.65) * Math.PI) * taille * 0.55
            pose = 'saut'
          } else if (p.etat === 'chute') {
            const q = Math.min(1, p.age / 0.75)
            y -= Math.sin(q * Math.PI) * taille * 0.75
            // Un tour complet, les quatre fers en l'air.
            rot = -q * Math.PI * 2
            pose = 'chute'
            expr = 'choc'
          } else if (p.etat === 'assis') {
            pose = 'assis'
            expr = 'ko'
          }
          ombre(g, p.x, sol + 5, taille * 0.24)
          const ecrase = p.etat === 'assis' ? Math.cos(p.age * 18) * 0.2 * Math.exp(-p.age * 6) : 0
          g.save()
          g.translate(p.x, y)
          g.scale(1 + ecrase, 1 - ecrase)
          passant(g, 0, 0, taille, p.type, { dir: p.dir, phase: p.phase, pose, rot, expr })
          g.restore()
          if (p.etat === 'assis') {
            for (let i = 0; i < 3; i++) {
              const a = t * 5 + (i * Math.PI * 2) / 3
              etoile(g, p.x + Math.cos(a) * taille * 0.22, sol - taille * 0.82 + Math.sin(a) * 6, 6, C.or, 1.5, a)
            }
          }
        }
        dessinerNeige(g, neige, l, h, t)
        for (const p of passants) {
          if (p.dit) bulle(g, p.dit, p.x, sol - taille * (p.etat === 'saut' ? 1.45 : 1.08), l, { taille: 14, max: 170, echelle: Math.min(1, p.ditAge * 8) })
        }
        if (aide > 0) texteContour(g, 'Touche le trottoir !', l / 2, sol + 64, 21, C.or)
      },
      etat() {
        return {
          temps,
          score,
          total: BUT,
          sol,
          delaiNeige,
          pieges: pieges.map((c) => ({ x: c.x, couvert: c.age >= delaiNeige })),
          passants: passants.map((p) => ({ x: p.x, dir: p.dir, v: p.v, etat: p.etat, victime: p.victime, type: p.type })),
        }
      },
    }
  },
}
