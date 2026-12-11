// Deja pasar solo a quien inicio sesion con el rol indicado.
// 401 = no hay sesion. 403 = hay sesion, pero es de otro rol (un turista no puede administrar).
function requireRole(role) {
  return (req, res, next) => {
    if (!req.session || !req.session.adminId) return res.status(401).json({ error: 'Debes iniciar sesión.' });
    if (req.session.role !== role) return res.status(403).json({ error: 'No tienes permiso para esto.' });
    next();
  };
}

const requireAdmin = requireRole('admin');
const requireTurista = requireRole('turista');

// Defensa contra CSRF: la cookie es SameSite=Lax y ademas toda peticion que cambia datos
// debe traer este encabezado, que un formulario de otro sitio no puede enviar.
function requireFetchHeader(req, res, next) {
  const safe = ['GET', 'HEAD', 'OPTIONS'].includes(req.method);
  if (!safe && req.get('X-Requested-With') !== 'fetch') {
    return res.status(403).json({ error: 'Petición no permitida.' });
  }
  next();
}

module.exports = { requireRole, requireAdmin, requireTurista, requireFetchHeader };
