import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [utilisateur, setUtilisateur] = useState(null)
  const [profil, setProfil] = useState(null)
  const [chargement, setChargement] = useState(true)
  const navigate = useNavigate()
  // Mémorise qu'un compte suspendu vient d'être détecté (la déconnexion peut précéder la fin de seConnecter)
  const banniDetecte = useRef(false)

  async function chargerProfil(userId) {
    try {
      const { data } = await supabase
        .from('profils')
        .select('*')
        .eq('id', userId)
        .single()
      if (data?.banni) {
        banniDetecte.current = true
        await supabase.auth.signOut()
        setProfil(null)
        // On explique pourquoi sur la page de connexion
        navigate('/connexion', { replace: true, state: { banni: true } })
        return
      }
      banniDetecte.current = false
      setProfil(data)
    } catch {
      setProfil(null)
    }
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setUtilisateur(session?.user ?? null)
      if (session?.user) {
        await chargerProfil(session.user.id)
      }
      setChargement(false)
    })

    // Pas d'appel Supabase « attendu » directement dans ce rappel (risque de blocage, cf. doc Supabase) :
    // le profil est chargé juste après, via setTimeout
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      // Lien "mot de passe oublié" : quelle que soit la page d'arrivée,
      // on envoie l'utilisateur vers le formulaire de nouveau mot de passe.
      if (event === 'PASSWORD_RECOVERY') {
        navigate('/reinitialiser-mot-de-passe', { replace: true })
      }
      setUtilisateur(session?.user ?? null)
      if (!session?.user) { setProfil(null); return }
      // Le simple renouvellement automatique de la session (toutes les heures) ne recharge pas le profil
      if (event === 'TOKEN_REFRESHED') return
      setTimeout(() => chargerProfil(session.user.id), 0)
    })

    return () => subscription.unsubscribe()
    // Abonnement unique au démarrage : `navigate` change à chaque changement de page,
    // l'ajouter relancerait l'abonnement (et le rechargement du profil) à chaque navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function seConnecter(email, motDePasse) {
    banniDetecte.current = false
    const { data, error } = await supabase.auth.signInWithPassword({ email, password: motDePasse })
    if (error) return { error }
    // Compte suspendu par l'admin : on refuse la connexion avec un message clair
    const { data: p } = await supabase.from('profils').select('banni').eq('id', data.user.id).maybeSingle()
    if (p?.banni || banniDetecte.current) {
      await supabase.auth.signOut()
      return { error: { banni: true } }
    }
    return { error: null }
  }

  async function sInscrire(email, motDePasse, infos) {
    // Les infos (nom, adresse…) voyagent avec le compte : le trigger handle_new_user
    // les recopie dans `profils`, même si l'utilisateur n'est pas encore connecté.
    const { data, error } = await supabase.auth.signUp({
      email,
      password: motDePasse,
      options: { data: infos },
    })
    // Si une session est déjà ouverte, on complète aussi directement le profil
    if (!error && data.session) {
      await supabase.from('profils').update(infos).eq('id', data.user.id)
    }
    // `aConfirmer` : compte créé mais pas encore connecté (email de confirmation à valider)
    return { error, aConfirmer: !error && !data.session }
  }

  // Après une modification du profil (page Mon profil) : met à jour la copie gardée en mémoire
  async function rechargerProfil() {
    if (utilisateur?.id) await chargerProfil(utilisateur.id)
  }

  async function seDeconnecter() {
    await supabase.auth.signOut()
  }

  return (
    <AuthContext.Provider value={{ utilisateur, profil, chargement, seConnecter, sInscrire, seDeconnecter, rechargerProfil }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}