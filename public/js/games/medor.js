// Médor a une envie : maintenir pour qu'il pousse, lâcher quand le maître se retourne.
import { C, auHasard, boite, bulle, caca, chien, ciel, creerNeige, dessinerNeige, fumet, ligne, lune, ombre, ovale, passant, peindre, rond, sapin, texteContour } from '../art.js'

const BUT = 3
const FACHE = ['MÉDOR ! Qu’est-ce que tu fais ?!', 'Pas sur la pelouse du maire !', 'Hé ! Tu as déjà fait ce matin !']
const DIT = ['Oui allô ? Non, le chien est très sage.', 'Attends, je t’entends mal…', 'Une dinde de 12 kilos ?!', 'Mais oui, il est propre.']
const PIEDS = ['Nooon ! Mes chaussures neuves !', 'Oh ! Ça porte bonheur, il paraît.', 'C’est… c’est chaud.', 'Je savais que j’aurais dû rester chez moi !']
const MAITRE_PIEDS = ['Médor… C’est toi qui as fait ça ?!', 'Allô ? Je te rappelle. J’ai un souci.']
const BLAGUES_GAGNE = [
  'Trois sur trois ! Médor est fier. Son maître, beaucoup moins.',
  'Médor se sent plus léger de deux kilos.',
  'Mission accomplie. Médor réclame une croquette.',
]
const BLAGUES_PERDU = [
  'Pris sur le fait ! Médor fait semblant de regarder les oiseaux.',
  'Le maître a tout vu. Médor est privé de sapin.',
  'Astuce de chien : quand le « ? » apparaît, lâche tout !',
]

const entre = (a, b) => a + Math.random() * (b - a)

export default {
  id: 'medor',
  titre: 'Médor a une envie',
  consigne: 'Aide Médor à se soulager dans le parc sans que son maître le voie.',
  objectif: '3 cacas, sans perdre tes 3 cœurs',
  geste: { type: 'maintenir', texte: 'Maintiens le doigt pour pousser. Lâche dès que tu vois le « ? » !' },

  icone(g, x, y, s, t = 0) {
    g.save()
    g.translate(x, y)
    g.scale(s / 100, s / 100)
    chien(g, 0, 36, 82, { t, pousse: t % 2.6 > 0.4 && t % 2.6 < 2 ? 0.8 : 0.45 })
    g.restore()
  },

  create(ctx) {
    const facile = ctx.facile
    const durees = facile ? [2.6, 2.3, 2] : [3.4, 2.9, 2.4]
    const neige = creerNeige(ctx.reduit ? 25 : 60, 13)
    let l = ctx.w
    let h = ctx.h
    let t = 0
    let vies = 3
    let reussis = 0
    let jauge = 0
    let appui = false
    let puni = false
    let phase = 'pousser'
    let age = 0
    let maitre = 'dos'
    let minuteur = entre(1.1, 1.8)
    let dit = { texte: DIT[0], age: 0 }
    let reaction = null
    let marcheur = null
    let scenario = null
    let tas = null
    let traces = []
    let finDans = null
    let effort = 0

    const geo = () => {
      const s = Math.max(82, Math.min(132, h * 0.19, l * 0.33))
      const sol = Math.round(h * 0.68)
      return { s, sol, xm: l * 0.19, xc: l * 0.64, xt: l * 0.64 - s * 0.34, taille: s * 1.35 }
    }

    function nouvelleManche() {
      phase = 'pousser'
      age = 0
      jauge = 0
      maitre = 'dos'
      minuteur = entre(1.1, 1.8)
      marcheur = null
      tas = null
      puni = appui // il faut relever le doigt avant de recommencer
      reaction = null
    }

    function marcher(qui) {
      const { xm } = geo()
      marcheur = qui === 'maitre' ? { qui, type: 'maitre', x: xm, dir: 1, etat: 'marche', age: 0, p: 0 } : { qui, type: auHasard(['mamie', 'affaires', 'touriste', 'livreur']), x: l + 40, dir: -1, etat: 'marche', age: 0, p: 0 }
    }

    function lacherCaca() {
      phase = 'chute'
      age = 0
      appui = false
      maitre = 'dos'
      reaction = null
      ctx.son('grosProut')
      ctx.vibrer([30, 30, 80])
    }

    return {
      resize(nl, nh) {
        if (marcheur) marcheur.x *= nl / l
        l = nl
        h = nh
      },
      destroy() {},
      pointer(type) {
        if (type === 'down') {
          if (phase !== 'pousser' || finDans !== null) return
          appui = true
          effort = 0
        } else if (type === 'up' || type === 'cancel') {
          appui = false
          puni = false
        }
      },
      update(dt) {
        t += dt
        age += dt
        const { xt, sol, s } = geo()
        if (dit && (dit.age += dt) > 2.4) dit = null
        if (reaction && (reaction.age += dt) > 1.8) reaction = null

        if (finDans !== null) {
          if ((finDans -= dt) <= 0) {
            if (reussis >= BUT) ctx.win(auHasard(BLAGUES_GAGNE))
            else ctx.lose(auHasard(BLAGUES_PERDU))
          }
        } else if (phase === 'pousser') {
          minuteur -= dt
          if (minuteur <= 0) {
            if (maitre === 'dos') {
              maitre = 'question'
              minuteur = facile ? 1.1 : 0.7
              dit = null
              ctx.son('alerte')
              ctx.vibrer(40)
            } else if (maitre === 'question') {
              maitre = 'regarde'
              minuteur = entre(0.9, facile ? 1.1 : 1.4)
            } else {
              maitre = 'dos'
              minuteur = facile ? entre(2, 3.2) : entre(1.1, 2.6)
              if (Math.random() < 0.6) dit = { texte: auHasard(DIT), age: 0 }
            }
          }
          const pousse = appui && !puni
          if (pousse && maitre === 'regarde') {
            vies--
            puni = true
            jauge = Math.max(0, jauge - 0.3)
            reaction = { texte: auHasard(FACHE), age: 0 }
            ctx.son('erreur')
            ctx.vibrer(150)
            ctx.secousse(10)
            if (vies <= 0) finDans = 1.6
          } else if (pousse) {
            jauge = Math.min(1, jauge + dt / durees[reussis])
            if ((effort -= dt) <= 0) {
              ctx.son('petitProut')
              effort = 0.75 - jauge * 0.45
            }
            if (jauge >= 1) lacherCaca()
          }
        } else if (phase === 'chute') {
          if (age >= 0.55 && !tas) {
            tas = { x: xt }
            ctx.son('splotch')
            ctx.particules.eclats(xt, sol, 14)
            ctx.particules.texte(xt, sol - s, 'PLOUF !', C.or, 28)
          }
          if (age >= 1.3) {
            phase = 'suspense'
            age = 0
            scenario = auHasard([['passant'], ['passant'], ['passant'], ['esquive', 'passant'], ['esquive', 'maitre']])
            scenario = [...scenario]
            marcher(scenario[0])
          }
        } else if (phase === 'suspense') {
          const m = marcheur
          m.age += dt
          if (m.etat === 'marche') {
            const reste = Math.abs(m.x - tas.x)
            // Il ralentit juste avant : suspense !
            const v = reste < 62 ? 34 : Math.max(120, l * 0.34)
            m.x += m.dir * v * dt
            m.p += dt * v * 0.13
            if (m.qui === 'esquive' && reste < 34) {
              m.etat = 'saut'
              m.age = 0
              ctx.son('saut')
              reaction = { texte: 'Oh ! Ouf, de justesse !', age: 0, sur: 'marcheur' }
            } else if (m.qui !== 'esquive' && (m.x - tas.x) * m.dir >= -2) {
              m.etat = 'splat'
              m.age = 0
              reussis++
              ctx.son('splotch')
              ctx.son('glisse')
              ctx.vibrer(80)
              ctx.secousse(9)
              ctx.particules.eclats(tas.x, sol + 6, 16, C.brun, 150)
              ctx.particules.texte(Math.max(80, Math.min(l - 80, tas.x)), sol - s * 1.6, 'SPLOTCH !', C.or, 32)
              reaction = { texte: auHasard(m.qui === 'maitre' ? MAITRE_PIEDS : PIEDS), age: 0, sur: 'marcheur' }
              traces = [...traces, tas.x]
              tas = null
              if (reussis === BUT) {
                ctx.son('clochettes')
                ctx.particules.confettis(l / 2, sol, 70)
              }
            }
          } else if (m.etat === 'saut') {
            m.x += m.dir * 170 * dt
            if (m.age > 0.6) m.etat = 'fuite'
          } else if (m.etat === 'fuite') {
            m.x += m.dir * 190 * dt
            m.p += dt * 24
            if (m.x < -50 || m.x > l + 50) {
              scenario.shift()
              marcher(scenario[0])
            }
          } else if (m.etat === 'splat' && m.age > 2) {
            if (reussis >= BUT) finDans = 0.2
            else nouvelleManche()
          }
        }
        ctx.setHud({ objectif: `Cacas : ${reussis}/${BUT}`, vies: { texte: '♥\uFE0E'.repeat(Math.max(0, vies)) + '♡\uFE0E'.repeat(3 - Math.max(0, vies)) } })
      },
      draw(g) {
        const { s, sol, xm, xc, xt, taille } = geo()
        ciel(g, l, h, '#141d40', '#465a9a')
        lune(g, l * 0.84, h * 0.3, 22)
        g.beginPath()
        g.moveTo(-10, sol - 60)
        g.quadraticCurveTo(l * 0.3, sol - 130, l * 0.65, sol - 62)
        g.quadraticCurveTo(l * 0.85, sol - 105, l + 10, sol - 80)
        g.lineTo(l + 10, h)
        g.lineTo(-10, h)
        peindre(g, C.neigeOmbre, 0)
        for (const [x, dh, k] of [[0.07, 0.19, 0], [0.4, 0.13, 1], [0.93, 0.22, 2]]) sapin(g, l * x, sol - 34, h * dh, { decore: k !== 1, t: t + k })
        boite(g, -10, sol - 34, l + 20, h, 0, C.neige, 0)
        // Banc et lampadaire.
        ligne(g, [l * 0.8, sol - 34, l * 0.8, sol - 34 - s * 1.5], C.trait, 8)
        rond(g, l * 0.8, sol - 34 - s * 1.55, s * 0.12, '#ffe39a')
        boite(g, l * 0.36, sol - 62, s * 0.75, 9, 4, '#a8693c')
        boite(g, l * 0.36, sol - 47, s * 0.75, 9, 4, '#a8693c')
        ligne(g, [l * 0.36 + 9, sol - 38, l * 0.36 + 9, sol - 24], C.trait, 6)
        ligne(g, [l * 0.36 + s * 0.75 - 9, sol - 38, l * 0.36 + s * 0.75 - 9, sol - 24], C.trait, 6)

        for (const x of traces) {
          ovale(g, x, sol + 8, 24, 7, C.brunOmbre, 0)
          ovale(g, x - 30, sol + 14, 7, 3, C.brunOmbre, 0)
          ovale(g, x - 52, sol + 8, 5, 2.5, C.brunOmbre, 0)
        }

        const maitreMarche = marcheur?.qui === 'maitre'
        const regarde = maitre === 'regarde' || (reaction && !reaction.sur)
        const xDog = phase !== 'suspense' ? xc : xc + Math.min(1, age * 2) * l * 0.16
        // Laisse.
        if (!maitreMarche) {
          g.beginPath()
          const mx = xm + (regarde ? taille * 0.2 : -taille * 0.18)
          g.moveTo(mx, sol - taille * 0.36)
          g.quadraticCurveTo((mx + xDog) / 2, sol + 4, xDog + s * 0.26, sol - s * 0.5)
          peindre(g, null, 6)
          peindre(g, null, 3, C.rouge)
          ombre(g, xm, sol + 2, s * 0.3)
          const sursaut = reaction && !reaction.sur ? -Math.abs(Math.sin(reaction.age * 12)) * 12 * Math.exp(-reaction.age * 3) : 0
          passant(g, xm, sol + sursaut, taille, 'maitre', { dir: regarde ? 1 : -1, pose: 'debout', expr: reaction && !reaction.sur ? 'fache' : regarde ? 'choc' : 'normal' })
        }

        // Médor.
        const pousse = phase === 'pousser' && appui && !puni ? 0.3 + jauge * 0.7 : phase === 'chute' && age < 0.6 ? 1 : 0
        ombre(g, xDog, sol + 2, s * 0.45)
        const bond = phase === 'suspense' && age < 0.5 ? -Math.sin((age / 0.5) * Math.PI) * 28 : 0
        chien(g, xDog, sol + bond, s, { pousse, t, expr: puni || regarde ? 'gene' : phase === 'suspense' ? 'content' : 'normal' })
        if (pousse > 0.4) {
          for (let i = 0; i < 3; i++) {
            const p = (t * 2 + i / 3) % 1
            ovale(g, xDog - s * 0.1 + i * s * 0.2, sol - s * 0.85 - p * 20, 3, 6, '#7ac7ff', 2)
          }
        }
        // Le caca qui tombe, puis son atterrissage.
        if (phase === 'chute' && !tas) {
          const p = age / 0.55
          caca(g, xt, sol - s * 0.3 * (1 - p * p) + 4, s * 0.17, { squash: -0.3 * p, expr: 'choque', t })
        }
        if (tas) {
          const a = phase === 'chute' ? age - 0.55 : 1
          ombre(g, tas.x, sol + 8, s * 0.22)
          caca(g, tas.x, sol + 8, s * 0.19, { squash: Math.cos(a * 18) * 0.4 * Math.exp(-a * 5), expr: phase === 'suspense' ? 'malicieux' : 'content', t, bonnet: true })
          fumet(g, tas.x, sol - s * 0.24, s * 0.4, t)
        }

        if (marcheur) {
          const m = marcheur
          let y = sol + 10
          let rot = 0
          let pose = 'marche'
          let expr = 'normal'
          let dx = 0
          if (m.etat === 'saut') {
            y -= Math.sin(Math.min(1, m.age / 0.6) * Math.PI) * taille * 0.55
            pose = 'saut'
            expr = 'choc'
          } else if (m.etat === 'splat') {
            const q = Math.min(1, m.age / 0.7)
            y -= Math.sin(q * Math.PI) * taille * 0.6
            dx = m.dir * q * 34
            pose = q < 1 ? 'chute' : 'assis'
            rot = q < 1 ? -q * Math.PI * 2 : 0
            expr = q < 1 ? 'choc' : 'ko'
          }
          ombre(g, m.x + dx, sol + 12, taille * 0.24)
          passant(g, m.x + dx, y, m.type === 'maitre' ? taille : taille * 0.96, m.type, { dir: m.dir, phase: m.p, pose, rot, expr })
        }
        dessinerNeige(g, neige, l, h, t)

        // Jauge d'envie.
        const jl = Math.min(280, l - 40)
        const jx = (l - jl) / 2
        const jy = 34
        texteContour(g, 'Envie pressante', l / 2, 17, 16)
        boite(g, jx, jy, jl, 26, 13, C.blanc, 4)
        if (jauge > 0.02) boite(g, jx + 4, jy + 4, Math.max(18, (jl - 8) * jauge), 18, 9, jauge > 0.75 ? C.rouge : '#b87a42', 0)
        ligne(g, [jx + 14, jy + 8, jx + Math.max(14, (jl - 8) * jauge - 8), jy + 8], 'rgba(255,255,255,0.45)', 3)
        caca(g, jx + jl, jy + 30, 17, { t, expr: jauge > 0.75 ? 'choque' : 'content' })

        if (maitre === 'question') {
          const pulse = 1 + Math.sin(t * 22) * 0.1
          const y = sol - taille - 34
          rond(g, xm + 6, y, 27 * pulse, C.or, 4)
          texteContour(g, '?', xm + 6, y + 2, 40 * pulse)
        }
        if (dit && maitre === 'dos' && phase === 'pousser') bulle(g, dit.texte, xm, sol - taille * 1.06, l, { taille: 14, max: 150 })
        if (reaction) bulle(g, reaction.texte, reaction.sur === 'marcheur' && marcheur ? marcheur.x : xm, sol - taille * 1.1, l, { taille: 15, max: 190, echelle: Math.min(1, reaction.age * 8) })

        const bas = Math.min(h - 40, sol + (h - sol) * 0.6)
        if (phase === 'pousser') {
          if (maitre === 'regarde') texteContour(g, puni ? 'Vu ! Relève le doigt.' : 'Il regarde ! Chut…', l / 2, bas, 22, C.rose)
          else if (maitre === 'question') texteContour(g, 'LÂCHE !', l / 2, bas, 34, C.or)
          else if (puni && appui) texteContour(g, 'Relève le doigt, puis recommence', l / 2, bas, 17, C.or)
          else texteContour(g, appui ? 'Pousse, Médor !' : 'Maintiens pour pousser', l / 2, bas, 23)
        } else if (phase === 'suspense' && marcheur.etat === 'marche') texteContour(g, 'Suspense…', l / 2, bas, 23)
      },
      etat() {
        return { vies, score: reussis, total: BUT, jauge, maitre, phase, appui, puni }
      },
    }
  },
}
