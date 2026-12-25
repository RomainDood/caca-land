// Tous les dessins du jeu, en vectoriel sur canvas : même rendu sur tous les téléphones.
export const C = {
  nuit: '#1b2447',
  nuit2: '#2a3666',
  neige: '#dfeaf7',
  neigeOmbre: '#b7c9e6',
  blanc: '#fffaf0',
  brun: '#7a4a2b',
  brunClair: '#a66b40',
  brunOmbre: '#5f3720',
  trait: '#3d2314',
  rouge: '#d8343f',
  rougeOmbre: '#a9222d',
  sapin: '#1f7a55',
  sapinOmbre: '#155c3f',
  or: '#ffc94d',
  orOmbre: '#d99a1e',
  rose: '#ff8f9b',
  peau: '#f4c7a1',
  bleu: '#4f7fd6',
  violet: '#8a62b8',
}

export const POLICE = "ui-rounded, 'SF Pro Rounded', 'Nunito', 'Varela Round', system-ui, -apple-system, Roboto, sans-serif"

const TAU = Math.PI * 2

export function peindre(g, fond, epaisseur = 3, contour = C.trait) {
  if (fond) {
    g.fillStyle = fond
    g.fill()
  }
  if (epaisseur) {
    g.lineWidth = epaisseur
    g.lineJoin = 'round'
    g.lineCap = 'round'
    g.strokeStyle = contour
    g.stroke()
  }
}

export function rond(g, x, y, r, fond, ep = 3) {
  g.beginPath()
  g.arc(x, y, r, 0, TAU)
  peindre(g, fond, ep)
}

export function ovale(g, x, y, rx, ry, fond, ep = 3, angle = 0) {
  g.beginPath()
  g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), angle, 0, TAU)
  peindre(g, fond, ep)
}

export function boite(g, x, y, l, h, r, fond, ep = 3) {
  g.beginPath()
  g.roundRect(x, y, l, h, Math.min(r, l / 2, h / 2))
  peindre(g, fond, ep)
}

export function poly(g, points, fond, ep = 3, ferme = true) {
  g.beginPath()
  g.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1])
  if (ferme) g.closePath()
  peindre(g, fond, ep)
}

export function ligne(g, points, couleur = C.trait, ep = 3) {
  g.beginPath()
  g.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1])
  g.lineWidth = ep
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.strokeStyle = couleur
  g.stroke()
}

// Membre épais avec contour (bras, jambes, queues).
function membre(g, points, couleur, ep) {
  ligne(g, points, C.trait, ep + 5)
  ligne(g, points, couleur, ep)
}

export function ombre(g, x, y, rx, ry = rx * 0.25, alpha = 0.18) {
  g.beginPath()
  g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU)
  g.fillStyle = `rgba(27,36,71,${alpha})`
  g.fill()
}

/* ------------------------------------------------------------------ Caca */

/** Un étage de spirale, bien joufflu. (x, y) = centre du bas. */
export function etageCaca(g, x, y, l, h, ep, penche = 0) {
  g.save()
  g.translate(x, y)
  g.rotate(penche)
  const forme = () => {
    g.beginPath()
    g.moveTo(-l * 0.3, 0)
    g.bezierCurveTo(-l * 0.56, 0, -l * 0.56, -h * 0.94, -l * 0.27, -h)
    g.bezierCurveTo(-l * 0.1, -h * 1.1, l * 0.14, -h * 1.08, l * 0.29, -h * 0.98)
    g.bezierCurveTo(l * 0.57, -h * 0.9, l * 0.56, 0, l * 0.3, 0)
    g.bezierCurveTo(l * 0.1, h * 0.07, -l * 0.1, h * 0.07, -l * 0.3, 0)
    g.closePath()
  }
  forme()
  g.fillStyle = C.brun
  g.fill()
  g.save()
  g.clip()
  ovale(g, l * 0.12, h * 0.16, l * 0.56, h * 0.42, C.brunOmbre, 0)
  ovale(g, -l * 0.2, -h * 0.72, l * 0.17, h * 0.15, C.brunClair, 0, -0.22)
  ovale(g, l * 0.02, -h * 0.84, l * 0.04, h * 0.06, C.brunClair, 0)
  g.restore()
  forme()
  peindre(g, null, ep)
  g.restore()
}

function oeil(g, x, y, r, expr, regard, ferme) {
  if (expr === 'endormi' || ferme) {
    g.beginPath()
    g.arc(x, y - r * 0.2, r * 0.72, 0.15 * Math.PI, 0.85 * Math.PI)
    peindre(g, null, Math.max(1.5, r * 0.3))
    return
  }
  const gros = expr === 'choque' ? 1.14 : 1
  ovale(g, x, y, r * gros, r * 1.16 * gros, C.blanc, Math.max(1.3, r * 0.22))
  const p = expr === 'choque' ? r * 0.36 : r * 0.64
  const px = x + regard[0] * r * 0.28
  const py = y + regard[1] * r * 0.3 + r * 0.08
  rond(g, px, py, p, C.trait, 0)
  rond(g, px - p * 0.32, py - p * 0.38, p * 0.36, '#fff', 0)
  rond(g, px + p * 0.34, py + p * 0.34, p * 0.15, '#fff', 0)
}

/**
 * La mascotte. (x, y) = centre du bas, r = demi-largeur.
 * expr : content, malicieux, choque, endormi. squash > 0 écrase, < 0 étire.
 */
export function caca(g, x, y, r, { expr = 'content', bonnet = false, squash = 0, regard = [0, 0], cligne = false, t = 0, penche = 0 } = {}) {
  g.save()
  g.translate(x, y)
  g.rotate(penche)
  g.scale(1 + squash * 0.55, 1 - squash * 0.5)
  const ep = Math.max(1.6, r * 0.075)
  const balance = Math.sin(t * 2.2) * 0.025

  // Pointe en virgule, derrière le dernier étage.
  if (!bonnet) {
    g.save()
    g.translate(0, -r * 1.36)
    g.rotate(balance * 3)
    g.beginPath()
    g.moveTo(-r * 0.3, 0)
    g.bezierCurveTo(-r * 0.3, -r * 0.3, r * 0.02, -r * 0.34, r * 0.04, -r * 0.52)
    g.bezierCurveTo(r * 0.34, -r * 0.45, r * 0.42, -r * 0.14, r * 0.26, 0.02 * r)
    g.closePath()
    peindre(g, C.brun, ep)
    ovale(g, -r * 0.05, -r * 0.2, r * 0.05, r * 0.09, C.brunClair, 0, 0.6)
    g.restore()
  }

  etageCaca(g, 0, 0, r * 2, r * 0.72, ep)
  etageCaca(g, r * 0.02, -r * 0.6, r * 1.6, r * 0.6, ep, -0.035 + balance)
  etageCaca(g, -r * 0.01, -r * 1.1, r * 1.08, r * 0.48, ep, 0.06 + balance * 1.5)

  // Visage, à cheval sur les deux premiers étages.
  const yo = -r * 0.79
  const ro = r * 0.215
  oeil(g, -r * 0.29, yo, ro, expr, regard, cligne)
  oeil(g, r * 0.29, yo, ro, expr, regard, cligne || expr === 'malicieux-clin')

  if (expr === 'malicieux') {
    ligne(g, [-r * 0.54, yo - r * 0.36, -r * 0.13, yo - r * 0.25], C.trait, ep)
    ligne(g, [r * 0.54, yo - r * 0.36, r * 0.13, yo - r * 0.25], C.trait, ep)
  } else if (expr === 'choque') {
    ligne(g, [-r * 0.5, yo - r * 0.34, -r * 0.16, yo - r * 0.42], C.trait, ep)
    ligne(g, [r * 0.5, yo - r * 0.34, r * 0.16, yo - r * 0.42], C.trait, ep)
  }

  ovale(g, -r * 0.6, -r * 0.45, r * 0.15, r * 0.095, C.rose, 0)
  ovale(g, r * 0.6, -r * 0.45, r * 0.15, r * 0.095, C.rose, 0)

  const ym = -r * 0.42
  if (expr === 'choque') {
    ovale(g, 0, ym + r * 0.03, r * 0.13, r * 0.17, '#4a1620', ep)
  } else if (expr === 'endormi') {
    ovale(g, 0, ym + r * 0.02, r * 0.07, r * 0.07, '#4a1620', ep * 0.8)
  } else if (expr === 'malicieux') {
    g.beginPath()
    g.moveTo(-r * 0.22, ym - r * 0.03)
    g.quadraticCurveTo(r * 0.04, ym + r * 0.21, r * 0.27, ym - r * 0.11)
    peindre(g, null, ep)
  } else {
    g.beginPath()
    g.moveTo(-r * 0.24, ym - r * 0.07)
    g.quadraticCurveTo(0, ym - r * 0.02, r * 0.24, ym - r * 0.07)
    g.bezierCurveTo(r * 0.2, ym + r * 0.25, -r * 0.2, ym + r * 0.25, -r * 0.24, ym - r * 0.07)
    g.closePath()
    g.fillStyle = '#4a1620'
    g.fill()
    g.save()
    g.clip()
    ovale(g, 0, ym + r * 0.17, r * 0.14, r * 0.09, C.rose, 0)
    g.restore()
    peindre(g, null, ep * 0.85)
  }

  if (bonnet) bonnetNoel(g, -r * 0.02, -r * 1.43, r * 1.02, Math.sin(t * 3) * 0.12)
  g.restore()
}

/** (x, y) = milieu du revers, l = largeur. */
export function bonnetNoel(g, x, y, l, bal = 0) {
  g.save()
  g.translate(x, y)
  const ep = Math.max(1.4, l * 0.065)
  g.beginPath()
  g.moveTo(-l * 0.44, 0)
  g.bezierCurveTo(-l * 0.3, -l * 0.62, l * 0.2, -l * 0.86, l * 0.68, -l * 0.32 + bal * l)
  g.bezierCurveTo(l * 0.4, -l * 0.42, l * 0.36, -l * 0.22, l * 0.44, 0)
  g.closePath()
  peindre(g, C.rouge, ep)
  rond(g, l * 0.7, -l * 0.27 + bal * l, l * 0.15, C.blanc, ep)
  boite(g, -l * 0.53, -l * 0.1, l * 1.06, l * 0.24, l * 0.12, C.blanc, ep)
  g.restore()
}

/* -------------------------------------------------------------- Passants */

const TENUES = {
  mamie: { manteau: C.violet, jambes: '#6d5a7a', chaussures: '#4b3350', cheveux: '#e6e2ea', echarpe: '#f2a7c0' },
  affaires: { manteau: '#46526b', jambes: '#323b50', chaussures: '#222838', cheveux: '#3b2a1f', echarpe: C.rouge },
  livreur: { manteau: '#ef8a2d', jambes: '#3f5f9a', chaussures: '#5b3a24', cheveux: '#8a4b22', echarpe: '#3f5f9a' },
  enfant: { manteau: C.bleu, jambes: '#37517f', chaussures: C.rouge, cheveux: '#c67a2c', echarpe: C.or },
  touriste: { manteau: '#35b0a0', jambes: '#c9a46a', chaussures: '#7a5a3a', cheveux: '#e0a63c', echarpe: '#ef6b5a' },
  maitre: { manteau: C.sapin, jambes: '#4a4f66', chaussures: '#2e2a33', cheveux: '#5a3a26', echarpe: C.or },
}

function visage(g, x, y, r, expr) {
  if (expr === 'choc') {
    for (const dx of [-0.05, 0.55]) {
      rond(g, x + dx * r, y - r * 0.12, r * 0.24, '#fff', 2)
      rond(g, x + dx * r + r * 0.03, y - r * 0.12, r * 0.08, C.trait, 0)
    }
    ovale(g, x + r * 0.3, y + r * 0.48, r * 0.2, r * 0.27, '#4a1620', 2)
  } else if (expr === 'ko') {
    for (const dx of [-0.05, 0.55]) {
      const ex = x + dx * r
      const ey = y - r * 0.1
      ligne(g, [ex - r * 0.14, ey - r * 0.14, ex + r * 0.14, ey + r * 0.14], C.trait, 2.5)
      ligne(g, [ex + r * 0.14, ey - r * 0.14, ex - r * 0.14, ey + r * 0.14], C.trait, 2.5)
    }
    ligne(g, [x, y + r * 0.45, x + r * 0.15, y + r * 0.36, x + r * 0.3, y + r * 0.47, x + r * 0.45, y + r * 0.37], C.trait, 2.5)
  } else {
    rond(g, x, y - r * 0.08, r * 0.11, C.trait, 0)
    rond(g, x + r * 0.52, y - r * 0.08, r * 0.11, C.trait, 0)
    g.beginPath()
    if (expr === 'fache') {
      ligne(g, [x - r * 0.22, y - r * 0.46, x + r * 0.14, y - r * 0.28], C.trait, 2.5)
      ligne(g, [x + r * 0.74, y - r * 0.46, x + r * 0.4, y - r * 0.28], C.trait, 2.5)
      g.arc(x + r * 0.28, y + r * 0.62, r * 0.22, 1.2 * Math.PI, 1.8 * Math.PI)
    } else {
      g.arc(x + r * 0.28, y + r * 0.25, r * 0.24, 0.15 * Math.PI, 0.85 * Math.PI)
    }
    peindre(g, null, 2.5)
  }
  ovale(g, x - r * 0.3, y + r * 0.25, r * 0.16, r * 0.11, C.rose, 0)
}

function tete(g, type, x, y, r, expr) {
  const t = TENUES[type]
  if (type === 'mamie') rond(g, x - r * 0.75, y - r * 0.75, r * 0.45, t.cheveux, 2.5)
  rond(g, x, y, r, C.peau)
  // Cheveux ou couvre-chef.
  if (type === 'mamie') {
    g.beginPath()
    g.arc(x, y, r, 0.78 * Math.PI, 1.78 * Math.PI)
    g.quadraticCurveTo(x - r * 0.2, y - r * 0.45, x - r * 0.72, y + r * 0.6)
    peindre(g, t.cheveux, 2.5)
  } else if (type === 'affaires') {
    g.beginPath()
    g.arc(x, y, r, 0.85 * Math.PI, 1.82 * Math.PI)
    g.quadraticCurveTo(x, y - r * 0.6, x - r * 0.89, y + r * 0.45)
    peindre(g, t.cheveux, 2.5)
  } else if (type === 'livreur') {
    g.beginPath()
    g.arc(x, y - r * 0.28, r * 0.98, Math.PI, TAU)
    g.closePath()
    peindre(g, t.manteau)
    boite(g, x + r * 0.3, y - r * 0.45, r * 1.15, r * 0.27, r * 0.13, t.manteau, 2.5)
  } else if (type === 'enfant' || type === 'maitre') {
    const laine = type === 'enfant' ? C.rouge : '#3a4f8f'
    g.beginPath()
    g.arc(x, y - r * 0.25, r * 1.01, Math.PI, TAU)
    g.closePath()
    peindre(g, laine)
    boite(g, x - r * 1.05, y - r * 0.45, r * 2.1, r * 0.3, r * 0.15, C.blanc, 2.5)
    rond(g, x, y - r * 1.3, r * 0.3, C.blanc, 2.5)
  } else {
    ovale(g, x, y - r * 0.62, r * 1.55, r * 0.3, '#f0d27a')
    g.beginPath()
    g.arc(x, y - r * 0.65, r * 0.78, Math.PI, TAU)
    g.closePath()
    peindre(g, '#f0d27a')
    boite(g, x - r * 0.76, y - r * 0.86, r * 1.52, r * 0.22, 3, C.rouge, 0)
  }
  visage(g, x + r * 0.1, y + r * 0.08, r, expr)
  if (type === 'mamie') {
    rond(g, x + r * 0.1, y, r * 0.27, null, 2)
    rond(g, x + r * 0.64, y, r * 0.27, null, 2)
    ligne(g, [x + r * 0.37, y, x + r * 0.37, y], C.trait, 2)
  }
  if (type === 'affaires' || type === 'maitre') {
    boite(g, x - r * 0.62, y - r * 0.25, r * 0.36, r * 0.82, 4, '#1d2233', 2)
    rond(g, x - r * 0.4, y + r * 0.62, r * 0.24, C.peau, 2.5)
  }
}

/**
 * Un passant, pieds en (x, y). taille = hauteur totale approximative.
 * phase : cycle de marche. pose : marche, debout, saut, chute, assis.
 */
export function passant(g, x, y, taille, type, { dir = 1, phase = 0, expr = 'normal', pose = 'marche', rot = 0, dos = false } = {}) {
  const t = TENUES[type]
  const u = taille / 100
  g.save()
  g.translate(x, y)
  g.scale(dir * u, u)
  if (rot) {
    g.translate(0, -35)
    g.rotate(rot)
    g.translate(0, 35)
  }
  const marche = pose === 'marche' ? Math.sin(phase) : 0
  const rebond = pose === 'marche' ? -Math.abs(Math.cos(phase)) * 2.5 : 0

  if (type === 'enfant') {
    // La luge.
    ligne(g, [-30, -3, 24, -3], C.trait, 8)
    g.beginPath()
    g.moveTo(24, -3)
    g.quadraticCurveTo(40, -4, 36, -19)
    peindre(g, null, 6)
    ligne(g, [-20, -3, -20, -13], C.trait, 5)
    ligne(g, [14, -3, 14, -13], C.trait, 5)
    boite(g, -30, -20, 56, 9, 4, '#c98a4b')
    membre(g, [-6, -24, 14, -26, 24, -20], t.jambes, 9)
    ovale(g, 27, -20, 8, 6, t.chaussures, 2.5)
    g.translate(-4, 10 + rebond * 0.4)
  } else {
    let p1 = [8 * marche, -3]
    let p2 = [-8 * marche, -3]
    let g1 = [-5 + 5 * marche, -16]
    let g2 = [5 - 5 * marche, -16]
    if (pose === 'saut') {
      p1 = [-20, -16]
      p2 = [20, -18]
      g1 = [-16, -28]
      g2 = [16, -30]
    } else if (pose === 'chute' || pose === 'assis') {
      p1 = [30, pose === 'assis' ? -5 : -30]
      p2 = [24, pose === 'assis' ? -3 : -16]
      g1 = [12, pose === 'assis' ? -16 : -32]
      g2 = [8, pose === 'assis' ? -10 : -22]
    }
    const hanche = pose === 'assis' ? -12 : -30
    membre(g, [-4, hanche, g1[0], g1[1], p1[0], p1[1]], t.jambes, 9)
    ovale(g, p1[0] + 3, p1[1], 8, 5, t.chaussures, 2.5)
    membre(g, [4, hanche, g2[0], g2[1], p2[0], p2[1]], t.jambes, 9)
    ovale(g, p2[0] + 3, p2[1], 8, 5, t.chaussures, 2.5)
    g.translate(0, pose === 'assis' ? 18 : rebond)
  }

  const leve = pose === 'saut' || pose === 'chute'
  // Bras arrière.
  membre(g, leve ? [-10, -52, -25, -68] : [-10, -52, -17 - marche * 7, -38], t.manteau, 8)
  rond(g, leve ? -26 : -17 - marche * 7, leve ? -70 : -36, 4.5, C.peau, 2.5)

  // Buste.
  g.beginPath()
  g.moveTo(-13, -58)
  g.quadraticCurveTo(0, -64, 13, -58)
  g.lineTo(18, -30)
  g.quadraticCurveTo(0, -23, -18, -30)
  g.closePath()
  peindre(g, t.manteau)
  if (type === 'touriste') {
    for (const [fx, fy] of [[-7, -48], [7, -38], [-4, -32]]) rond(g, fx, fy, 3, C.blanc, 0)
    boite(g, -2, -46, 17, 12, 3, '#333a4d', 2.5)
    rond(g, 7, -40, 3.5, '#9fd0ff', 2)
  }
  if (type === 'affaires') poly(g, [-1, -57, 7, -57, 5, -40, 2, -36], C.rouge, 2)
  if (type === 'maitre' || type === 'mamie') for (const by of [-47, -37]) rond(g, 4, by, 2.3, C.or, 1.5)
  boite(g, -12, -63, 25, 8, 4, t.echarpe, 2.5)

  if (!dos) tete(g, type, 1, -79, 18, expr)
  else tete(g, type, -1, -79, 18, expr)

  // Bras avant et accessoire.
  if (type === 'affaires' || type === 'maitre') {
    if (type === 'affaires') {
      const bx = leve ? 26 : 16 + marche * 6
      const by = leve ? -70 : -34
      membre(g, [10, -52, bx, by], t.manteau, 8)
      boite(g, bx - 9, by + 2, 20, 15, 3, '#8a5a30', 2.5)
    } else {
      membre(g, [-9, -52, -22, -53, -12, -70], t.manteau, 8)
    }
  } else if (type === 'livreur') {
    const cy = leve ? -100 : -48
    boite(g, 8, cy, 26, 24, 3, '#d9a566')
    ligne(g, [21, cy, 21, cy + 24], C.rouge, 4)
    membre(g, [6, -52, 20, cy + 22], t.manteau, 8)
    rond(g, 21, cy + 23, 4.5, C.peau, 2.5)
  } else {
    const bx = leve ? 28 : 19 + marche * 6
    const by = leve ? -68 : -36
    membre(g, [10, -52, bx, by], t.manteau, 8)
    rond(g, bx, by, 4.5, C.peau, 2.5)
    if (type === 'mamie' && !leve) {
      ligne(g, [bx + 1, by, bx + 8, -2], C.trait, 6)
      ligne(g, [bx + 1, by, bx + 8, -2], '#b07a45', 2.5)
    }
  }
  g.restore()
}

/* ----------------------------------------------------------------- Chien */

/** Médor, pattes en (x, y), tourné vers la droite. pousse : 0..1. */
export function chien(g, x, y, s, { pousse = 0, t = 0, expr = 'normal' } = {}) {
  const u = s / 100
  g.save()
  g.translate(x + (pousse > 0.55 ? Math.sin(t * 55) * pousse * 1.6 : 0), y)
  g.scale(u, u)
  const creme = '#e8b36b'
  const ombreC = '#c98a45'
  const a = Math.min(1, pousse * 3)
  const croupe = -34 + a * 17
  // Queue.
  const bat = expr === 'content' ? Math.sin(t * 18) * 9 : Math.sin(t * 4) * 3
  membre(g, a > 0.1 ? [-34, croupe - 6, -46, croupe - 26, -40 + bat, croupe - 40] : [-34, croupe - 6, -52, croupe - 20 + bat, -54 + bat, croupe - 36], creme, 8)
  // Pattes du fond.
  membre(g, [20, -30, 26, -4], ombreC, 9)
  membre(g, [-24, croupe, -6 - a * 2, croupe + 4, -18, -4], ombreC, 9)
  // Corps : le dos s'arrondit quand il pousse.
  g.beginPath()
  g.moveTo(-36, croupe - 8)
  g.bezierCurveTo(-30, croupe - 30 - a * 14, 14, -64 - a * 4, 30, -48)
  g.bezierCurveTo(42, -30, 26, -20, 8, -21)
  g.bezierCurveTo(-10, -20, -20, croupe + 14, -30, croupe + 8)
  g.bezierCurveTo(-42, croupe + 6, -42, croupe - 2, -36, croupe - 8)
  g.closePath()
  peindre(g, creme)
  ovale(g, -6, (croupe - 40) / 1.6 - 6, 13, 8, ombreC, 0, -0.3)
  // Pattes de devant.
  membre(g, [28, -32, 36, -4], creme, 9)
  ovale(g, 39, -4, 8, 5, C.blanc, 2.5)
  membre(g, [-28, croupe, -4, croupe + 3, -26 + a * 6, -4], creme, 10)
  ovale(g, -22 + a * 6, -4, 8, 5, C.blanc, 2.5)
  // Collier et tête.
  g.translate(32, -60 + a * 6)
  boite(g, -15, 6, 28, 9, 4, C.rouge, 2.5)
  rond(g, 0, 17, 4.5, C.or, 2)
  ovale(g, 2, -10, 23, 21, creme)
  ovale(g, 18, -3, 16, 12, C.blanc)
  ovale(g, 31, -9, 6, 5, C.trait, 0)
  ovale(g, -16, -10, 9, 19, C.brun, 3, 0.35 + Math.sin(t * 3) * 0.05)
  if (pousse > 0.15) {
    ligne(g, [0, -20, 7, -16, 0, -12], C.trait, 3)
    ligne(g, [20, -20, 13, -16, 20, -12], C.trait, 3)
    ligne(g, [14, 3, 18, 1, 22, 4, 26, 2], C.trait, 2.5)
    ovale(g, 3, -5, 6, 4, C.rose, 0)
  } else if (expr === 'gene') {
    rond(g, 3, -16, 6, '#fff', 2)
    rond(g, 17, -16, 6, '#fff', 2)
    rond(g, 1, -15, 3, C.trait, 0)
    rond(g, 15, -15, 3, C.trait, 0)
    ligne(g, [15, 4, 24, 3], C.trait, 2.5)
  } else {
    rond(g, 3, -15, 4, C.trait, 0)
    rond(g, 17, -16, 4, C.trait, 0)
    rond(g, 2, -16.5, 1.4, '#fff', 0)
    rond(g, 16, -17.5, 1.4, '#fff', 0)
    ligne(g, [13, 3, 19, 6, 26, 2], C.trait, 2.5)
    if (expr === 'content') ovale(g, 20, 10, 5, 7, C.rose, 2)
  }
  g.restore()
}

/* ------------------------------------------------- Père Noël et traîneau */

/** Attelage complet ; (x, y) = milieu du traîneau, s = longueur du traîneau. */
export function attelage(g, x, y, s, { t = 0, lance = 0 } = {}) {
  const u = s / 100
  g.save()
  g.translate(x, y)
  g.scale(u, u)
  // Rênes et renne ballonné, devant.
  const flotte = Math.sin(t * 3.1) * 5
  g.beginPath()
  g.moveTo(30, -10)
  g.quadraticCurveTo(75, 16, 108, -10 + flotte)
  peindre(g, null, 3)
  renne(g, 122, -4 + flotte, t)

  // Père Noël.
  g.save()
  g.translate(-6, -16 - lance * 4)
  ovale(g, -26, -8, 17, 20, '#a9733f', 3, -0.3) // la hotte
  ligne(g, [-34, -24, -20, -28], C.trait, 4)
  ovale(g, 0, -4, 22, 22, C.rouge)
  boite(g, -20, 4, 40, 8, 3, C.trait, 0)
  boite(g, -5, 3, 11, 10, 2, C.or, 2)
  rond(g, 2, -34, 15, C.peau)
  g.beginPath()
  g.moveTo(-13, -34)
  g.bezierCurveTo(-18, -8, -2, -8, 3, -14)
  g.bezierCurveTo(14, -6, 24, -18, 17, -33)
  g.quadraticCurveTo(2, -24, -13, -34)
  peindre(g, C.blanc, 2.5)
  rond(g, 0, -37, 2.2, C.trait, 0)
  rond(g, 11, -37, 2.2, C.trait, 0)
  rond(g, 7, -30, 4, C.rose, 2)
  ovale(g, 2, -26, 8, 3.5, C.blanc, 2, 0.1)
  ovale(g, 13, -26, 7, 3.5, C.blanc, 2, -0.1)
  bonnetNoel(g, 1, -47, 32, Math.sin(t * 6) * 0.12)
  membre(g, [10, -10, 26 + lance * 4, -2 - lance * 14], C.rouge, 9)
  rond(g, 29 + lance * 4, -3 - lance * 15, 5.5, C.sapin, 2.5)
  g.restore()

  // Traîneau.
  g.beginPath()
  g.moveTo(-52, -24)
  g.bezierCurveTo(-46, -4, -32, -12, -8, -10)
  g.lineTo(30, -10)
  g.bezierCurveTo(42, -10, 44, -30, 56, -22)
  g.bezierCurveTo(52, 12, 34, 20, 0, 20)
  g.bezierCurveTo(-36, 20, -54, 6, -52, -24)
  g.closePath()
  peindre(g, C.rougeOmbre, 3.5)
  g.beginPath()
  g.moveTo(-44, -1)
  g.bezierCurveTo(-20, 8, 20, 8, 47, -2)
  peindre(g, null, 4, C.or)
  ligne(g, [-28, 18, -32, 30], C.trait, 4)
  ligne(g, [26, 18, 30, 30], C.trait, 4)
  g.beginPath()
  g.moveTo(-48, 30)
  g.lineTo(40, 31)
  g.bezierCurveTo(60, 32, 66, 14, 52, 12)
  peindre(g, null, 7)
  peindre(g, null, 3, C.or)
  g.restore()
}

function renne(g, x, y, t) {
  g.save()
  g.translate(x, y)
  const gaz = 1 + Math.sin(t * 6) * 0.035
  const pattes = Math.sin(t * 9) * 5
  membre(g, [-14, 8, -20 - pattes, 29], '#8a5a34', 5)
  membre(g, [10, 8, 18 + pattes, 29], '#8a5a34', 5)
  membre(g, [-6, 10, -6 + pattes, 30], '#a2703f', 5)
  membre(g, [16, 6, 22 - pattes, 28], '#a2703f', 5)
  ovale(g, -1, 0, 26 * gaz, 21 * gaz, '#a2703f')
  ovale(g, -2, 8, 17 * gaz, 11 * gaz, '#e9c99a', 0)
  ligne(g, [-28, -6, -34, -12], C.trait, 5)
  // Tête.
  ligne(g, [20, -34, 16, -48, 9, -52], C.trait, 6)
  ligne(g, [16, -46, 21, -54], C.trait, 6)
  ligne(g, [30, -34, 36, -47, 44, -49], C.trait, 6)
  ligne(g, [36, -46, 34, -55], C.trait, 6)
  ovale(g, 13, -28, 8, 4.5, '#a2703f', 2.5, 0.5)
  ovale(g, 26, -23, 15, 14, '#a2703f')
  ovale(g, 35, -18, 10, 8, '#e9c99a', 2.5)
  rond(g, 43, -21, 5.5, C.rouge, 2.5)
  rond(g, 26, -28, 4, '#fff', 2)
  rond(g, 34, -28, 4, '#fff', 2)
  rond(g, 27, -28, 2, C.trait, 0)
  rond(g, 35, -28, 2, C.trait, 0)
  ovale(g, 26, -14, 5, 3, C.rose, 0)
  g.restore()
}

/* ---------------------------------------------------------------- Décors */

export function sapin(g, x, y, h, { lumineux = false, decore = false, t = 0, neige = true } = {}) {
  g.save()
  g.translate(x, y)
  const l = h * 0.66
  const ep = Math.max(2, h * 0.02)
  boite(g, -h * 0.06, -h * 0.15, h * 0.12, h * 0.15, 3, C.brun, ep)
  for (let i = 0; i < 3; i++) {
    const bas = -h * (0.11 + i * 0.25)
    const haut = bas - h * (0.42 - i * 0.02)
    const demi = (l / 2) * (1 - i * 0.22)
    g.beginPath()
    g.moveTo(0, haut)
    g.quadraticCurveTo(demi * 0.45, bas - h * 0.14, demi, bas)
    g.quadraticCurveTo(demi * 0.5, bas + h * 0.05, 0, bas)
    g.quadraticCurveTo(-demi * 0.5, bas + h * 0.05, -demi, bas)
    g.quadraticCurveTo(-demi * 0.45, bas - h * 0.14, 0, haut)
    peindre(g, C.sapin, ep)
    if (neige) ligne(g, [-demi * 0.62, bas - h * 0.035, -demi * 0.3, bas - h * 0.01, -demi * 0.05, bas - h * 0.04], C.neige, ep * 1.3)
  }
  if (decore) {
    const boules = [[-0.16, -0.24], [0.13, -0.3], [-0.03, -0.45], [0.15, -0.53], [-0.1, -0.62], [0.04, -0.75]]
    boules.forEach(([bx, by], i) => {
      const allume = lumineux || Math.sin(t * 3 + i * 1.9) > -0.2
      rond(g, bx * h, by * h, h * 0.035, allume ? [C.or, C.rouge, '#7ac7ff'][i % 3] : '#6d6f86', ep * 0.6)
    })
    etoile(g, 0, -h * 1.02, h * 0.11, C.or, ep)
  }
  g.restore()
}

export function etoile(g, x, y, r, fond = C.or, ep = 2.5, angle = 0) {
  g.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = angle - Math.PI / 2 + (i * Math.PI) / 5
    const d = i % 2 ? r * 0.48 : r
    g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d)
  }
  g.closePath()
  peindre(g, fond, ep)
}

/** Paquet cadeau posé en (x, y) (milieu du bas). ouvert : 0..1 soulève le couvercle. */
export function paquet(g, x, y, l, h, couleur = C.rouge, ruban = C.or, { ouvert = 0, ep = 3 } = {}) {
  const couvercle = h * 0.26
  boite(g, x - l / 2, y - h + couvercle, l, h - couvercle, 6, couleur, ep)
  boite(g, x - l * 0.09, y - h + couvercle, l * 0.18, h - couvercle, 0, ruban, ep * 0.7)
  g.save()
  g.translate(x - ouvert * l * 0.3, y - h + couvercle - ouvert * h * 0.55)
  g.rotate(-ouvert * 0.5)
  boite(g, -l * 0.56, -couvercle, l * 1.12, couvercle + 2, 5, couleur, ep)
  boite(g, -l * 0.09, -couvercle, l * 0.18, couvercle + 2, 0, ruban, ep * 0.7)
  for (const sens of [-1, 1]) {
    g.beginPath()
    g.moveTo(0, -couvercle)
    g.bezierCurveTo(sens * l * 0.12, -couvercle - h * 0.34, sens * l * 0.4, -couvercle - h * 0.18, sens * l * 0.04, -couvercle)
    peindre(g, ruban, ep)
  }
  rond(g, 0, -couvercle, l * 0.07, ruban, ep)
  g.restore()
}

export function bonhomme(g, x, y, h, t = 0, leve = 0) {
  const r = h * 0.25
  ovale(g, x, y - r, r * 1.05, r, C.blanc)
  for (const by of [-1.25, -0.8]) rond(g, x, y + by * r, r * 0.09, C.trait, 0)
  g.save()
  g.translate(x, y - r * 2.45 - leve * r * 1.1)
  g.rotate(Math.sin(t * 2) * 0.04 - leve * 0.35)
  rond(g, 0, 0, r * 0.72, C.blanc)
  rond(g, -r * 0.25, -r * 0.12, r * 0.09, C.trait, 0)
  rond(g, r * 0.2, -r * 0.12, r * 0.09, C.trait, 0)
  poly(g, [0, r * 0.05, r * 0.66, r * 0.2, 0, r * 0.26], '#ef8a2d', 2)
  boite(g, -r * 0.62, -r * 0.74, r * 1.24, r * 0.2, 3, C.trait, 0)
  boite(g, -r * 0.42, -r * 1.35, r * 0.84, r * 0.68, 3, '#2f3552')
  g.restore()
  boite(g, x - r * 0.7, y - r * 1.95, r * 1.4, r * 0.3, r * 0.15, C.rouge, 2.5)
}

/** Fumet vert qui trahit un caca. */
export function fumet(g, x, y, h, t, alpha = 1) {
  g.save()
  for (let i = -1; i <= 1; i++) {
    const p = (t * 0.7 + i * 0.33 + 1) % 1
    g.globalAlpha = alpha * Math.sin(p * Math.PI)
    g.beginPath()
    const bx = x + i * h * 0.34
    const by = y - p * h * 0.55
    g.moveTo(bx, by)
    g.bezierCurveTo(bx - h * 0.22, by - h * 0.18, bx + h * 0.22, by - h * 0.34, bx, by - h * 0.55)
    peindre(g, null, 7, '#2c5c1f')
    peindre(g, null, 4, '#a4dc45')
  }
  g.restore()
}

/* -------------------------------------------------------- Neige et bulles */

export function creerNeige(n, graine = 1) {
  const flocons = []
  let g = graine
  const alea = () => ((g = (g * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < n; i++) flocons.push({ x: alea(), y: alea(), r: 1 + alea() * 2.6, v: 0.03 + alea() * 0.07, p: alea() * TAU })
  return flocons
}

export function dessinerNeige(ctx, flocons, l, h, t) {
  ctx.fillStyle = 'rgba(255,250,240,0.85)'
  for (const f of flocons) {
    const y = ((f.y + t * f.v) % 1) * (h + 10) - 5
    const x = f.x * l + Math.sin(t * 0.8 + f.p) * 10
    ctx.beginPath()
    ctx.arc(x, y, f.r, 0, TAU)
    ctx.fill()
  }
}

export function decouper(g, texte, largeur) {
  const lignes = []
  let courante = ''
  for (const mot of texte.split(' ')) {
    const essai = courante ? `${courante} ${mot}` : mot
    // « ! » et « ? » ne commencent jamais une ligne.
    if (g.measureText(essai).width > largeur && courante && !/^[!?;:»]+$/.test(mot)) {
      lignes.push(courante)
      courante = mot
    } else courante = essai
  }
  lignes.push(courante)
  return lignes
}

/** Bulle de BD dont la pointe vise (x, y), toujours gardée dans l'écran. */
export function bulle(g, texte, x, y, L, { taille = 14, echelle = 1, max = 190 } = {}) {
  g.save()
  g.font = `800 ${taille}px ${POLICE}`
  const lignes = decouper(g, texte, Math.min(max, L - 36))
  const l = Math.max(...lignes.map((s) => g.measureText(s).width)) + 20
  const h = lignes.length * taille * 1.2 + 12
  const bx = Math.max(6, Math.min(L - l - 6, x - l / 2))
  const by = Math.max(6, y - h - 12)
  const px = Math.max(bx + 14, Math.min(bx + l - 14, x))
  g.translate(px, by + h)
  g.scale(echelle, echelle)
  g.translate(-px, -by - h)
  poly(g, [px - 8, by + h - 4, px, by + h + 10, px + 8, by + h - 4], C.blanc)
  boite(g, bx, by, l, h, 12, C.blanc)
  g.fillStyle = C.blanc
  g.fillRect(px - 6, by + h - 4, 12, 3)
  g.fillStyle = C.trait
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  lignes.forEach((s, i) => g.fillText(s, bx + l / 2, by + 6 + taille * 1.2 * (i + 0.5) + 1))
  g.restore()
}

export function texteContour(g, texte, x, y, taille, couleur = C.blanc) {
  g.save()
  g.font = `900 ${taille}px ${POLICE}`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineJoin = 'round'
  g.lineWidth = taille * 0.24
  g.strokeStyle = C.trait
  g.strokeText(texte, x, y)
  g.fillStyle = couleur
  g.fillText(texte, x, y)
  g.restore()
}

export function ciel(g, l, h, haut = '#111936', bas = '#33457f') {
  const d = g.createLinearGradient(0, 0, 0, h)
  d.addColorStop(0, haut)
  d.addColorStop(1, bas)
  g.fillStyle = d
  g.fillRect(-20, -20, l + 40, h + 40)
}

export function lune(g, x, y, r) {
  g.save()
  g.globalAlpha = 0.14
  rond(g, x, y, r * 1.7, C.blanc, 0)
  g.restore()
  rond(g, x, y, r, '#fff3cf', 0)
  for (const [dx, dy, dr] of [[-0.3, -0.2, 0.22], [0.25, 0.3, 0.15], [0.35, -0.35, 0.1]]) rond(g, x + dx * r, y + dy * r, dr * r, '#f0dfaa', 0)
}

export function main(g, x, y, s, appuie = 0) {
  g.save()
  g.translate(x, y + appuie * s * 0.06)
  g.scale(s / 60, s / 60)
  g.rotate(-0.3)
  g.beginPath()
  g.moveTo(-6, 4)
  g.bezierCurveTo(-6, -4, 7, -4, 7, 4)
  g.lineTo(7, 22)
  g.bezierCurveTo(14, 18, 18, 22, 18, 24)
  g.bezierCurveTo(24, 22, 28, 26, 27, 34)
  g.bezierCurveTo(27, 54, 18, 58, 6, 58)
  g.bezierCurveTo(-6, 58, -12, 46, -18, 36)
  g.bezierCurveTo(-18, 28, -10, 30, -6, 36)
  g.closePath()
  peindre(g, C.peau, 3.5)
  boite(g, -6, 54, 27, 12, 4, C.rouge, 3)
  g.restore()
}

/** Deux yeux et un sourire, pour donner vie à un étage ou un paquet. */
export function frimousse(g, x, y, r, expr = 'content', regard = [0, 0]) {
  oeil(g, x - r * 0.75, y, r * 0.5, expr, regard, false)
  oeil(g, x + r * 0.75, y, r * 0.5, expr, regard, false)
  g.beginPath()
  if (expr === 'choque') g.ellipse(x, y + r * 0.85, r * 0.25, r * 0.3, 0, 0, TAU)
  else g.arc(x, y + r * 0.45, r * 0.45, 0.15 * Math.PI, 0.85 * Math.PI)
  peindre(g, expr === 'choque' ? '#4a1620' : null, Math.max(1.5, r * 0.18))
}

export const auHasard = (liste) => liste[Math.floor(Math.random() * liste.length)]
