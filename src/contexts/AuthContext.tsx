import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { neon } from '@/lib/neon'

export interface AuthUser {
  id: string
  email: string
  nome: string
}

interface AuthContextValue {
  user: AuthUser | null
  loading: boolean
  authError: string | null
  clearError: () => void
  signIn: (email: string, password: string) => Promise<boolean>
  signUp: (nome: string, email: string, password: string) => Promise<boolean>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function formatAuthError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err)
  if (
    msg.includes('INVALID_ORIGIN') ||
    msg.includes('403') ||
    msg.toLowerCase().includes('origin')
  ) {
    return 'Origem não autorizada (INVALID_ORIGIN). Cadastre o domínio atual nos Trusted Domains do Neon Auth.'
  }
  if (
    msg.toLowerCase().includes('invalid') ||
    msg.toLowerCase().includes('credentials') ||
    msg.toLowerCase().includes('password')
  ) {
    return 'Email ou senha incorretos. Verifique seus dados e tente novamente.'
  }
  if (msg.toLowerCase().includes('already exists') || msg.toLowerCase().includes('already')) {
    return 'Este email já possui uma conta ativada. Faça login.'
  }
  return msg || 'Não foi possível autenticar. Tente novamente.'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState<string | null>(null)

  const clearError = useCallback(() => setAuthError(null), [])

  const validateAndSyncUser = useCallback(
    async (rawUser: { id: string; email: string; name?: string | null }): Promise<AuthUser | null> => {
      const normalizedEmail = rawUser.email.trim().toLowerCase()

      const { data: allowed, error: allowedError } = await neon
        .from('usuarios_autorizados')
        .select('email, nome')
        .eq('email', normalizedEmail)
        .maybeSingle()

      if (allowedError || !allowed) {
        await neon.auth.signOut().catch(() => {})
        setAuthError('Acesso restrito. Este aplicativo é exclusivo para usuários autorizados.')
        setUser(null)
        return null
      }

      const displayName = rawUser.name?.trim() || allowed.nome || normalizedEmail.split('@')[0]

      await neon
        .from('usuarios')
        .upsert(
          {
            id: rawUser.id,
            nome: displayName,
            email: normalizedEmail,
          },
          { onConflict: 'id' },
        )

      const authUser: AuthUser = {
        id: rawUser.id,
        email: normalizedEmail,
        nome: displayName,
      }
      setUser(authUser)
      return authUser
    },
    [],
  )

  useEffect(() => {
    let active = true
    async function restoreSession() {
      try {
        const res = await neon.auth.getSession()
        const sessionUser = res?.data?.user
        if (active && sessionUser?.id && sessionUser?.email) {
          await validateAndSyncUser(sessionUser)
        }
      } catch {
        // Sessão ausente ou expirada
      } finally {
        if (active) setLoading(false)
      }
    }
    restoreSession()
    return () => {
      active = false
    }
  }, [validateAndSyncUser])

  const signIn = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      setAuthError(null)
      try {
        const res = await neon.auth.signIn.email({
          email: email.trim().toLowerCase(),
          password,
        })
        if (res?.error) {
          setAuthError(formatAuthError(res.error.message || res.error))
          return false
        }
        const sessionUser = res?.data?.user
        if (!sessionUser?.id || !sessionUser?.email) {
          setAuthError('Não foi possível iniciar a sessão.')
          return false
        }
        const synced = await validateAndSyncUser(sessionUser)
        return Boolean(synced)
      } catch (err) {
        setAuthError(formatAuthError(err))
        return false
      }
    },
    [validateAndSyncUser],
  )

  const signUp = useCallback(
    async (nome: string, email: string, password: string): Promise<boolean> => {
      setAuthError(null)
      const normalizedEmail = email.trim().toLowerCase()
      try {
        const res = await neon.auth.signUp.email({
          email: normalizedEmail,
          password,
          name: nome.trim(),
        })
        if (res?.error) {
          setAuthError(formatAuthError(res.error.message || res.error))
          return false
        }
        const sessionUser = res?.data?.user
        if (!sessionUser?.id || !sessionUser?.email) {
          setAuthError('Conta criada, mas não foi possível iniciar sessão automática.')
          return false
        }
        const synced = await validateAndSyncUser({
          ...sessionUser,
          name: nome.trim() || sessionUser.name,
        })
        return Boolean(synced)
      } catch (err) {
        setAuthError(formatAuthError(err))
        return false
      }
    },
    [validateAndSyncUser],
  )

  const signOut = useCallback(async () => {
    await neon.auth.signOut().catch(() => {})
    setUser(null)
    setAuthError(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{ user, loading, authError, clearError, signIn, signUp, signOut }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider')
  return ctx
}
