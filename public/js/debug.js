// Expose l'état du jeu dans window.__caca, uniquement en mode test.
export const exposer = new URLSearchParams(location.search).get('test') === '1'
