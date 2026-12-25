// localStorage facultatif : en navigation privée, on garde tout en mémoire.
const memoire = new Map()

export function lire(cle) {
  if (memoire.has(cle)) return memoire.get(cle)
  try {
    return JSON.parse(localStorage.getItem(cle))
  } catch {
    return null
  }
}

export function ecrire(cle, valeur, persister = true) {
  memoire.set(cle, valeur)
  if (!persister) return
  try {
    localStorage.setItem(cle, JSON.stringify(valeur))
  } catch {
    // Pas de stockage : la partie continue, elle ne sera juste pas retenue.
  }
}
