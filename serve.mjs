// Petit serveur statique sans dépendance.
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { networkInterfaces } from 'node:os'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const RACINE = fileURLToPath(new URL('./public', import.meta.url))

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
}

/** `base` permet de servir le site sous un sous-dossier (utile pour les tests). */
export function creerServeur(base = '/') {
  return createServer(async (req, res) => {
    const repondre = (code, corps, type = 'text/plain; charset=utf-8') => {
      res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
      res.end(req.method === 'HEAD' ? undefined : corps)
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return repondre(405, 'Méthode non autorisée')

    let chemin
    try {
      chemin = decodeURIComponent(req.url.split(/[?#]/)[0])
    } catch {
      return repondre(400, 'Adresse illisible')
    }
    if (chemin.includes('\0')) return repondre(400, 'Adresse illisible')
    if (chemin.split(/[/\\]/).includes('..')) return repondre(403, 'Interdit')
    if (!chemin.startsWith(base)) return repondre(404, 'Introuvable')

    let fichier = normalize(join(RACINE, chemin.slice(base.length)))
    if (fichier !== RACINE && !fichier.startsWith(RACINE + sep)) return repondre(403, 'Interdit')
    try {
      if ((await stat(fichier)).isDirectory()) fichier = join(fichier, 'index.html')
      repondre(200, await readFile(fichier), TYPES[extname(fichier).toLowerCase()] ?? 'application/octet-stream')
    } catch {
      repondre(404, 'Introuvable')
    }
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const serveur = creerServeur()
  serveur.on('error', (e) => {
    console.error(
      e.code === 'EADDRINUSE'
        ? 'Ce port est déjà pris. Essaie par exemple : PORT=4174 npm start'
        : `Le serveur n'a pas pu démarrer : ${e.message}`,
    )
    process.exit(1)
  })
  serveur.listen(Number(process.env.PORT ?? 4173), '0.0.0.0', () => {
    const { port } = serveur.address()
    console.log('Caca Land est ouvert !')
    console.log(`  Sur cet ordinateur : http://localhost:${port}/`)
    for (const carte of Object.values(networkInterfaces()).flat()) {
      if (carte && carte.family === 'IPv4' && !carte.internal) console.log(`  Sur le Wi-Fi       : http://${carte.address}:${port}/`)
    }
  })
}
