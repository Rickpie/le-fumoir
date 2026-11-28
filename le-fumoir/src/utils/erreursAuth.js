// Traduit en français les erreurs renvoyées par Supabase Auth (connexion, inscription, mot de passe).
// On se base d'abord sur le code d'erreur (stable), puis sur le texte anglais en secours.

const PAR_CODE = {
  same_password: "Le nouveau mot de passe doit être différent de l'ancien.",
  weak_password: 'Mot de passe trop faible : utilisez au moins 6 caractères, en mélangeant lettres et chiffres.',
  invalid_credentials: 'Email ou mot de passe incorrect.',
  email_not_confirmed: "Votre adresse email n'est pas encore confirmée. Vérifiez votre boîte mail.",
  user_already_exists: 'Un compte existe déjà avec cette adresse email.',
  email_exists: 'Un compte existe déjà avec cette adresse email.',
  email_address_invalid: "Cette adresse email n'est pas valide.",
  validation_failed: 'Les informations saisies ne sont pas valides.',
  over_email_send_rate_limit: 'Trop de mails envoyés. Patientez quelques minutes avant de réessayer.',
  over_request_rate_limit: 'Trop de tentatives. Patientez quelques minutes avant de réessayer.',
  otp_expired: "Ce lien n'est plus valable (déjà utilisé ou expiré). Demandez-en un nouveau.",
  session_not_found: 'Votre session a expiré. Reconnectez-vous.',
  session_expired: 'Votre session a expiré. Reconnectez-vous.',
  user_not_found: 'Aucun compte ne correspond à cette adresse.',
  user_banned: 'Ce compte a été suspendu.',
  signup_disabled: 'Les inscriptions sont momentanément fermées.',
}

const PAR_TEXTE = [
  [/different from the old password/i, PAR_CODE.same_password],
  [/password should be at least/i, 'Le mot de passe doit contenir au moins 6 caractères.'],
  [/invalid login credentials/i, PAR_CODE.invalid_credentials],
  [/already registered|already exists/i, PAR_CODE.user_already_exists],
  [/email not confirmed/i, PAR_CODE.email_not_confirmed],
  [/rate limit|too many/i, PAR_CODE.over_request_rate_limit],
  [/auth session missing/i, "Votre lien ou votre session n'est plus valable. Recommencez la démarche."],
  [/invalid or has expired|expired/i, PAR_CODE.otp_expired],
  [/unable to validate email|invalid format/i, PAR_CODE.email_address_invalid],
]

export function traduireErreurAuth(error) {
  if (!error) return ''
  if (error.code && PAR_CODE[error.code]) return PAR_CODE[error.code]
  const message = error.message || ''
  for (const [motif, traduction] of PAR_TEXTE) {
    if (motif.test(message)) return traduction
  }
  return 'Une erreur est survenue. Réessayez dans quelques instants.'
}
