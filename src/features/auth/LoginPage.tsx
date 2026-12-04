import { useMutation } from '@tanstack/react-query'
import { Loader2Icon, LogInIcon, WalletIcon } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { isApiError, problemDetailText } from '@/lib/problem-details'
import {
  emitirTokenDev,
  entrarComSenha,
  type RequisicaoLogin,
  type RequisicaoToken,
} from '@/features/auth/api'
import { useAuth } from '@/features/auth/AuthProvider'

/** Rota interna segura: nunca redireciona para fora da aplicação. */
function destinoSeguro(redirect: string | null): string {
  if (!redirect || !redirect.startsWith('/') || redirect.startsWith('//')) {
    return '/'
  }

  return redirect
}

function textoDaFalha(erro: unknown): string {
  return isApiError(erro) ? problemDetailText(erro) : 'Falha ao falar com a API.'
}

export function LoginPage() {
  const { status, entrar } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [tokenManual, setTokenManual] = useState('')
  const destino = destinoSeguro(searchParams.get('redirect'))
  const credenciaisPreenchidas = email.trim() !== '' && senha !== ''

  const login = useMutation({
    mutationFn: (requisicao: RequisicaoLogin) => entrarComSenha(requisicao),
    onSuccess: (resposta) => {
      entrar(resposta.accessToken)
      navigate(destino, { replace: true })
    },
  })

  const devToken = useMutation({
    mutationFn: (requisicao: RequisicaoToken) => emitirTokenDev(requisicao),
    onSuccess: (resposta) => {
      entrar(resposta.accessToken)
      navigate(destino, { replace: true })
    },
  })

  if (status === 'autenticado') {
    return <Navigate to={destino} replace />
  }

  function aoEntrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!credenciaisPreenchidas) {
      return
    }

    login.mutate({ email: email.trim(), password: senha })
  }

  function aoSubmeterToken(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const token = tokenManual.trim()
    if (token.length === 0) {
      return
    }

    entrar(token)
    navigate(destino, { replace: true })
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-md space-y-4">
        <header className="flex items-center gap-3">
          <WalletIcon aria-hidden="true" className="size-7" />
          <div>
            <h1 className="text-xl font-semibold tracking-tight">MetaGoal.Finance</h1>
            <p className="text-sm text-muted-foreground">Painel financeiro pessoal orientado a faturas.</p>
          </div>
        </header>

        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Entrar</h2>
            </CardTitle>
            <CardDescription>
              Entre com suas credenciais para acessar o painel. A sessão é mantida por cookie seguro
              até você sair.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form className="space-y-3" onSubmit={aoEntrar}>
              <div className="space-y-2">
                <Label htmlFor="login-email">E-mail</Label>
                <Input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(evento) => setEmail(evento.target.value)}
                  autoComplete="username"
                  required
                  spellCheck={false}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="login-senha">Senha</Label>
                <Input
                  id="login-senha"
                  type="password"
                  value={senha}
                  onChange={(evento) => setSenha(evento.target.value)}
                  autoComplete="current-password"
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={login.isPending || !credenciaisPreenchidas}>
                {login.isPending ? (
                  <Loader2Icon aria-hidden="true" className="animate-spin" />
                ) : (
                  <LogInIcon aria-hidden="true" />
                )}
                Entrar
              </Button>
            </form>

            {login.isError ? (
              <Alert variant="destructive">
                <AlertTitle>Não foi possível entrar</AlertTitle>
                <AlertDescription>{textoDaFalha(login.error)}</AlertDescription>
              </Alert>
            ) : null}

            {import.meta.env.DEV ? (
              <>
                <Separator />
                <div className="space-y-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    disabled={devToken.isPending}
                    onClick={() => devToken.mutate({ usuarioId: null, email: null, nome: null })}
                  >
                    {devToken.isPending ? (
                      <Loader2Icon aria-hidden="true" className="animate-spin" />
                    ) : (
                      <LogInIcon aria-hidden="true" />
                    )}
                    Entrar com token de desenvolvimento
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    Atalho local (`POST /api/auth/dev-token`), disponível apenas com a API em
                    `Development`.
                  </p>
                </div>

                {devToken.isError ? (
                  <Alert variant="destructive">
                    <AlertTitle>Não foi possível entrar</AlertTitle>
                    <AlertDescription>{textoDaFalha(devToken.error)}</AlertDescription>
                  </Alert>
                ) : null}

                <form className="space-y-2" onSubmit={aoSubmeterToken}>
                  <Label htmlFor="token-manual">Usar um token existente</Label>
                  <Textarea
                    id="token-manual"
                    value={tokenManual}
                    onChange={(evento) => setTokenManual(evento.target.value)}
                    placeholder="Cole aqui o JWT emitido pelo provedor de identidade"
                    autoComplete="off"
                    spellCheck={false}
                    rows={3}
                  />
                  <Button type="submit" variant="outline" className="w-full" disabled={tokenManual.trim() === ''}>
                    Entrar com este token
                  </Button>
                </form>
              </>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
