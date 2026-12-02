// Respuestas con datos sensibles (D149: un código de recuperación o el usuario privado recuperado): que ni el
// navegador ni nada en medio las guarden. Se enseñan una sola vez.
export function sinCache(res) {
  res.set('Cache-Control', 'no-store');
  res.set('Pragma', 'no-cache');
}
