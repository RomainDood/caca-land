// Joue réellement les 5 jeux au doigt sur un téléphone émulé, et vérifie le parcours.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdirSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'
import { creerServeur } from '../serve.mjs'

const CAPTURES = fileURLToPath(new URL('./captures/', import.meta.url))
const TAILLES = [
  { width: 390, height: 844 },
  { width: 320, height: 568 },
]
const IDS = ['cache', 'trottoir', 'medor', 'livraison', 'sapin']

// Sans SEULEMENT, chaque volet tourne dans son propre processus, cinq à la fois au plus, les plus longs d'abord.
// MOTEUR=webkit joue les volets « petit » dans le moteur de Safari.
const MOTEUR = process.env.MOTEUR ?? 'chromium'
const VOLETS = MOTEUR === 'webkit' ? ['petit1', 'petit2'] : ['parcours1', 'parcours2', 'cadeaux1', 'cadeaux2', 'petit1', 'divers', 'echecs', 'petit2']
if (!process.env.SEULEMENT) {
  if (MOTEUR === 'chromium') rmSync(CAPTURES, { recursive: true, force: true })
  const attente = [...VOLETS]
  let rate = false
  const lancer = (volet) =>
    new Promise((ok) => {
      const debut = Date.now()
      const enfant = spawn(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, SEULEMENT: volet } })
      let sortie = ''
      enfant.stdout.on('data', (d) => (sortie += d))
      enfant.stderr.on('data', (d) => (sortie += d))
      enfant.on('close', (code) => {
        if (code !== 0) rate = true
        console.log(`\n===== ${volet} : ${code === 0 ? 'OK' : 'ÉCHEC'} en ${Math.round((Date.now() - debut) / 1000)} s\n${sortie.trim()}`)
        ok()
      })
    })
  await Promise.all(
    Array.from({ length: 5 }, async () => {
      while (attente.length) await lancer(attente.shift())
    }),
  )
  console.log(rate ? '\nÉCHEC' : '\nTOUT EST BON')
  process.exit(rate ? 1 : 0)
}
mkdirSync(CAPTURES, { recursive: true })

const ecouter = (serveur) => new Promise((ok) => serveur.listen(0, '127.0.0.1', () => ok(`http://127.0.0.1:${serveur.address().port}`)))
const serveur = creerServeur()
const sousDossier = creerServeur('/sous/dossier/')
const URL_ = await ecouter(serveur)
const URL_SOUS = await ecouter(sousDossier)
const navigateur = await (MOTEUR === 'webkit' ? webkit : chromium).launch()

const erreurs = []
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms))
const b64 = (objet) => Buffer.from(JSON.stringify(objet), 'utf8').toString('base64url')
let numeroEtape = 0
const etape = (texte) => console.log(`  ✓ ${++numeroEtape}. ${texte}`)

/** Un téléphone tactile neuf. `jouable` expose window.__caca sans activer le mode test. */
async function telephone(taille, { jouable = true, init, attendues = [] } = {}) {
  const contexte = await navigateur.newContext({ viewport: taille, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: 'fr-FR' })
  if (MOTEUR === 'chromium') await contexte.grantPermissions(['clipboard-read', 'clipboard-write'])
  if (jouable) await contexte.route('**/js/debug.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'export const exposer = true' }))
  // Compte les écouteurs globaux, pour repérer les fuites.
  await contexte.addInitScript(() => {
    const actifs = new Set()
    const ajouter = document.addEventListener.bind(document)
    const retirer = document.removeEventListener.bind(document)
    document.addEventListener = (type, f, o) => (type === 'visibilitychange' && actifs.add(f), ajouter(type, f, o))
    document.removeEventListener = (type, f, o) => (type === 'visibilitychange' && actifs.delete(f), retirer(type, f, o))
    window.__ecouteurs = () => actifs.size
  })
  if (init) await contexte.addInitScript(init)
  const page = await contexte.newPage()
  page.setDefaultTimeout(15000)
  const noter = (texte) => attendues.some((m) => texte.includes(m)) || erreurs.push(`[${taille.width}] ${texte} (${page.url().slice(0, 120)})`)
  page.on('crash', () => noter('le navigateur a planté'))
  page.on('pageerror', (e) => noter(`exception : ${e.message}`))
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && noter(`console : ${m.text()} ${m.location().url}`))
  page.on('request', (r) => {
    const u = r.url()
    if (!u.startsWith(URL_) && !u.startsWith(URL_SOUS) && !u.startsWith('data:')) noter(`appel externe : ${u}`)
  })
  const cdp = MOTEUR === 'chromium' ? await contexte.newCDPSession(page) : null
  return { page, contexte, cdp, taille }
}

const ecran = (page, nom) => page.waitForSelector(`[data-ecran="${nom}"]`)
const etat = (page) => page.evaluate(() => window.__caca.etat())
const boutonTexte = (page, nom) => page.getByRole('button', { name: nom, exact: true })

async function capture({ page, taille }, nom) {
  await page.screenshot({ path: `${CAPTURES}${MOTEUR === 'webkit' ? 'webkit-' : ''}${taille.width}x${taille.height}-${nom}.png` })
}

/** Aucun texte coupé, aucun bouton hors écran ou trop petit. */
async function verifierMiseEnPage({ page }, nom) {
  await pause(350)
  const soucis = await page.evaluate(() => {
    const liste = []
    const L = innerWidth
    const H = innerHeight
    const voir = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('.atelier')
    for (const e of document.querySelectorAll('button, a.bouton')) {
      if (!voir(e)) continue
      const r = e.getBoundingClientRect()
      const texte = e.getAttribute('aria-label') || e.textContent.trim()
      if (r.width < 43.5 || r.height < 43.5) liste.push(`cible trop petite : ${texte} ${r.width}x${r.height}`)
      if (r.left < -1 || r.right > L + 1 || r.top < -1 || r.bottom > H + 1) {
        if (!e.closest('.carte-cadeau')) liste.push(`hors écran : ${texte}`)
      }
    }
    for (const e of document.querySelectorAll('.panneau, .puce, .nom, h1, h2, .sous-titre, .attend, .carte-cadeau')) {
      if (!voir(e)) continue
      if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth) liste.push(`débordement horizontal : ${e.textContent.slice(0, 40)}`)
      if (e.matches('.panneau, .puce') && e.scrollHeight > e.clientHeight + 2) liste.push(`texte coupé : ${e.textContent.slice(0, 40)}`)
    }
    const rects = [...document.querySelectorAll('.etape .pastille, .etape .nom')].map((e) => [e.closest('.etape').dataset.jeu, e.getBoundingClientRect()])
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const [a, r] = rects[i]
        const [b, s] = rects[j]
        if (a !== b && r.left < s.right && s.left < r.right && r.top < s.bottom && s.top < r.bottom) liste.push(`chevauchement sur la carte : ${a} / ${b}`)
      }
    }
    return liste
  })
  assert.deepEqual(soucis, [], `mise en page « ${nom} » ${await page.evaluate(() => innerWidth)}`)
}

async function verifierEtCapturer(tel, nom) {
  await verifierMiseEnPage(tel, nom)
  await capture(tel, nom)
}

/* ------------------------------------------------------------ Les joueurs */

async function doigts({ page }) {
  const boite = await page.locator('canvas.terrain').boundingBox()
  return (x, y) => page.touchscreen.tap(boite.x + x, boite.y + y)
}

const enJeu = (page) => page.evaluate(() => window.__caca.ecran() === 'jeu')

/** Fait durer une partie jusqu'à la fin, avec une limite de temps. */
async function jusquAuBout(page, tour, limite = 110000) {
  const debut = Date.now()
  while (await enJeu(page)) {
    assert(Date.now() - debut < limite, 'partie trop longue')
    const e = await etat(page)
    if (e) await tour(e)
    await pause(25)
  }
}

const joueurs = {
  async cache(tel, photo) {
    const { page } = tel
    const tap = await doigts(tel)
    await pause(400)
    const depart = await etat(page)
    assert.equal(depart.cachettes.filter((c) => c.caca).length, 6)
    assert(depart.cachettes.every((c) => c.l >= 44 && c.h >= 44), 'cachettes assez grandes pour un doigt')
    const vide = depart.cachettes.find((c) => !c.caca)
    await tap(vide.x, vide.y)
    await pause(500)
    const apres = await etat(page)
    assert(apres.cachettes.find((c) => c.id === vide.id).fouille, 'la cachette vide est fouillée')
    if (!apres.facile) assert(depart.temps - apres.temps > 1.3, 'une erreur coûte 1 s')
    const bons = depart.cachettes.filter((c) => c.caca)
    for (const [i, c] of bons.entries()) {
      await tap(c.x, c.y)
      await pause(i === 2 ? 900 : 500)
      if (i === 2) await photo()
    }
    await ecran(page, 'fin')
  },

  async trottoir(tel, photo) {
    const tap = await doigts(tel)
    let vu = false
    await jusquAuBout(tel.page, async (e) => {
      if (!vu && e.score >= 2 && e.passants.some((p) => p.etat === 'chute')) {
        await pause(330)
        await photo()
        vu = true
      }
      if (e.pieges.length >= 3 || e.score >= e.total) return
      for (const p of e.passants) {
        if (p.etat !== 'marche' || p.victime) continue
        if (e.pieges.some((c) => (c.x - p.x) * p.dir > -10)) continue
        const x = p.x + p.dir * (p.v * e.delaiNeige + 34 + 28)
        if (x < 26 || x > e.l - 26 || e.pieges.some((c) => Math.abs(c.x - x) < 36)) continue
        await tap(x, e.sol + 5)
        break
      }
    })
    assert(vu, 'capture d’une glissade')
  },

  async medor(tel, photo) {
    const { page, cdp } = tel
    const boite = await page.locator('canvas.terrain').boundingBox()
    const point = [{ x: boite.x + boite.width / 2, y: boite.y + boite.height * 0.8 }]
    let tient = false
    const tenir = async (oui) => {
      if (oui === tient) return
      tient = oui
      if (cdp) await cdp.send('Input.dispatchTouchEvent', { type: oui ? 'touchStart' : 'touchEnd', touchPoints: oui ? point : [] })
      else {
        // WebKit n'a pas d'appui long tactile simulé : la souris produit les mêmes Pointer Events.
        await page.mouse.move(point[0].x, point[0].y)
        await (oui ? page.mouse.down() : page.mouse.up())
      }
    }
    const vues = new Set()
    const une = async (nom, condition) => {
      if (condition && !vues.has(nom)) {
        vues.add(nom)
        await photo(nom)
      }
    }
    await jusquAuBout(page, async (e) => {
      await tenir(e.phase === 'pousser' && e.maitre === 'dos' && !e.puni)
      await une('', e.phase === 'pousser' && e.appui && e.jauge > 0.55)
      await une('alerte', e.maitre === 'question')
      await une('suspense', e.phase === 'suspense')
    })
    await tenir(false)
    assert(vues.has('') && vues.has('alerte'), 'captures de Médor')
  },

  async livraison(tel, photo) {
    const tap = await doigts(tel)
    let vu = false
    await jusquAuBout(tel.page, async (e) => {
      if (!e.pret || e.ecart === null || e.score >= e.total) return
      if (e.ecart > e.vitesse * 0.04 || e.ecart < -e.demi * 0.5) return
      await tap(e.l / 2, e.h * 0.6)
      if (!vu && e.score >= 2) {
        await pause(330)
        await photo()
        vu = true
      }
    })
    assert(vu, 'capture d’une livraison')
  },

  async sapin(tel, photo) {
    const { page } = tel
    const tap = await doigts(tel)
    let vu = false
    let couronne = false
    while (await enJeu(page)) {
      const e = await etat(page)
      if (!e) continue
      if (e.score >= e.total) {
        if (!couronne) {
          await pause(1900)
          await photo('etoile')
          couronne = true
        }
        await pause(100)
        continue
      }
      // On attend, image par image, que l'étage passe au-dessus du milieu.
      await page.waitForFunction(() => {
        const s = window.__caca.etat()
        return s?.piece && Math.abs(s.piece.dx - s.support.dx) <= Math.max(5, s.piece.vitesse * 0.028)
      }, null, { polling: 'raf', timeout: 12000 })
      await tap(e.l / 2, e.h / 2)
      await pause(280)
      if (!vu && e.score >= 5) {
        await pause(350)
        await photo()
        vu = true
      }
    }
    assert(vu && couronne, 'captures du sapin')
  },
}

const photoJeu = (tel, id) => (suffixe = '') => capture(tel, `jeu-${id}${suffixe ? `-${suffixe}` : ''}`)

async function ouvrirPaquet(tel, nom) {
  const { page } = tel
  await ecran(page, 'cadeau')
  const paquet = page.getByRole('button', { name: 'Toucher le paquet' })
  for (let i = 1; i <= 5; i++) {
    await paquet.tap()
    await pause(i === 4 ? 650 : 260)
    if (nom && i === 4) await capture(tel, `${nom}-gonfle`)
    if (nom && i === 5) await capture(tel, `${nom}-explosion`)
    if (i < 5) assert.equal(await page.locator('.cadeau.revele').count(), 0, 'pas de révélation avant 5 touchers')
  }
  await page.waitForSelector('.cadeau.revele')
  await pause(700)
}

/* ------------------------------------------------- Parcours depuis zéro */

// La première moitié du parcours doit laisser exactement cette sauvegarde ; la seconde repart d'elle.
const MI_PARCOURS = { faites: { cache: true, trottoir: true }, echecs: { cache: 0, trottoir: 0 }, ouvert: false }

async function parcoursDebut(taille) {
  console.log(`\nParcours depuis zéro, ${taille.width}x${taille.height}`)
  const tel = await telephone(taille)
  const { page } = tel
  await page.goto(`${URL_}/?pour=D%C3%89MO-Image`)
  await ecran(page, 'accueil')
  assert.match(await page.textContent('.attend'), /Un cadeau t'attend, Léa\s!/)
  await pause(900)
  await verifierEtCapturer(tel, 'accueil')
  etape('accueil avec destinataire, clé insensible à la casse et aux accents')

  await boutonTexte(page, 'Jouer').tap()
  await ecran(page, 'carte')
  const etats = () => page.$$eval('.etape', (els) => els.map((e) => e.dataset.etat))
  assert.deepEqual(await etats(), ['courante', 'verrouillee', 'verrouillee', 'verrouillee', 'verrouillee', 'verrouillee'])
  await verifierEtCapturer(tel, 'carte-debut')
  await page.locator('[data-jeu="trottoir"]').tap({ force: true })
  assert.match(await page.textContent('.annonce'), /Finis d'abord «\sCache-caca\s»/)
  assert.equal(await page.locator('[data-jeu="trottoir"].tremble').count(), 1)
  await pause(300)
  await capture(tel, 'carte-verrou')
  await page.locator('[data-jeu="cadeau"]').tap({ force: true })
  assert.match(await page.textContent('.annonce'), /Encore 5 épreuves/)
  await ecran(page, 'carte')
  etape('étapes et cadeau verrouillés')

  await page.locator('[data-jeu="cache"]').tap({ force: true })

  await jouerEtapes(tel, ['cache', 'trottoir'])
  await page.reload()
  await ecran(page, 'accueil')
  await boutonTexte(page, 'Continuer').tap()
  await ecran(page, 'carte')
  assert.deepEqual(await etats(), ['reussie', 'reussie', 'courante', 'verrouillee', 'verrouillee', 'verrouillee'])
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('caca:pour:demo-image'))), MI_PARCOURS)
  await verifierEtCapturer(tel, 'carte-reprise')
  await tel.contexte.close()
  etape('progression reprise après rechargement')
}

/** Joue les épreuves à la suite, en partant de la consigne de la première. */
async function jouerEtapes(tel, ids) {
  const { page } = tel
  for (const id of ids) {
    await ecran(page, 'consigne')
    await pause(800)
    await verifierEtCapturer(tel, `consigne-${id}`)
    await boutonTexte(page, "C'est parti").tap()
    await ecran(page, 'jeu')
    await verifierMiseEnPage(tel, `jeu-${id}`)
    await joueurs[id](tel, photoJeu(tel, id))
    await ecran(page, 'fin')
    assert.equal(await page.locator('.fin.gagne').count(), 1, `${id} doit être gagné : ${await page.textContent('.blague')}`)
    await pause(1500)
    await verifierEtCapturer(tel, `fin-${id}`)
    etape(`${id} : joué au doigt et gagné`)
    if (id !== ids.at(-1)) await boutonTexte(page, 'Étape suivante').tap()
  }
}

async function parcoursSuite(taille) {
  console.log(`\nParcours, de Médor au cadeau, ${taille.width}x${taille.height}`)
  const tel = await telephone(taille)
  const { page } = tel
  await page.goto(`${URL_}/?pour=demo-image`)
  await page.evaluate((v) => localStorage.setItem('caca:pour:demo-image', JSON.stringify(v)), MI_PARCOURS)
  await page.reload()
  await boutonTexte(page, 'Continuer').tap()
  const etats = () => page.$$eval('.etape', (els) => els.map((e) => e.dataset.etat))
  await page.locator('[data-jeu="medor"]').tap({ force: true })
  await jouerEtapes(tel, ['medor', 'livraison', 'sapin'])

  await boutonTexte(page, 'Voir la carte').tap()
  await ecran(page, 'carte')
  assert.deepEqual(await etats(), ['reussie', 'reussie', 'reussie', 'reussie', 'reussie', 'libre'])
  await verifierEtCapturer(tel, 'carte-finie')

  // Une étape réussie est rejouable, et quitter en plein jeu ne laisse rien tourner.
  for (const id of IDS) {
    await page.locator(`[data-jeu="${id}"]`).tap({ force: true })
    await boutonTexte(page, "C'est parti").tap()
    await ecran(page, 'jeu')
    await pause(250)
    assert.equal(await page.evaluate(() => window.__ecouteurs()), 2, 'boucle et masquage du jeu')
    await boutonTexte(page, 'Quitter le jeu').tap()
    await ecran(page, 'carte')
    assert.equal(await etat(page), null)
    assert.equal(await page.evaluate(() => window.__ecouteurs()), 1, `${id} : écouteurs nettoyés`)
  }
  etape('rejouables, et aucun écouteur oublié en quittant')

  await page.locator('[data-jeu="cadeau"]').tap({ force: true })
  await ecran(page, 'cadeau')
  await pause(400)
  await verifierEtCapturer(tel, 'cadeau-paquet')
  await ouvrirPaquet(tel, 'cadeau')
  assert.equal(await page.textContent('.cadeau-titre'), 'Pour Léa')
  assert(await page.$eval('.cadeau-image', (i) => i.complete && i.naturalWidth > 0), 'image chargée')
  const lien = page.locator('.carte-cadeau a.bouton')
  assert.match(await lien.getAttribute('href'), /cadeaux\/exemple\.svg$/)
  assert.equal(await lien.getAttribute('rel'), 'noopener noreferrer')
  await pause(1500)
  await verifierEtCapturer(tel, 'cadeau-image')
  etape('paquet touché 5 fois, cadeau image révélé')

  await page.reload()
  await ecran(page, 'accueil')
  await boutonTexte(page, 'Continuer').tap()
  await page.locator('[data-jeu="cadeau"]').tap({ force: true })
  await page.waitForSelector('.cadeau.revele')
  await tel.contexte.close()
  etape('cadeau retrouvé après rechargement')
}

/** Reprend une partie arrivée à Médor : deux échecs, puis victoire avec le coup de pouce. */
async function echecs(taille) {
  const tel = await telephone(taille, {
    init: () => localStorage.getItem('caca:pour:demo-image') ?? localStorage.setItem('caca:pour:demo-image', JSON.stringify({ faites: { cache: true, trottoir: true } })),
  })
  const { page } = tel
  await page.goto(`${URL_}/?pour=demo-image`)
  await boutonTexte(page, 'Continuer').tap()
  await page.locator('[data-jeu="medor"]').tap({ force: true })
  await boutonTexte(page, "C'est parti").tap()
  await ecran(page, 'jeu')
  await echouerDeuxFois(tel)
  await joueurs.medor(tel, async () => {})
  await ecran(page, 'fin')
  assert.equal(await page.locator('.fin.gagne').count(), 1)
  await boutonTexte(page, 'Étape suivante').tap()
  await ecran(page, 'consigne')
  assert.match(await page.textContent('.panneau h1'), /Livraison/)
  await tel.contexte.close()
  etape('gagné avec le coup de pouce, étape suivante proposée')
}

async function echouerDeuxFois(tel) {
  const { page, cdp } = tel
  for (let essai = 1; essai <= 2; essai++) {
    const boite = await page.locator('canvas.terrain').boundingBox()
    const touchPoints = [{ x: boite.x + boite.width / 2, y: boite.y + boite.height * 0.8 }]
    // Un joueur têtu : il repousse même quand le maître regarde.
    let tient = false
    const tenir = async (oui) => {
      if (oui === tient) return
      tient = oui
      await cdp.send('Input.dispatchTouchEvent', { type: oui ? 'touchStart' : 'touchEnd', touchPoints: oui ? touchPoints : [] })
    }
    await jusquAuBout(page, async (e) => {
      if (e.phase !== 'pousser' || e.vies <= 0) return tenir(false)
      // Après une prise, il relève le doigt puis recommence aussitôt.
      await tenir(!e.puni)
    })
    await tenir(false)
    await ecran(page, 'fin')
    assert.equal(await page.locator('.fin.perdu').count(), 1)
    await pause(1500)
    if (essai === 1) await verifierEtCapturer(tel, 'fin-echec')
    await boutonTexte(page, 'Réessayer').tap()
    await ecran(page, 'jeu')
    await pause(200)
    assert.equal((await etat(page)).facile, essai === 2, 'plus facile après 2 échecs seulement')
  }
  etape('deux échecs, « Réessayer » immédiat, puis mode coup de pouce')
}

/* ------------------------- Tous les écrans de jeu en petit format (?test=1) */

async function petitFormat(taille, ids, avecCadeau) {
  console.log(`\nTous les jeux en ${taille.width}x${taille.height} (?test=1)`)
  const tel = await telephone(taille, { jouable: false })
  const { page } = tel
  await page.goto(`${URL_}/?test=1&pour=demo-image`)
  await ecran(page, 'accueil')
  await pause(900)
  await verifierEtCapturer(tel, 'accueil')
  await boutonTexte(page, 'Jouer').tap()
  await ecran(page, 'carte')
  assert.equal(await page.locator('.etape.verrouillee').count(), 0)
  await verifierEtCapturer(tel, 'carte-test')
  for (const id of ids) {
    await page.locator(`[data-jeu="${id}"]`).tap({ force: true })
    await ecran(page, 'consigne')
    await pause(800)
    await verifierEtCapturer(tel, `consigne-${id}`)
    await boutonTexte(page, "C'est parti").tap()
    await ecran(page, 'jeu')
    await verifierMiseEnPage(tel, `jeu-${id}`)
    await joueurs[id](tel, photoJeu(tel, id))
    assert.equal(await page.locator('.fin.gagne').count(), 1, `${id} doit être gagné : ${await page.textContent('.blague')}`)
    await pause(1500)
    await verifierEtCapturer(tel, `fin-${id}`)
    await boutonTexte(page, 'Voir la carte').tap()
    etape(`${id} : gagné`)
  }
  if (avecCadeau) {
    await page.locator('[data-jeu="cadeau"]').tap({ force: true })
    await ouvrirPaquet(tel, 'cadeau')
    await pause(1500)
    await verifierEtCapturer(tel, 'cadeau-image')
  }
  assert.equal(await page.evaluate(() => Object.keys(localStorage).filter((k) => k !== 'caca:muet').length), 0)
  await tel.contexte.close()
  etape('?test=1 déverrouille tout sans rien enregistrer')
}

/* ------------------------------------------------- Cadeaux, atelier, divers */

async function allerAuCadeau(tel, adresse) {
  await tel.page.goto('about:blank')
  await tel.page.goto(adresse)
  await ecran(tel.page, 'cadeau')
  await ouvrirPaquet(tel)
}

async function cadeaux(taille) {
  console.log(`\nCadeaux en ${taille.width}x${taille.height}`)
  const tel = await telephone(taille)
  const { page } = tel
  let dialogues = 0
  page.on('dialog', (d) => (dialogues++, d.dismiss()))
  const ouvrir = (suite) => allerAuCadeau(tel, `${URL_}/?test=1&ouvrir${suite}`)
  const dire = () => page.getAttribute('.carte-cadeau', 'data-etat')

  await ouvrir('&pour=demo-lien')
  assert.equal(await dire(), 'lien')
  const a = page.locator('.carte-cadeau a.bouton')
  assert.equal(await a.getAttribute('href'), 'https://example.com/')
  assert.equal(await a.getAttribute('rel'), 'noopener noreferrer')
  await verifierEtCapturer(tel, 'cadeau-lien')

  await ouvrir('&pour=DEMO-MESSAGE')
  assert.equal(await dire(), 'message')
  assert.match(await page.textContent('.cadeau-message'), /bûche au chocolat/)
  await verifierEtCapturer(tel, 'cadeau-message')
  etape('les 3 types de cadeau (image, lien, message)')

  const accents = { pour: 'Zoé Müller', type: 'message', message: 'Ça, c’est l’été en décembre : œufs, crêpes… <img src=x onerror=alert(1)> 🎄' }
  await ouvrir(`&pour=demo-lien#c=${b64(accents)}`)
  assert.equal(await page.textContent('.cadeau-titre'), 'Pour Zoé Müller')
  assert.equal(await page.textContent('.cadeau-message'), accents.message)
  assert.equal(await page.locator('.carte-cadeau img').count(), 0)
  await verifierEtCapturer(tel, 'cadeau-lien-complet')
  etape('lien complet avec accents, prioritaire sur ?pour, HTML affiché comme texte')

  const long = { pour: 'Jean-Christophe-Alexandre de la Tourelle', type: 'lien', message: 'Très long message. '.repeat(30), url: 'https://example.com/x', bouton: 'Ouvrir ma très grosse surprise de Noël' }
  await ouvrir(`#c=${b64(long)}`)
  await verifierEtCapturer(tel, 'cadeau-long')
  await page.locator('.carte-cadeau a.bouton').scrollIntoViewIfNeeded()
  assert(await page.locator('.carte-cadeau a.bouton').isVisible())

  const refuses = ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'java\tscript:alert(1)', ' data:text/html,<script>alert(1)</script>', '//exemple.invalid/x', 'vbscript:x', 'file:///etc/passwd', '/\\exemple.invalid']
  for (const url of refuses) {
    for (const type of ['lien', 'image']) {
      await page.goto('about:blank')
      await page.goto(`${URL_}/?test=1&ouvrir#c=${b64({ type, url, pour: 'Léa' })}`)
      await ecran(page, 'cadeau')
      await page.getByRole('button', { name: 'Toucher le paquet' }).waitFor()
      for (let i = 0; i < 5; i++) await page.getByRole('button', { name: 'Toucher le paquet' }).tap()
      await page.waitForSelector('.cadeau.revele')
      assert.equal(await dire(), 'pas-emballe', `refusé : ${type} ${url}`)
      assert.equal(await page.locator('.carte-cadeau a, .carte-cadeau img').count(), 0)
    }
  }
  assert.equal(dialogues, 0)
  await pause(700)
  await verifierEtCapturer(tel, 'cadeau-refuse')
  etape('adresses javascript:, data:, // et autres refusées')

  for (const suite of ['&pour=inconnu', '', '#c=%%%pas-du-base64', `#c=${Buffer.from([0xff, 0xfe, 0x41]).toString('base64url')}`, `#c=${b64(null)}`, `#c=${b64({ type: 'licorne' })}`]) {
    await ouvrir(suite)
    assert.equal(await dire(), 'pas-emballe', `message gentil pour « ${suite} »`)
  }
  await verifierEtCapturer(tel, 'cadeau-absent')
  etape('lien absent, clé inconnue ou donnée illisible : message gentil')
  await tel.contexte.close()

  const casse = await telephone(taille, { attendues: ['404'] })
  await allerAuCadeau(casse, `${URL_}/?test=1&ouvrir#c=${b64({ type: 'image', url: 'cadeaux/absente.png' })}`)
  await casse.page.waitForSelector('.carte-cadeau[data-etat="pas-emballe"]')
  await casse.contexte.close()
  etape('image en erreur : message gentil')
}

async function atelierEtDivers(taille) {
  console.log(`\nAtelier et divers en ${taille.width}x${taille.height}`)
  const tel = await telephone(taille, { init: () => (navigator.share = async (d) => void (window.__partage = d)) })
  const { page } = tel
  await page.goto(`${URL_}/atelier.html`)
  assert(await page.locator('#copier').isDisabled())
  await page.fill('[name="pour"]', 'Chloé')
  await page.selectOption('[name="type"]', 'lien')
  await page.fill('[name="url"]', 'javascript:alert(1)')
  assert(await page.locator('#copier').isDisabled())
  assert.match(await page.textContent('#etat'), /pas acceptée/)
  await page.fill('[name="url"]', 'https://example.com/surprise')
  await page.fill('[name="message"]', 'Joyeux Noël, ma chère !')
  await page.fill('[name="bouton"]', 'Déballer')
  assert.equal(await page.textContent('#apercu .cadeau-titre'), 'Pour Chloé')
  await page.screenshot({ path: `${CAPTURES}${taille.width}x${taille.height}-atelier.png`, fullPage: true })
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'pas de défilement horizontal')
  await page.locator('#copier').tap()
  const lien = await page.evaluate(() => navigator.clipboard.readText())
  assert.equal(lien, await page.inputValue('#lien'))
  assert.match(lien, /\/#c=[\w-]+$/)
  await page.locator('#partager').tap()
  assert.equal(await page.evaluate(() => window.__partage.url), lien)
  const tester = await page.getAttribute('#tester', 'href')
  await allerAuCadeau(tel, tester)
  assert.equal(await page.textContent('.cadeau-titre'), 'Pour Chloé')
  assert.equal(await page.textContent('.carte-cadeau a.bouton'), 'Déballer')
  await page.goto('about:blank')
  await page.goto(lien)
  await ecran(page, 'accueil')
  assert.match(await page.textContent('.attend'), /Chloé/)
  assert.equal(await page.locator('a[href*="atelier"]').count(), 0)
  etape('atelier : aperçu, copie, partage, test direct ; le jeu n’y renvoie pas')

  // Muet mémorisé.
  await page.locator('#son').tap()
  await page.reload()
  await ecran(page, 'accueil')
  assert.equal(await page.getAttribute('#son', 'aria-pressed'), 'true')
  etape('bouton muet mémorisé')

  // ?test=1 ne touche pas à la vraie progression.
  await page.goto('about:blank')
  await page.goto(`${URL_}/?pour=lea`)
  await page.evaluate(() => localStorage.setItem('caca:pour:lea', '{"faites":{"cache":true},"echecs":{},"ouvert":false}'))
  await page.goto(`${URL_}/?pour=lea&test=1&ouvrir`)
  await ecran(page, 'cadeau')
  await ouvrirPaquet(tel)
  assert.equal(await page.evaluate(() => localStorage.getItem('caca:pour:lea')), '{"faites":{"cache":true},"echecs":{},"ouvert":false}')
  // Deux liens, deux progressions.
  await page.goto(`${URL_}/?pour=tom`)
  await boutonTexte(page, 'Jouer').tap()
  assert.equal(await page.locator('.etape.reussie').count(), 0)
  await page.goto(`${URL_}/?pour=L%C3%A9a`)
  await boutonTexte(page, 'Continuer').tap()
  assert.equal(await page.locator('.etape.reussie').count(), 1)
  etape('progression séparée par cadeau, intacte après ?test=1')

  // Onglet masqué : le chrono s'arrête.
  await page.locator('[data-jeu="cache"]').tap({ force: true })
  await boutonTexte(page, "C'est parti").tap()
  await pause(500)
  const masquer = (oui) => page.evaluate((v) => (Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }), document.dispatchEvent(new Event('visibilitychange'))), oui)
  await masquer(true)
  const avant = (await etat(page)).temps
  await pause(1200)
  assert.equal((await etat(page)).temps, avant)
  await masquer(false)
  await pause(600)
  assert((await etat(page)).temps < avant)
  etape('pause automatique quand l’onglet est masqué')
  await tel.contexte.close()

  const prive = await telephone(taille, {
    init: () => {
      Storage.prototype.getItem = Storage.prototype.setItem = () => {
        throw new Error('navigation privée')
      }
    },
  })
  await prive.page.goto(`${URL_}/`)
  await boutonTexte(prive.page, 'Jouer').tap()
  await prive.page.locator('[data-jeu="cache"]').tap({ force: true })
  await boutonTexte(prive.page, "C'est parti").tap()
  await joueurs.cache(prive, async () => {})
  await boutonTexte(prive.page, 'Voir la carte').tap()
  assert.equal(await prive.page.locator('.etape.reussie').count(), 1)
  await prive.contexte.close()
  etape('sans localStorage, le jeu marche quand même')

  const sous = await telephone(taille)
  await sous.page.goto(`${URL_SOUS}/sous/dossier/?test=1&pour=demo-image&ouvrir`)
  await ouvrirPaquet(sous)
  assert(await sous.page.$eval('.cadeau-image', (i) => i.naturalWidth > 0))
  await sous.contexte.close()
  etape('fonctionne dans un sous-dossier')

  for (const chemin of ['/..%2fserve.mjs', '/%2e%2e/%2e%2e/etc/passwd', '/..%5c..%5cpackage.json']) {
    const r = await fetch(URL_ + chemin)
    assert([403, 404].includes(r.status), `${chemin} → ${r.status}`)
    assert(!(await r.text()).includes('creerServeur'))
  }
  assert.equal((await fetch(`${URL_}/`)).headers.get('cache-control'), 'no-store')
  etape('serveur : rien hors de public/, Cache-Control: no-store')
}

/* ------------------------------------------------------------------ Lancer */

const seulement = process.env.SEULEMENT // ex. SEULEMENT=cadeaux,divers
const volets = {
  parcours1: () => parcoursDebut(TAILLES[0]),
  parcours2: () => parcoursSuite(TAILLES[0]),
  echecs: () => echecs(TAILLES[0]),
  petit1: () => petitFormat(TAILLES[1], IDS.slice(0, 3), false),
  petit2: () => petitFormat(TAILLES[1], IDS.slice(3), true),
  cadeaux1: () => cadeaux(TAILLES[0]),
  cadeaux2: () => cadeaux(TAILLES[1]),
  divers: async () => {
    for (const t of TAILLES) await atelierEtDivers(t)
  },
}

let echec = null
try {
  for (const [nom, volet] of Object.entries(volets)) if (seulement.split(',').includes(nom)) await volet()
  assert.deepEqual(erreurs, [], 'aucune erreur console')
} catch (e) {
  echec = e
  for (const contexte of navigateur.contexts()) for (const page of contexte.pages()) await page.screenshot({ path: `${CAPTURES}echec-${seulement}.png` }).catch(() => {})
} finally {
  await navigateur.close()
  for (const s of [serveur, sousDossier]) {
    s.closeAllConnections()
    s.close()
  }
}

if (echec) {
  console.error('\nÉCHEC :', echec)
  if (erreurs.length) console.error(erreurs.join('\n'))
  process.exit(1)
}
console.log(`\nTOUT EST BON : ${numeroEtape} vérifications, aucune erreur console. Captures dans test/captures/`)
