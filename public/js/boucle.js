// Une boucle d'animation sur un canvas net, en pause quand l'onglet est masqué.
export function boucle(canvas, { taille, image }) {
  const g = canvas.getContext('2d')
  let l = 0
  let h = 0
  let dpr = 1
  let id = 0
  let avant = null
  let temps = 0
  let fini = false

  function mesurer() {
    const nl = canvas.clientWidth
    const nh = canvas.clientHeight
    const nd = Math.min(2.5, window.devicePixelRatio || 1)
    if (!nl || !nh || (nl === l && nh === h && nd === dpr)) return
    l = nl
    h = nh
    dpr = nd
    canvas.width = Math.round(l * dpr)
    canvas.height = Math.round(h * dpr)
    taille?.(l, h)
  }

  function tour(maintenant) {
    if (fini) return
    id = requestAnimationFrame(tour)
    const dt = avant === null ? 0 : Math.min(0.05, Math.max(0, (maintenant - avant) / 1000))
    avant = maintenant
    temps += dt
    mesurer()
    if (!l) return
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    image(g, dt, temps, l, h)
  }

  function visibilite() {
    cancelAnimationFrame(id)
    avant = null
    if (!document.hidden && !fini) id = requestAnimationFrame(tour)
  }

  document.addEventListener('visibilitychange', visibilite)
  mesurer()
  id = requestAnimationFrame(tour)

  return {
    arreter() {
      fini = true
      cancelAnimationFrame(id)
      document.removeEventListener('visibilitychange', visibilite)
    },
  }
}
