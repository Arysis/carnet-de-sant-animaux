// Mot de passe oublié : npm run mot-de-passe -- adresse@mail.fr  (en affiche un nouveau, à changer ensuite dans l'app)
import 'dotenv/config';
import crypto from 'crypto';

const { default: db } = await import('../db.js');
const { hashPassword } = await import('../auth.js');
const user = db.prepare('SELECT * FROM users WHERE email = ?').get(process.argv[2] || '');
if (!user) { console.error('Aucun compte avec cette adresse'); process.exit(1); }
const next = crypto.randomBytes(12).toString('base64url');
db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(await hashPassword(next), user.id);
db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);
console.log(`Nouveau mot de passe de ${user.email} : ${next}`);
