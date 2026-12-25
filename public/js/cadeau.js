// Lecture, vérification et affichage des cadeaux.

const TYPES = ['image', 'lien', 'message']
const LONGUEURS = { pour: 40, message: 600, url: 2000, bouton: 40 }

export const normaliserCle = (cle) =>
  cle.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()

export function encoder(cadeau) {
  const octets = new TextEncoder().encode(JSON.stringify(cadeau))
  let binaire = ''
  for (const o of octets) binaire += String.fromCharCode(o)
  return btoa(binaire).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function decoder(texte) {
  const binaire = atob(texte.replace(/-/g, '+').replace(/_/g, '/'))
  const octets = Uint8Array.from(binaire, (c) => c.charCodeAt(0))
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(octets))
}

/** Adresse sûre : http(s), ou chemin relatif à l'intérieur du site. Sinon null. */
export function adresseSure(url, base = location.href) {
  if (typeof url !== 'string') return null
  const texte = url.trim()
  if (!texte || texte.length > LONGUEURS.url) return null
  // Le navigateur ignore tabulations et retours à la ligne dans une adresse : on les refuse.
  if (/[\u0000-\u001f\u007f\\]/.test(texte) || texte.startsWith('//')) return null
  const absolue = /^[a-z][a-z0-9+.-]*:/i.test(texte)
  if (absolue && !/^https?:/i.test(texte)) return null
  try {
    const resolue = new URL(texte, base)
    if (resolue.protocol !== 'http:' && resolue.protocol !== 'https:') return null
    return resolue.href
  } catch {
    return null
  }
}

/** Renvoie un cadeau propre, ou null s'il est inutilisable. */
export function verifierCadeau(brut) {
  if (!brut || typeof brut !== 'object' || Array.isArray(brut) || !TYPES.includes(brut.type)) return null
  const texte = (champ) => (typeof brut[champ] === 'string' ? brut[champ].trim().slice(0, LONGUEURS[champ]) : '')
  const cadeau = { type: brut.type, pour: texte('pour'), message: texte('message'), bouton: texte('bouton') }
  if (cadeau.type === 'message') return cadeau.message ? cadeau : null
  cadeau.url = adresseSure(brut.url)
  return cadeau.url ? cadeau : null
}

function hacher(texte) {
  let h = 5381
  for (let i = 0; i < texte.length; i++) h = ((h * 33) ^ texte.charCodeAt(i)) >>> 0
  return h.toString(36)
}

/** `cle` distingue les progressions : deux liens différents, deux parties. */
export async function chargerCadeau() {
  const complet = /^#c=(.*)$/s.exec(location.hash)
  if (complet) {
    let cadeau = null
    try {
      cadeau = verifierCadeau(decoder(complet[1]))
    } catch {
      // Lien abîmé : on affichera le message gentil.
    }
    return { cadeau, cle: `c:${hacher(complet[1])}` }
  }
  const pour = new URLSearchParams(location.search).get('pour')
  if (!pour) return { cadeau: null, cle: 'libre' }
  const voulue = normaliserCle(pour)
  let cadeau = null
  try {
    const liste = await (await fetch('cadeaux.json', { cache: 'no-store' })).json()
    const trouve = Object.keys(liste).find((k) => normaliserCle(k) === voulue)
    if (trouve !== undefined) cadeau = verifierCadeau(liste[trouve])
  } catch {
    // Fichier absent ou illisible : même message gentil.
  }
  return { cadeau, cle: `pour:${voulue}` }
}

function element(balise, classe, texte) {
  const el = document.createElement(balise)
  if (classe) el.className = classe
  if (texte !== undefined) el.textContent = texte
  return el
}

function pasEmballe(boite) {
  boite.replaceChildren(
    element('h2', 'cadeau-titre', 'Oups !'),
    element('p', 'cadeau-message', "Ton cadeau n'est pas encore emballé. Les lutins ont confondu le scotch avec du papier toilette."),
    element('p', 'cadeau-aide', "Préviens la personne qui t'a envoyé ce lien : elle saura quoi faire."),
  )
  boite.dataset.etat = 'pas-emballe'
}

/** Remplit `boite` avec le cadeau. Tout texte passe par textContent. */
export function afficherCadeau(boite, cadeau) {
  boite.replaceChildren()
  if (!cadeau) return pasEmballe(boite)
  boite.dataset.etat = cadeau.type
  boite.append(element('h2', 'cadeau-titre', cadeau.pour ? `Pour ${cadeau.pour}` : 'Ton cadeau'))
  if (cadeau.message) boite.append(element('p', 'cadeau-message', cadeau.message))
  if (cadeau.type === 'message') return
  if (cadeau.type === 'image') {
    const image = element('img', 'cadeau-image')
    image.alt = 'Ton cadeau'
    image.referrerPolicy = 'no-referrer'
    image.addEventListener('error', () => pasEmballe(boite), { once: true })
    image.src = cadeau.url
    boite.append(image)
  }
  const bouton = element('a', 'bouton bouton-or', cadeau.bouton || (cadeau.type === 'image' ? "Ouvrir l'image" : 'Voir mon cadeau'))
  bouton.href = cadeau.url
  bouton.target = '_blank'
  bouton.rel = 'noopener noreferrer'
  boite.append(bouton)
}
