// Parcours : accueil, carte, consigne, jeu, fin, cadeau.
import { C, boite, caca, ciel, creerNeige, dessinerNeige, lune, main as dessinerMain, ombre, ovale, paquet, rond, sapin } from './art.js'
import { basculerMuet, debloquer, estMuet, gonfle, jouer, vibrer } from './audio.js'
import { boucle } from './boucle.js'
import { afficherCadeau, chargerCadeau } from './cadeau.js'
import { exposer } from './debug.js'
import { creerParticules } from './particules.js'
import { ecrire, lire } from './store.js'
import cache from './games/cache.js'
import trottoir from './games/trottoir.js'
import medor from './games/medor.js'
import livraison from './games/livraison.js'
import sapinJeu from './games/sapin.js'

const JEUX = [cache, trottoir, medor, livraison, sapinJeu]
const test = new URLSearchParams(location.search).get('test') === '1'
const reduit = matchMedia('(prefers-reduced-motion: reduce)')
const app = document.getElementById('app')

const { cadeau, cle } = await chargerCadeau()
const cleProgres = `caca:${cle}`

function lireProgres() {
  const brut = lire(cleProgres)
  return {
    faites: { ...brut?.faites },
    echecs: { ...brut?.echecs },
    ouvert: brut?.ouvert === true,
  }
}
const progres = lireProgres()
// En mode test, rien n'est écrit : la vraie progression reste intacte.
const sauver = () => ecrire(cleProgres, progres, !test)

const reussie = (i) => progres.faites[JEUX[i].id] === true
const ouverte = (i) => test || i === 0 || reussie(i) || reussie(i - 1)
const toutFait = () => JEUX.every((_, i) => reussie(i))
const prochaine = () => JEUX.findIndex((_, i) => !reussie(i))

let quitter = () => {}
let ecranActuel = ''
let jeuActuel = null

/** Typographie française : « ! », « ? », « : » et les guillemets ne passent jamais seuls à la ligne. */
const typo = (texte) => texte.replace(/ ([!?:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')

function h(balise, attributs = {}, ...enfants) {
  const el = document.createElement(balise)
  for (const [nom, valeur] of Object.entries(attributs)) {
    if (nom === 'onclick') el.addEventListener('click', valeur)
    else if (valeur !== false && valeur !== null) el.setAttribute(nom, valeur === true ? '' : valeur)
  }
  el.append(...enfants.filter((e) => e !== null && e !== false).map((e) => (typeof e === 'string' ? typo(e) : e)))
  return el
}

const bouton = (texte, action, classe = '') =>
  h('button', { type: 'button', class: `bouton ${classe}`, onclick: () => (jouer('clic'), action()) }, texte)

const boutonRetour = (action, nom) =>
  h('button', { type: 'button', class: 'rond retour', 'aria-label': nom, onclick: () => (jouer('clic'), action()) }, '‹')

function montrer(nom, classe, ...enfants) {
  quitter()
  quitter = () => {}
  ecranActuel = nom
  const section = h('section', { class: `ecran ${classe}`, 'data-ecran': nom }, ...enfants)
  app.replaceChildren(section)
  return section
}

/** Canvas décoratif animé ; s'arrête avec l'écran. */
function animer(canvas, image) {
  return boucle(canvas, {
    image(g, dt, t, l, haut) {
      g.clearRect(0, 0, l, haut)
      image(g, dt, t, l, haut)
    },
  })
}

function paysage(g, l, haut, t, neige, sol) {
  ciel(g, l, haut)
  lune(g, l * 0.86, haut * 0.37, Math.min(26, l * 0.07))
  g.fillStyle = 'rgba(255,250,240,0.7)'
  for (let i = 0; i < 26; i++) {
    const a = 0.6 + Math.sin(t * 1.5 + i * 2.1) * 0.4
    g.fillRect((i * 97.3) % l, (i * 53.7) % (haut * 0.45), 2 * a, 2 * a)
  }
  g.beginPath()
  g.moveTo(-10, sol)
  g.quadraticCurveTo(l * 0.25, sol - 40, l * 0.55, sol - 8)
  g.quadraticCurveTo(l * 0.8, sol - 34, l + 10, sol - 16)
  g.lineTo(l + 10, haut + 10)
  g.lineTo(-10, haut + 10)
  g.fillStyle = C.neigeOmbre
  g.fill()
  sapin(g, l * 0.1, sol + 4, Math.min(110, haut * 0.16), { decore: true, t })
  sapin(g, l * 0.92, sol - 6, Math.min(140, haut * 0.2), { decore: true, t: t + 2 })
  g.beginPath()
  g.moveTo(-10, sol + 12)
  g.quadraticCurveTo(l * 0.5, sol - 6, l + 10, sol + 18)
  g.lineTo(l + 10, haut + 10)
  g.lineTo(-10, haut + 10)
  g.fillStyle = C.neige
  g.fill()
  dessinerNeige(g, neige, l, haut, t)
}

/* --------------------------------------------------------------- Accueil */

function accueil() {
  const canvas = h('canvas', { class: 'fond', 'aria-hidden': 'true' })
  const commence = JEUX.some((_, i) => reussie(i))
  const centre = h('div', { class: 'mascotte', 'aria-hidden': 'true' })
  montrer(
    'accueil',
    'accueil',
    canvas,
    h('header', {}, h('h1', {}, h('span', {}, 'Caca'), ' ', h('span', {}, 'Land')), h('p', { class: 'sous-titre' }, 'Le Noël le plus odorant de l’année')),
    centre,
    h(
      'footer',
      {},
      cadeau?.pour ? h('p', { class: 'attend' }, `Un cadeau t'attend, ${cadeau.pour} !`) : h('p', { class: 'attend' }, '5 épreuves, 1 cadeau au bout !'),
      bouton(commence ? 'Continuer' : 'Jouer', carte, 'bouton-or bouton-gros'),
    ),
  )
  const neige = creerNeige(reduit.matches ? 30 : 90)
  let ecrase = 0
  let toucheA = -10
  let temps = 0
  centre.addEventListener('pointerdown', () => {
    toucheA = temps
    jouer('prout')
    vibrer(30)
  })
  const b = animer(canvas, (g, dt, t, l, haut) => {
    temps = t
    const zone = centre.getBoundingClientRect()
    const base = canvas.getBoundingClientRect()
    const bas = zone.bottom - base.top - 8
    paysage(g, l, haut, t, neige, bas - 6)
    const r = Math.min(zone.width * 0.27, (zone.height - 40) / 2.4, 105)
    // Saut : élan écrasé, bond étiré, réception écrasée.
    const c = (t % 2.6) / 2.6
    let saut = 0
    if (!reduit.matches) {
      if (c < 0.12) ecrase = Math.sin((c / 0.12) * Math.PI * 0.5) * 0.22
      else if (c < 0.4) {
        const p = (c - 0.12) / 0.28
        saut = Math.sin(p * Math.PI) * r * 0.55
        ecrase = -(Math.cos(p * Math.PI) ** 2) * 0.14
      } else if (c < 0.56) ecrase = Math.sin(((c - 0.4) / 0.16) * Math.PI) * 0.26
      else ecrase = Math.sin(t * 3) * 0.02
    }
    const choc = t - toucheA
    ombre(g, l / 2, bas, r * (1.15 - saut / (r * 3)))
    caca(g, l / 2, bas - saut, r, {
      t,
      bonnet: true,
      expr: choc < 0.8 ? 'choque' : c > 0.56 && c < 0.8 ? 'malicieux' : 'content',
      squash: choc < 0.6 ? Math.sin(choc * 22) * 0.3 * (1 - choc / 0.6) : ecrase,
      cligne: t % 3.7 < 0.13,
    })
  })
  quitter = () => b.arreter()
}

/* ----------------------------------------------------------------- Carte */

const PLACES = [
  [25, 89],
  [73, 76],
  [27, 63],
  [73, 50],
  [27, 37],
  [62, 14],
]

function carte() {
  const canvas = h('canvas', { class: 'fond', 'aria-hidden': 'true' })
  const chemin = h('div', { class: 'chemin' })
  const message = h('p', { class: 'annonce', role: 'status', 'aria-live': 'polite' })
  montrer('carte', 'carte', canvas, h('header', { class: 'bandeau' }, boutonRetour(accueil, "Retour à l'accueil"), h('h2', {}, 'La carte')), chemin, message)

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 100 100')
  svg.setAttribute('preserveAspectRatio', 'none')
  svg.setAttribute('aria-hidden', 'true')
  const trace = PLACES.map(([x, y], i) => {
    if (!i) return `M ${x} ${y}`
    const [px, py] = PLACES[i - 1]
    return `C ${px} ${(py + y) / 2} ${x} ${(py + y) / 2} ${x} ${y}`
  }).join(' ')
  for (const classe of ['route', 'pas']) {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    p.setAttribute('d', trace)
    p.setAttribute('class', classe)
    svg.append(p)
  }
  chemin.append(svg)

  let annonceA = 0
  const annoncer = (texte) => {
    message.textContent = typo(texte)
    message.classList.add('visible')
    annonceA = performance.now()
  }
  const trembler = (el) => {
    el.classList.remove('tremble')
    void el.offsetWidth
    el.classList.add('tremble')
    jouer('erreur')
    vibrer([30, 40, 30])
  }

  const icones = []
  const aJouer = prochaine()
  JEUX.forEach((jeu, i) => {
    const etat = reussie(i) ? 'reussie' : ouverte(i) ? (i === aJouer ? 'courante' : 'libre') : 'verrouillee'
    const dessin = h('canvas', { class: 'icone', 'aria-hidden': 'true' })
    const [x, y] = PLACES[i]
    const el = h(
      'button',
      {
        type: 'button',
        class: `etape ${etat} ${x > 50 ? 'a-droite' : ''}`,
        style: `left:${x}%;top:${y}%`,
        'data-jeu': jeu.id,
        'data-etat': etat,
        'aria-label': `Étape ${i + 1} : ${jeu.titre}${etat === 'reussie' ? ', réussie' : etat === 'verrouillee' ? ', verrouillée' : ''}`,
        onclick: () => {
          if (!ouverte(i)) {
            trembler(el)
            return annoncer(`Pas si vite ! Finis d'abord « ${JEUX[i - 1].titre} ».`)
          }
          jouer('pop')
          consigne(i)
        },
      },
      h('span', { class: 'pastille' }, dessin),
      h('span', { class: 'nom' }, jeu.titre),
    )
    chemin.append(el)
    icones.push({ dessin, jeu, etat })
  })

  const deverrouille = test || toutFait()
  const dessinCadeau = h('canvas', { class: 'icone', 'aria-hidden': 'true' })
  const boiteCadeau = h(
    'button',
    {
      type: 'button',
      class: `etape paquet ${deverrouille ? 'courante' : 'verrouillee'}`,
      style: `left:${PLACES[5][0]}%;top:${PLACES[5][1]}%`,
      'data-jeu': 'cadeau',
      'data-etat': deverrouille ? 'libre' : 'verrouillee',
      'aria-label': deverrouille ? 'Ouvrir le cadeau' : 'Cadeau verrouillé',
      onclick: () => {
        if (!(test || toutFait())) {
          trembler(boiteCadeau)
          const reste = JEUX.filter((_, i) => !reussie(i)).length
          return annoncer(reste > 1 ? `Encore ${reste} épreuves avant le cadeau !` : 'Plus qu’une épreuve avant le cadeau !')
        }
        jouer('clochettes')
        ouvrirCadeau()
      },
    },
    h('span', { class: 'pastille' }, dessinCadeau),
  )
  chemin.append(boiteCadeau)

  const neige = creerNeige(reduit.matches ? 20 : 50, 7)
  const peindreIcone = (canvasIcone, dessiner) => {
    const taille = canvasIcone.clientWidth
    if (!taille) return
    const dpr = Math.min(2.5, devicePixelRatio || 1)
    const px = Math.round(taille * dpr)
    if (canvasIcone.width !== px) canvasIcone.width = canvasIcone.height = px
    const g = canvasIcone.getContext('2d')
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, taille, taille)
    dessiner(g, taille)
  }
  const b = animer(canvas, (g, dt, t, l, haut) => {
    ciel(g, l, haut, '#141d40', '#3a4c88')
    g.fillStyle = 'rgba(223,234,247,0.16)'
    for (const [x, y, rx] of [[0.1, 0.3, 0.5], [0.95, 0.58, 0.55], [0.15, 0.82, 0.6], [0.8, 1, 0.8]]) {
      g.beginPath()
      g.ellipse(x * l, y * haut, rx * l, haut * 0.09, 0, 0, Math.PI * 2)
      g.fill()
    }
    dessinerNeige(g, neige, l, haut, t)
    for (const { dessin, jeu, etat } of icones) {
      peindreIcone(dessin, (gi, s) => {
        jeu.icone(gi, s / 2, s / 2, s * 0.8, etat === 'courante' ? t : 0)
        if (etat === 'verrouillee') cadenas(gi, s / 2, s / 2, s * 0.5)
      })
    }
    peindreIcone(dessinCadeau, (gi, s) => {
      const bond = deverrouille && !reduit.matches ? Math.abs(Math.sin(t * 4)) * s * 0.06 : 0
      paquet(gi, s / 2, s * 0.92 - bond, s * 0.68, s * 0.62, C.rouge, C.or)
      if (!deverrouille) cadenas(gi, s / 2, s * 0.66, s * 0.36)
    })
    if (message.classList.contains('visible') && performance.now() - annonceA > 2600) message.classList.remove('visible')
  })
  quitter = () => b.arreter()
}

function cadenas(g, x, y, s) {
  g.beginPath()
  g.arc(x, y - s * 0.12, s * 0.24, Math.PI, 0)
  g.lineWidth = s * 0.16
  g.strokeStyle = C.trait
  g.stroke()
  g.lineWidth = s * 0.07
  g.strokeStyle = '#c9d3e8'
  g.stroke()
  boite(g, x - s * 0.38, y - s * 0.12, s * 0.76, s * 0.58, s * 0.14, C.or, 2.5)
  rond(g, x, y + s * 0.13, s * 0.09, C.trait, 0)
}

/* -------------------------------------------------------------- Consigne */

function consigne(i) {
  const jeu = JEUX[i]
  const canvas = h('canvas', { class: 'demo', 'aria-hidden': 'true' })
  const facile = (progres.echecs[jeu.id] ?? 0) >= 2
  montrer(
    'consigne',
    'consigne',
    h('header', { class: 'bandeau' }, boutonRetour(carte, 'Retour à la carte'), h('h2', {}, `Épreuve ${i + 1}/5`)),
    h(
      'div',
      { class: 'panneau' },
      h('h1', {}, jeu.titre),
      h('p', { class: 'phrase' }, jeu.consigne),
      canvas,
      h('p', { class: 'geste' }, jeu.geste.texte),
      h('p', { class: 'objectif' }, jeu.objectif),
      facile ? h('p', { class: 'coup-de-pouce' }, 'Les lutins te donnent un petit coup de pouce !') : null,
    ),
    h('footer', {}, bouton("C'est parti", () => partie(i), 'bouton-or bouton-gros')),
  )
  const b = animer(canvas, (g, dt, t, l, haut) => {
    const s = Math.min(haut * 0.92, l * 0.8)
    ovale(g, l / 2, haut / 2, s * 0.62, s * 0.5, 'rgba(27,36,71,0.1)', 0)
    jeu.icone(g, l / 2, haut / 2 - s * 0.04, s * 0.78, t)
    let appuie
    if (jeu.geste.type === 'maintenir') appuie = t % 2.6 > 0.4 && t % 2.6 < 2 ? 1 : 0
    else appuie = t % 1.3 > 0.7 && t % 1.3 < 0.95 ? 1 : 0
    const x = l / 2 + s * 0.2
    const y = haut / 2 + s * 0.08 - (1 - appuie) * s * 0.06
    if (appuie) {
      const p = jeu.geste.type === 'maintenir' ? ((t % 2.6) - 0.4) / 1.6 : ((t % 1.3) - 0.7) / 0.25
      g.beginPath()
      if (jeu.geste.type === 'maintenir') g.arc(x, y, s * 0.17, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2)
      else g.arc(x, y, s * (0.08 + p * 0.14), 0, Math.PI * 2)
      g.lineWidth = 5
      g.strokeStyle = C.rouge
      g.stroke()
    }
    dessinerMain(g, x, y, s * 0.42, appuie)
  })
  quitter = () => b.arreter()
}

/* ------------------------------------------------------------------- Jeu */

function partie(i) {
  const jeu = JEUX[i]
  const canvas = h('canvas', { class: 'terrain', 'aria-label': jeu.titre })
  const objectif = h('span', { class: 'puce objectif-hud' })
  const reste = h('span', { class: 'puce reste-hud' })
  montrer('jeu', 'jeu', h('header', { class: 'bandeau hud' }, boutonRetour(carte, 'Quitter le jeu'), objectif, reste), canvas)

  const particules = creerParticules(reduit.matches)
  const facile = (progres.echecs[jeu.id] ?? 0) >= 2
  let instance = null
  let secousse = 0
  let fini = false
  const hud = {}
  const poser = (el, cleHud, texte) => {
    if (hud[cleHud] === texte) return
    hud[cleHud] = texte
    el.textContent = texte
  }

  const terminer = (gagne, blague) => {
    if (fini) return
    fini = true
    if (gagne) {
      progres.faites[jeu.id] = true
      progres.echecs[jeu.id] = 0
    } else progres.echecs[jeu.id] = (progres.echecs[jeu.id] ?? 0) + 1
    sauver()
    fin(i, gagne, blague)
  }
  let resultat = null

  const ctx = {
    canvas,
    w: 0,
    h: 0,
    son: jouer,
    vibrer,
    particules,
    facile,
    reduit: reduit.matches,
    secousse(force = 8) {
      if (!reduit.matches) secousse = Math.max(secousse, force)
    },
    setHud({ objectif: o, temps, vies }) {
      if (o !== undefined) poser(objectif, 'objectif', o)
      if (temps !== undefined) {
        poser(reste, 'reste', `${Math.max(0, Math.ceil(temps))} s`)
        reste.classList.toggle('urgent', temps <= 10)
      }
      if (vies !== undefined) poser(reste, 'reste', vies.texte)
    },
    // Le résultat est appliqué après le tour de boucle en cours.
    win: (blague) => (resultat ??= { gagne: true, blague }),
    lose: (blague) => (resultat ??= { gagne: false, blague }),
  }

  const b = boucle(canvas, {
    taille(l, haut) {
      ctx.w = l
      ctx.h = haut
      instance?.resize(l, haut)
    },
    image(g, dt) {
      instance ??= jeu.create(ctx)
      instance.update(dt)
      particules.maj(dt)
      secousse = Math.max(0, secousse - dt * 30)
      g.save()
      g.fillStyle = C.nuit
      g.fillRect(0, 0, ctx.w, ctx.h)
      if (secousse) g.translate((Math.random() - 0.5) * secousse, (Math.random() - 0.5) * secousse)
      instance.draw(g)
      particules.dessiner(g)
      g.restore()
      if (resultat) terminer(resultat.gagne, resultat.blague)
    },
  })

  let doigt = null
  const transmettre = (type) => (e) => {
    if (!instance) return
    // Un seul doigt à la fois : les autres sont ignorés.
    if (type === 'down') {
      if (doigt !== null) return
      doigt = e.pointerId
      try {
        canvas.setPointerCapture(e.pointerId)
      } catch {
        // Pointeur déjà relâché.
      }
    } else if (e.pointerId !== doigt) return
    if (type === 'up' || type === 'cancel') doigt = null
    e.preventDefault()
    const r = canvas.getBoundingClientRect()
    instance.pointer(type, e.clientX - r.left, e.clientY - r.top)
  }
  const gestionnaires = [
    ['pointerdown', transmettre('down')],
    ['pointermove', transmettre('move')],
    ['pointerup', transmettre('up')],
    ['pointercancel', transmettre('cancel')],
    ['contextmenu', (e) => e.preventDefault()],
  ]
  for (const [nom, f] of gestionnaires) canvas.addEventListener(nom, f)
  const masque = () => {
    if (document.hidden && doigt !== null) {
      doigt = null
      instance?.pointer('cancel', 0, 0)
    }
  }
  document.addEventListener('visibilitychange', masque)

  jeuActuel = () => (instance ? { id: jeu.id, facile, l: ctx.w, h: ctx.h, ...instance.etat() } : null)
  quitter = () => {
    b.arreter()
    for (const [nom, f] of gestionnaires) canvas.removeEventListener(nom, f)
    document.removeEventListener('visibilitychange', masque)
    instance?.destroy()
    instance = null
    jeuActuel = null
  }
}

/* ------------------------------------------------------------------- Fin */

function fin(i, gagne, blague) {
  const canvas = h('canvas', { class: 'heros', 'aria-hidden': 'true' })
  const dernier = gagne && toutFait()
  const suivant = prochaine()
  const boutons = []
  if (!gagne) boutons.push(bouton('Réessayer', () => partie(i), 'bouton-or bouton-gros'))
  else if (dernier) boutons.push(bouton('Ouvrir mon cadeau', ouvrirCadeau, 'bouton-or bouton-gros'))
  else {
    const apres = i + 1 < JEUX.length && !reussie(i + 1) ? i + 1 : suivant >= 0 ? suivant : i + 1
    if (apres < JEUX.length) boutons.push(bouton('Étape suivante', () => consigne(apres), 'bouton-or bouton-gros'))
  }
  boutons.push(bouton('Voir la carte', carte, 'bouton-discret'))

  montrer(
    'fin',
    `fin ${gagne ? 'gagne' : 'perdu'}`,
    canvas,
    h('div', { class: 'panneau' }, h('h1', {}, gagne ? 'Réussi !' : 'Raté !'), h('p', { class: 'blague' }, blague)),
    h('footer', {}, ...boutons),
  )
  jouer(gagne ? 'victoire' : 'echec')
  vibrer(gagne ? [40, 60, 40, 60, 120] : 200)

  const particules = creerParticules(reduit.matches)
  const neige = creerNeige(reduit.matches ? 15 : 40, 11)
  let lance = false
  const b = animer(canvas, (g, dt, t, l, haut) => {
    const r = Math.min(l * 0.2, haut / 2.7, 92)
    const sol = haut - 14
    if (!lance && gagne) {
      lance = true
      particules.confettis(l / 2, haut * 0.7, 50, 260)
    }
    dessinerNeige(g, neige, l, haut, t)
    // Arrivée en chute, grand écrasement, puis rebonds.
    const chute = Math.min(1, t / 0.4)
    const y = sol - (1 - chute * chute) * haut
    let squash = -0.15
    if (t >= 0.4) {
      const a = t - 0.4
      squash = Math.cos(a * 16) * 0.34 * Math.exp(-a * 4.5)
      if (gagne) squash += Math.sin(t * 7) * 0.05
    }
    const saut = gagne && t > 1.2 ? Math.abs(Math.sin((t - 1.2) * 3.5)) * r * 0.3 : 0
    ombre(g, l / 2, sol, r * 1.15)
    caca(g, l / 2, y - saut, r, { t, squash, bonnet: gagne, expr: gagne ? (t > 1.6 && t % 3 < 1 ? 'malicieux' : 'content') : t < 1.4 ? 'choque' : 'endormi', penche: gagne ? 0 : Math.min(0.09, Math.max(0, t - 1.4) * 0.2) })
    particules.maj(dt)
    particules.dessiner(g)
  })
  quitter = () => b.arreter()
}

/* ---------------------------------------------------------------- Cadeau */

function ouvrirCadeau() {
  const canvas = h('canvas', { class: 'fond', 'aria-hidden': 'true' })
  const zone = h('button', { type: 'button', class: 'zone-paquet', 'aria-label': 'Toucher le paquet' })
  const invite = h('p', { class: 'invite', role: 'status' }, 'Touche le paquet 5 fois !')
  const carteCadeau = h('div', { class: 'carte-cadeau' })
  const pied = h('footer', {}, bouton('Retour à la carte', carte, 'bouton-discret'))
  const section = montrer('cadeau', 'cadeau', canvas, h('header', { class: 'bandeau' }, boutonRetour(carte, 'Retour à la carte'), h('h2', {}, 'Le cadeau')), zone, invite, carteCadeau, pied)

  const particules = creerParticules(reduit.matches)
  const neige = creerNeige(reduit.matches ? 25 : 70, 3)
  const messages = ['Touche le paquet 5 fois !', 'Ça gargouille…', 'Il gonfle ! Encore !', 'Ouh là, ça sent fort…', 'Une dernière fois, et bouche-toi le nez !']
  let touches = 0
  let secoueA = -10
  let explose = null
  let temps = 0

  const reveler = () => {
    if (section.classList.contains('revele')) return
    section.classList.add('revele')
    afficherCadeau(carteCadeau, cadeau)
    progres.ouvert = true
    sauver()
  }
  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault()
    toucher()
  })
  zone.addEventListener('click', (e) => e.detail === 0 && toucher()) // clavier
  function toucher() {
    if (touches >= 5) return
    debloquer()
    touches++
    secoueA = temps
    invite.textContent = typo(messages[touches] ?? '')
    vibrer(touches === 5 ? [80, 40, 200] : 30 + touches * 20)
    const r = zone.getBoundingClientRect()
    const base = canvas.getBoundingClientRect()
    const x = r.left - base.left + r.width / 2
    const y = r.top - base.top + r.height * 0.55
    if (touches < 5) {
      gonfle(touches)
      particules.eclats(x, y, 8 + touches * 4, C.or, 120 + touches * 40)
    } else {
      jouer('explosion')
      explose = temps
      particules.confettis(x, y, 160, 460)
      particules.cacas(x, y, 14, 380)
      zone.hidden = true
      invite.textContent = ''
    }
  }

  const b = animer(canvas, (g, dt, t, l, haut) => {
    temps = t
    ciel(g, l, haut, '#141d40', '#3a4c88')
    dessinerNeige(g, neige, l, haut, t)
    if (explose === null && !section.classList.contains('revele')) {
      const r = zone.getBoundingClientRect()
      const base = canvas.getBoundingClientRect()
      const x = r.left - base.left + r.width / 2
      const bas = r.bottom - base.top - 10
      const s = Math.min(r.width * 0.62, r.height * 0.6)
      const age = t - secoueA
      const choc = Math.max(0, 1 - age / 0.55)
      const trop = touches >= 3 ? (touches - 2) * 1.6 : 0
      const gonfle = 1 + touches * 0.075 + Math.sin(t * (3 + touches * 2)) * 0.012 * (1 + touches)
      ombre(g, x, bas, s * 0.62 * gonfle)
      g.save()
      g.translate(x + (reduit.matches ? 0 : Math.sin(t * 40) * (choc * 9 + trop)), bas)
      g.rotate(reduit.matches ? 0 : Math.sin(age * 28) * choc * 0.09)
      const sq = Math.sin(age * 18) * choc * 0.16
      g.scale(gonfle * (1 + sq), gonfle * (1 - sq))
      paquet(g, 0, 0, s, s * 0.82, C.rouge, C.or, { ouvert: touches >= 4 ? 0.08 + Math.abs(Math.sin(t * 9)) * 0.08 : 0, ep: 4 })
      if (touches >= 4) {
        for (const sens of [-1, 1]) {
          rond(g, sens * s * 0.14, -s * 0.64, s * 0.075, '#fff', 3)
          rond(g, sens * s * 0.14, -s * 0.63, s * 0.035, C.trait, 0)
        }
      }
      g.restore()
    } else {
      if (explose !== null && t - explose > 1.1) reveler()
      if (explose !== null && t - explose < 1.6) {
        const p = t - explose
        caca(g, l / 2, haut * 0.55, Math.min(l * 0.26, 110) * Math.min(1, p * 4), { t, bonnet: true, squash: Math.cos(p * 14) * 0.3 * Math.exp(-p * 3) })
      }
    }
    particules.maj(dt)
    particules.dessiner(g)
  })
  quitter = () => b.arreter()
  if (progres.ouvert) {
    touches = 5
    zone.hidden = true
    invite.textContent = ''
    reveler()
  }
}

/* ------------------------------------------------------------- Démarrage */

const son = document.getElementById('son')
const majSon = () => {
  son.classList.toggle('muet', estMuet())
  son.setAttribute('aria-pressed', String(estMuet()))
}
son.addEventListener('click', () => {
  debloquer()
  basculerMuet()
  majSon()
  jouer('clic')
})
majSon()
for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, debloquer, { capture: true })
// iOS ignore « user-scalable » : on bloque le zoom à deux doigts.
addEventListener('gesturestart', (e) => e.preventDefault())
addEventListener('hashchange', () => location.reload())

if (exposer) {
  window.__caca = {
    ecran: () => ecranActuel,
    etat: () => jeuActuel?.() ?? null,
    jeux: JEUX.map(({ id, titre, consigne: phrase, objectif, geste }) => ({ id, titre, consigne: phrase, objectif, geste })),
  }
}

// L'atelier propose d'aller droit au paquet, sans toucher à la progression.
if (test && new URLSearchParams(location.search).has('ouvrir')) ouvrirCadeau()
else accueil()
