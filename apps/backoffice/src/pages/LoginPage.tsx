import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'
import { useAuth } from '../lib/auth-context'

const DEMO = [
  { label: 'Đối tác (Terracotta)', email: 'partner@vivu.test' },
  { label: 'Admin', email: 'admin@vivu.test' },
]

/** Figma E01 · Đăng nhập đối tác. One login for both apps; the role decides where you land. */
export function LoginPage() {
  const { role, login } = useAuth()
  const [email, setEmail] = useState(DEMO[0].email)
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  if (role) return <Navigate to={role === 'ADMIN' ? '/admin' : '/extranet'} replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setPending(true)
    setError(await login(email, password))
    setPending(false)
  }

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <div className="hidden flex-col justify-between bg-brand-strong p-12 text-white md:flex">
        <div className="text-2xl font-extrabold">vivu · Back office</div>
        <div>
          <h1 className="text-4xl font-extrabold leading-tight">Quản lý phòng, giá và đơn đặt trên một màn hình</h1>
          <p className="mt-3 text-white/80">Dành cho khách sạn, nhà xe đối tác và đội vận hành Vivu.</p>
        </div>
        <p className="text-sm text-white/60">4.200+ đối tác · đối soát hằng tuần</p>
      </div>
      <div className="flex items-center justify-center p-8">
        <form onSubmit={submit} className="flex w-full max-w-sm flex-col gap-4">
          <h2 className="text-2xl font-bold">Đăng nhập</h2>
          <div className="flex gap-2">
            {DEMO.map((d) => (
              <button
                type="button"
                key={d.email}
                onClick={() => setEmail(d.email)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${email === d.email ? 'border-brand bg-brand-subtle text-ink-brand' : 'border-line'}`}
              >
                {d.label}
              </button>
            ))}
          </div>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Email
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required className="rounded-control border border-line px-4 py-3 outline-none focus:border-brand" />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Mật khẩu
            <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required className="rounded-control border border-line px-4 py-3 outline-none focus:border-brand" />
          </label>
          <p className="text-xs text-ink-tertiary">Mật khẩu tài khoản demo: Vivu@2026</p>
          {error && <p role="alert" className="rounded-control bg-danger-subtle px-4 py-3 text-sm text-ink-danger">{error}</p>}
          <button disabled={pending} className="rounded-control bg-brand py-3 font-semibold text-white hover:bg-brand-strong disabled:opacity-60">
            {pending ? 'Đang đăng nhập…' : 'Đăng nhập'}
          </button>
        </form>
      </div>
    </div>
  )
}
