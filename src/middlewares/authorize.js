export default function authorize(allowed = []) {
  return (req, res, next) => {
    const roles = req.userRoles || (req.user ? (req.user.roles || []).map(r => (typeof r === 'string' ? r : r.name)) : []);
    if (allowed.length && !roles.some(r => allowed.includes(r))) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    next();
  };
}
