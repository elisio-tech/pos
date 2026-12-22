import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Flame,
  TrendingUp,
} from 'lucide-react';
import type {
  CylinderStock,
  ExpenseRecord,
  OrderRecord,
  ProductItem,
  StoreSettings,
} from '../types/pos';
import { computeFinancials, formatMoney } from '../utils/format';

interface LoginViewProps {
  settings: StoreSettings;
  orders: OrderRecord[];
  products: ProductItem[];
  expenses: ExpenseRecord[];
  cylinderStock: CylinderStock[];
  onLoginSuccess: (payload: {
    name: string;
    email: string;
    remember: boolean;
  }) => void;
  onNotify: (message: string, variant?: 'success' | 'info' | 'warning') => void;
}

type AuthMode = 'login' | 'register' | 'forgot';

function GoogleMark() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function AppleMark() {
  return (
    <svg
      className="w-4 h-4 shrink-0 fill-current"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
    </svg>
  );
}

export function LoginView({
  settings,
  orders,
  products,
  expenses,
  cylinderStock,
  onLoginSuccess,
  onNotify,
}: LoginViewProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(settings.managerEmail || 'hasan@sweetgas.co.ao');
  const [password, setPassword] = useState('sweetgas123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');

  const fin = useMemo(
    () => computeFinancials(orders, products, expenses),
    [orders, products, expenses]
  );

  const stockTotals = useMemo(() => {
    const laranja = cylinderStock.find((c) => c.color === 'laranja')?.full ?? 0;
    const azul = cylinderStock.find((c) => c.color === 'azul')?.full ?? 0;
    const verde = cylinderStock.find((c) => c.color === 'verde')?.full ?? 0;
    const total = Math.max(1, laranja + azul + verde);
    return { laranja, azul, verde, sum: laranja + azul + verde, total };
  }, [cylinderStock]);

  // Semi-circle gauge arc math (total arc length = pi * r = 188.5 for r = 60)
  const gaugeArc = 188.5;
  const laranjaLen = (stockTotals.laranja / stockTotals.total) * gaugeArc;
  const azulLen = (stockTotals.azul / stockTotals.total) * gaugeArc;
  const verdeLen = (stockTotals.verde / stockTotals.total) * gaugeArc;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Introduza um endereço de email válido.');
      return;
    }

    if (mode === 'forgot') {
      onNotify(`Link de recuperação enviado para ${cleanEmail}.`, 'success');
      setMode('login');
      return;
    }

    if (mode === 'register' && !fullName.trim()) {
      setError('Introduza o seu nome completo.');
      return;
    }

    if (password.trim().length < 4) {
      setError('A senha deve ter pelo menos 4 caracteres.');
      return;
    }

    const displayName =
      mode === 'register'
        ? fullName.trim()
        : cleanEmail.toLowerCase() === (settings.managerEmail || '').toLowerCase()
          ? settings.managerName
          : cleanEmail.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());

    onLoginSuccess({
      name: displayName,
      email: cleanEmail,
      remember: rememberMe,
    });
  };

  return (
    <div className="w-full min-h-screen bg-white dark:bg-[#18191D] grid grid-cols-1 lg:grid-cols-2 overflow-hidden">
        {/* Coluna Esquerda: Formulário */}
        <div className="flex flex-col justify-between px-6 sm:px-10 lg:px-14 py-7 sm:py-9">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <span className="sweetco-logo-mark w-8.5 h-8.5 rounded-[10px] inline-flex items-center justify-center shrink-0">
              <Flame className="w-[18px] h-[18px] text-white" strokeWidth={2.2} fill="rgba(255,255,255,0.28)" />
            </span>
            <span className="text-[19px] font-bold tracking-[-0.02em] text-[#171717] dark:text-white">
              {settings.storeName}
            </span>
          </div>

          {/* Bloco central */}
          <div className="w-full max-w-[390px] mx-auto my-10">
            <div className="text-center mb-7">
              <h1 className="text-[28px] sm:text-[31px] font-bold tracking-[-0.03em] text-[#171717] dark:text-white leading-tight">
                {mode === 'login'
                  ? 'Bem-vindo de volta'
                  : mode === 'register'
                    ? 'Criar conta'
                    : 'Recuperar senha'}
              </h1>
              <p className="text-[13.5px] text-[#737373] dark:text-[#A1A1AA] mt-2">
                {mode === 'login'
                  ? 'Introduza o seu email e senha para aceder à sua conta.'
                  : mode === 'register'
                    ? 'Registe um novo operador para gerir a agência de gás.'
                    : 'Informe o seu email para receber instruções de acesso.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="login-fullname"
                    className="block text-[12.5px] font-medium text-[#262626] dark:text-[#E4E4E7] mb-1.5"
                  >
                    Nome completo
                  </label>
                  <input
                    id="login-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      setError('');
                    }}
                    placeholder="Ex.: Hasan Abdullah"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E5E5E5] dark:border-[#34373F] bg-white dark:bg-[#22242A] text-[14px] text-[#171717] dark:text-white placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#F96B28] focus:ring-3 focus:ring-[#F96B28]/15 transition-all"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="login-email"
                  className="block text-[12.5px] font-medium text-[#262626] dark:text-[#E4E4E7] mb-1.5"
                >
                  Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError('');
                  }}
                  placeholder="seuemail@sweetgas.co.ao"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E5E5E5] dark:border-[#34373F] bg-white dark:bg-[#22242A] text-[14px] text-[#171717] dark:text-white placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#F96B28] focus:ring-3 focus:ring-[#F96B28]/15 transition-all"
                />
              </div>

              {mode !== 'forgot' && (
                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-[12.5px] font-medium text-[#262626] dark:text-[#E4E4E7] mb-1.5"
                  >
                    Senha
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setError('');
                      }}
                      placeholder="Introduza a sua senha"
                      className="w-full h-11 pl-3.5 pr-11 rounded-xl border border-[#E5E5E5] dark:border-[#34373F] bg-white dark:bg-[#22242A] text-[14px] text-[#171717] dark:text-white placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#F96B28] focus:ring-3 focus:ring-[#F96B28]/15 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#8C8C8C] hover:text-[#171717] dark:hover:text-white transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                    </button>
                  </div>
                </div>
              )}

              {mode === 'login' && (
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <label className="inline-flex items-center gap-2 text-[13px] text-[#595959] dark:text-[#A1A1AA] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-[#D4D4D8] accent-[#F96B28] cursor-pointer"
                    />
                    <span>Lembrar-me</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError('');
                    }}
                    className="text-[13px] font-medium text-[#EA5512] dark:text-[#FB8B47] hover:underline cursor-pointer"
                  >
                    Esqueceu a senha?
                  </button>
                </div>
              )}

              {error && (
                <p className="text-[12.5px] font-medium text-rose-600 dark:text-rose-400">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="sweetco-cta w-full h-11 rounded-xl text-white text-[14px] font-semibold cursor-pointer mt-1"
              >
                {mode === 'login'
                  ? 'Entrar'
                  : mode === 'register'
                    ? 'Criar conta e entrar'
                    : 'Enviar link de recuperação'}
              </button>

              {mode === 'forgot' && (
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="w-full h-10 rounded-xl border border-[#E5E5E5] dark:border-[#34373F] text-[13px] font-medium text-[#525252] dark:text-[#D4D4D8] inline-flex items-center justify-center gap-1.5 hover:bg-[#FAFAFA] dark:hover:bg-[#23252B] cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Voltar ao login
                </button>
              )}
            </form>

            {mode === 'login' && (
              <>
                <div className="my-6 flex items-center gap-3">
                  <span className="flex-1 h-px bg-[#ECECEC] dark:bg-[#2A2D35]" />
                  <span className="text-[12px] text-[#8C8C8C] whitespace-nowrap">
                    Ou entrar com
                  </span>
                  <span className="flex-1 h-px bg-[#ECECEC] dark:bg-[#2A2D35]" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      onNotify('Login com Google indisponível no modo local.', 'info')
                    }
                    className="h-10.5 rounded-xl border border-[#E5E5E5] dark:border-[#34373F] bg-white dark:bg-[#22242A] text-[13.5px] font-medium text-[#171717] dark:text-white inline-flex items-center justify-center gap-2 hover:bg-[#F9F9F9] dark:hover:bg-[#2A2D35] transition-colors cursor-pointer"
                  >
                    <GoogleMark />
                    Google
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onNotify('Login com Apple indisponível no modo local.', 'info')
                    }
                    className="h-10.5 rounded-xl border border-[#E5E5E5] dark:border-[#34373F] bg-white dark:bg-[#22242A] text-[13.5px] font-medium text-[#171717] dark:text-white inline-flex items-center justify-center gap-2 hover:bg-[#F9F9F9] dark:hover:bg-[#2A2D35] transition-colors cursor-pointer"
                  >
                    <AppleMark />
                    Apple
                  </button>
                </div>
              </>
            )}

            {mode !== 'forgot' && (
              <p className="text-center text-[13px] text-[#737373] dark:text-[#A1A1AA] mt-6">
                {mode === 'login' ? 'Não tem uma conta? ' : 'Já tem uma conta? '}
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === 'login' ? 'register' : 'login');
                    setError('');
                  }}
                  className="font-semibold text-[#EA5512] dark:text-[#FB8B47] hover:underline cursor-pointer"
                >
                  {mode === 'login' ? 'Registar agora' : 'Entrar'}
                </button>
              </p>
            )}
          </div>

          {/* Rodapé */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#8C8C8C]">
            <span>Copyright © 2026 {settings.storeName} Angola.</span>
            <button
              type="button"
              onClick={() =>
                onNotify('Todos os dados desta sessão ficam guardados localmente no navegador.', 'info')
              }
              className="hover:text-[#171717] dark:hover:text-white transition-colors cursor-pointer"
            >
              Política de Privacidade
            </button>
          </div>
        </div>

        {/* Coluna Direita: Painel Laranja SweetGás com Pré-visualização */}
        <div
          className="hidden lg:flex relative flex-col justify-between p-10 xl:p-12 m-4 ml-0 rounded-[20px] overflow-hidden text-white"
          style={{
            background:
              'linear-gradient(155deg, #FB8B47 0%, #F96B28 45%, #E04B0B 100%)',
          }}
        >
          {/* Formas geométricas sutis de fundo */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-20 w-80 h-80 rounded-full border-[36px] border-white/[0.06]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-16 w-96 h-96 rounded-full border-[44px] border-white/[0.05]"
          />

          <div className="relative z-10 max-w-md mt-2">
            <h2 className="text-[31px] xl:text-[35px] font-bold tracking-[-0.03em] leading-[1.15]">
              Gira facilmente a sua agência e operações.
            </h2>
            <p className="text-[14px] text-white/85 mt-3 leading-relaxed">
              Aceda ao painel para controlar pedidos, stock de botijas, entregas, reconciliação e lucro diário em Kwanzas.
            </p>
          </div>

          {/* Pré-visualização real do painel SweetGás */}
          <div className="relative z-10 mt-8 mb-2">
            <div className="rounded-2xl bg-white text-[#171717] shadow-[0_24px_60px_-15px_rgba(120,32,0,0.42)] p-4 w-[92%]">
              {/* Top mini cards */}
              <div className="grid grid-cols-12 gap-2.5">
                <div
                  className="col-span-4 rounded-xl p-3 text-white flex flex-col justify-between"
                  style={{
                    background: 'linear-gradient(145deg, #FB8B47 0%, #EA5512 100%)',
                  }}
                >
                  <p className="text-[10.5px] font-medium text-white/85">Total de Vendas</p>
                  <p className="text-[15.5px] xl:text-[17px] font-bold tabular-nums tracking-[-0.02em] mt-1.5 leading-tight">
                    {formatMoney(fin.totalRevenue, settings.currencySymbol)}
                  </p>
                  <span className="mt-2 inline-flex w-fit items-center gap-1 rounded bg-white/20 px-1.5 py-0.5 text-[9.5px] font-semibold tabular-nums">
                    ↑ {orders.length} pedidos
                  </span>
                </div>

                <div className="col-span-4 rounded-xl border border-[#EFEFEF] bg-[#FAFAFA] p-3 flex flex-col justify-between">
                  <p className="text-[10.5px] font-medium text-[#737373]">Lucro Líquido</p>
                  <p className="text-[15px] font-bold tabular-nums text-[#171717] mt-1">
                    {formatMoney(fin.netProfit, settings.currencySymbol)}
                  </p>
                  <svg viewBox="0 0 120 30" className="w-full h-7 mt-1" aria-hidden="true">
                    <path
                      d="M2,24 C18,22 24,12 40,15 C56,18 68,6 84,11 C98,15 106,4 118,5"
                      fill="none"
                      stroke="#F96B28"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                <div className="col-span-4 rounded-xl border border-[#EFEFEF] bg-[#FAFAFA] p-3 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <p className="text-[10.5px] font-medium text-[#737373]">Margem</p>
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                  </div>
                  <p className="text-[15px] font-bold tabular-nums text-emerald-600">
                    {fin.grossMarginPct.toFixed(1)}%
                  </p>
                  <div className="flex items-end gap-1 h-7 mt-1">
                    {[38, 62, 48, 82, 65, 92].map((h, i) => (
                      <span
                        key={i}
                        className="flex-1 rounded-t bg-[#F96B28]/25"
                        style={{
                          height: `${h}%`,
                          backgroundColor: i === 5 ? '#F96B28' : undefined,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Mini tabela de pedidos */}
              <div className="mt-3 rounded-xl border border-[#EFEFEF] overflow-hidden">
                <div className="px-3 py-2 bg-[#FAFAFA] border-b border-[#EFEFEF] flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#171717]">
                    Pedidos Recentes
                  </span>
                  <span className="text-[10px] text-[#8C8C8C]">Hoje</span>
                </div>
                <div className="divide-y divide-[#F4F4F4] text-[10.5px]">
                  {orders.slice(0, 3).map((ord) => (
                    <div
                      key={ord.id}
                      className="px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <span className="font-mono text-[#737373] tabular-nums shrink-0">
                        #{ord.orderNumber}
                      </span>
                      <span className="font-medium text-[#171717] truncate flex-1">
                        {ord.customerName}
                      </span>
                      <span className="tabular-nums font-semibold text-[#171717] shrink-0">
                        {formatMoney(ord.grandTotal, settings.currencySymbol)}
                      </span>
                      <span
                        className={`text-[9.5px] font-semibold shrink-0 w-14 text-right ${
                          ord.status === 'Pago'
                            ? 'text-emerald-600'
                            : ord.status === 'Em Rota'
                              ? 'text-sky-600'
                              : 'text-amber-600'
                        }`}
                      >
                        {ord.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Card flutuante de Stock das 3 botijas (estilo gauge do exemplo) */}
            <div className="absolute -right-2 -top-6 w-[188px] rounded-2xl bg-white text-[#171717] shadow-[0_22px_50px_-14px_rgba(0,0,0,0.28)] border border-black/[0.04] p-3.5">
              <p className="text-[11px] font-semibold text-[#171717]">Stock de Botijas</p>
              <p className="text-[9.5px] text-[#8C8C8C]">Cheias disponíveis</p>

              <div className="relative mt-2 flex items-center justify-center">
                <svg viewBox="0 0 150 90" className="w-[144px] h-[82px]" aria-hidden="true">
                  <path
                    d="M 15 75 A 60 60 0 0 1 135 75"
                    fill="none"
                    stroke="#F1F1F1"
                    strokeWidth="16"
                    strokeLinecap="round"
                  />
                  {/* Laranja */}
                  <path
                    d="M 15 75 A 60 60 0 0 1 135 75"
                    fill="none"
                    stroke="#F96B28"
                    strokeWidth="16"
                    strokeDasharray={`${laranjaLen} ${gaugeArc}`}
                    strokeDashoffset={0}
                  />
                  {/* Azul */}
                  <path
                    d="M 15 75 A 60 60 0 0 1 135 75"
                    fill="none"
                    stroke="#2563EB"
                    strokeWidth="16"
                    strokeDasharray={`${azulLen} ${gaugeArc}`}
                    strokeDashoffset={-laranjaLen}
                  />
                  {/* Verde */}
                  <path
                    d="M 15 75 A 60 60 0 0 1 135 75"
                    fill="none"
                    stroke="#059669"
                    strokeWidth="16"
                    strokeDasharray={`${verdeLen} ${gaugeArc}`}
                    strokeDashoffset={-(laranjaLen + azulLen)}
                  />
                </svg>
                <div className="absolute bottom-1 text-center">
                  <p className="text-[9px] text-[#8C8C8C] leading-none">Total</p>
                  <p className="text-[16px] font-bold tabular-nums text-[#171717] leading-tight mt-0.5">
                    {stockTotals.sum} Unid.
                  </p>
                </div>
              </div>

              <div className="mt-2 space-y-1 text-[10.5px]">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[#525252]">
                    <span className="w-2 h-2 rounded-full bg-[#F96B28]" />
                    Laranja
                  </span>
                  <span className="font-semibold tabular-nums">{stockTotals.laranja}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[#525252]">
                    <span className="w-2 h-2 rounded-full bg-[#2563EB]" />
                    Azul
                  </span>
                  <span className="font-semibold tabular-nums">{stockTotals.azul}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[#525252]">
                    <span className="w-2 h-2 rounded-full bg-[#059669]" />
                    Verde
                  </span>
                  <span className="font-semibold tabular-nums">{stockTotals.verde}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
  );
}
