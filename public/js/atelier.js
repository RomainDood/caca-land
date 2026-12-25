// L'atelier : fabrique un lien qui contient tout le cadeau.
import { afficherCadeau, encoder, verifierCadeau } from './cadeau.js'

const formulaire = document.getElementById('formulaire')
const apercu = document.getElementById('apercu')
const etat = document.getElementById('etat')
const copier = document.getElementById('copier')
const partager = document.getElementById('partager')
const tester = document.getElementById('tester')
const champLien = document.getElementById('lien')
let lien = ''

function lire() {
  const saisie = Object.fromEntries(new FormData(formulaire))
  const brut = { type: saisie.type }
  for (const champ of ['pour', 'message', 'url', 'bouton']) {
    const valeur = saisie[champ].trim()
    const inutile = saisie.type === 'message' && (champ === 'url' || champ === 'bouton')
    if (valeur && !inutile) brut[champ] = valeur
  }
  return brut
}

function manque(brut) {
  if (brut.type === 'message') return 'Écris un message pour fabriquer le lien.'
  if (!brut.url) return 'Ajoute l’adresse du cadeau pour fabriquer le lien.'
  return 'Cette adresse n’est pas acceptée : utilise https://… ou un fichier du site.'
}

function actualiser() {
  const brut = lire()
  for (const el of formulaire.querySelectorAll('[data-pour]')) el.hidden = !el.dataset.pour.split(' ').includes(brut.type)
  const cadeau = verifierCadeau(brut)
  if (cadeau) afficherCadeau(apercu, cadeau)
  else apercu.textContent = 'Ton cadeau apparaîtra ici.'

  if (cadeau) {
    const base = new URL('./', location.href)
    base.hash = `c=${encoder(brut)}`
    lien = base.href
    base.search = 'test=1&ouvrir'
    tester.href = base.href
  } else {
    lien = ''
    tester.removeAttribute('href')
  }
  champLien.value = lien
  copier.disabled = partager.disabled = !lien
  tester.setAttribute('aria-disabled', String(!lien))
  etat.textContent = lien ? '' : manque(brut)
}

formulaire.addEventListener('input', actualiser)
formulaire.addEventListener('submit', (e) => e.preventDefault())

copier.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(lien)
    etat.textContent = 'Lien copié ! Il n’y a plus qu’à l’envoyer.'
  } catch {
    // Presse-papiers refusé (site en http sur le Wi-Fi, par exemple).
    champLien.select()
    champLien.setSelectionRange(0, lien.length)
    const copie = document.execCommand?.('copy')
    etat.textContent = copie ? 'Lien copié ! Il n’y a plus qu’à l’envoyer.' : 'Copie impossible : appuie longuement sur le lien ci-dessous.'
  }
})

if (navigator.share) {
  partager.hidden = false
  partager.addEventListener('click', async () => {
    try {
      await navigator.share({ title: 'Caca Land', text: 'Un cadeau t’attend à Caca Land !', url: lien })
    } catch (e) {
      if (e.name !== 'AbortError') etat.textContent = 'Partage impossible : utilise « Copier le lien ».'
    }
  })
}

actualiser()
