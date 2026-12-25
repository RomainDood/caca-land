// Confettis, éclats de neige, mini-cacas, étoiles et petits textes qui montent.
import { C, caca, etoile, rond, texteContour } from './art.js'

const entre = (a, b) => a + Math.random() * (b - a)

export function creerParticules(reduit) {
  const liste = []
  const combien = (n) => (reduit ? Math.ceil(n / 3) : n)

  function ajouter(p) {
    if (liste.length < 400) liste.push({ age: 0, rot: 0, vr: 0, g: 600, vx: 0, vy: 0, ...p })
  }

  return {
    liste,
    eclats(x, y, n = 14, couleur = C.neige, force = 190) {
      for (let i = 0; i < combien(n); i++) {
        ajouter({ type: 'rond', x, y, vx: entre(-force, force), vy: entre(-force * 1.6, 0), r: entre(2, 5.5), couleur, vie: entre(0.4, 0.9) })
      }
    },
    confettis(x, y, n = 60, force = 380) {
      const couleurs = [C.rouge, C.or, C.sapin, '#7ac7ff', C.rose, C.blanc]
      for (let i = 0; i < combien(n); i++) {
        ajouter({ type: 'confetti', x, y, vx: entre(-force, force) * 0.7, vy: entre(-force * 1.7, -60), g: 520, vr: entre(-9, 9), r: entre(4, 8), couleur: couleurs[i % couleurs.length], vie: entre(1.4, 2.8), frein: 1.4 })
      }
    },
    cacas(x, y, n = 8, force = 320) {
      for (let i = 0; i < combien(n); i++) {
        ajouter({ type: 'caca', x, y, vx: entre(-force, force) * 0.7, vy: entre(-force * 1.8, -force * 0.6), vr: entre(-4, 4), r: entre(10, 18), vie: entre(1.6, 2.6) })
      }
    },
    etoiles(x, y, n = 8) {
      for (let i = 0; i < combien(n); i++) {
        const a = (i / combien(n)) * Math.PI * 2
        ajouter({ type: 'etoile', x, y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, g: 80, vr: 4, r: entre(6, 10), vie: 0.8 })
      }
    },
    texte(x, y, texte, couleur = C.blanc, taille = 20) {
      ajouter({ type: 'texte', x, y, vy: -46, g: 0, texte, couleur, taille, vie: 1.1 })
    },
    maj(dt) {
      for (let i = liste.length - 1; i >= 0; i--) {
        const p = liste[i]
        p.age += dt
        if (p.age >= p.vie) {
          liste.splice(i, 1)
          continue
        }
        if (p.frein) {
          p.vx *= Math.exp(-p.frein * dt)
          if (p.vy > 90) p.vy = 90
        }
        p.vy += p.g * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.rot += p.vr * dt
      }
    },
    dessiner(g) {
      for (const p of liste) {
        g.save()
        g.globalAlpha = Math.min(1, (p.vie - p.age) / 0.3)
        if (p.type === 'rond') rond(g, p.x, p.y, p.r, p.couleur, 0)
        else if (p.type === 'confetti') {
          g.translate(p.x, p.y)
          g.rotate(p.rot)
          g.fillStyle = p.couleur
          g.fillRect(-p.r / 2, -p.r / 4, p.r, (p.r / 2) * Math.abs(Math.cos(p.age * 9)) + 1)
        } else if (p.type === 'caca') {
          g.translate(p.x, p.y)
          g.rotate(p.rot)
          caca(g, 0, p.r * 0.8, p.r)
        } else if (p.type === 'etoile') etoile(g, p.x, p.y, p.r, C.or, 2, p.rot)
        else texteContour(g, p.texte, p.x, p.y, p.taille, p.couleur)
        g.restore()
      }
    },
  }
}
