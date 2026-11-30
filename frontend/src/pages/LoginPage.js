import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authAPI } from "../utils/api";
import { useAuth } from "../context/AuthContext";

const FEATURES = [
  {
    icon: "dashboard",
    title: "Dashboard Inteligente",
    desc: "Métricas e KPIs em tempo real",
  },
  {
    icon: "groups",
    title: "Gestão de Equipes",
    desc: "Colaboração eficiente entre membros",
  },
  {
    icon: "task_alt",
    title: "Tarefas & Projetos",
    desc: "Organize e acompanhe entregas",
  },
  {
    icon: "trending_up",
    title: "Produtividade",
    desc: "Relatórios detalhados por papel",
  },
  {
    icon: "schedule",
    title: "Prazos & Prioridades",
    desc: "Controle de tempo e entregáveis",
  },
  {
    icon: "forum",
    title: "Chat & Notificações",
    desc: "Comunicação integrada em tempo real",
  },
];

const DEMO_USERS = [
  { label: "Admin Plataforma", email: "admin@taskflow.com", color: "var(--accent-red)" },
  { label: "Admin Empresa", email: "carlos@empresa.com", color: "var(--accent-amber)" },
  { label: "Gestora de Área", email: "ana@empresa.com", color: "var(--accent-purple)" },
  { label: "Gerente Projeto", email: "bruno@empresa.com", color: "var(--accent-blue)" },
  { label: "Funcionária", email: "lucia@empresa.com", color: "var(--accent-green)" },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPass, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoad] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoad(true);
    try {
      await login(form.email, form.password);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Credenciais inválidas");
    } finally {
      setLoad(false);
    }
  };

  return (
    <div className="login-page" style={css.page}>
      {/* ══ LEFT ══════════════════════════════════════════════════════════ */}
      <div className="login-panel login-panel-left" style={css.left}>
        <div style={css.leftGlow} />

        <div style={css.leftContent}>
          <div style={css.logo}>
            <div style={css.logoBox}>
              <img
                src="/logo-gip.png"
                alt="GIP"
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
            </div>
            <span style={css.logoText}>GIP</span>
          </div>

          <h1 style={css.headline}>
            Transforme a<br />
            <span style={{ color: "var(--accent-blue)" }}>gestão</span> da
            <br />
            sua equipe
          </h1>

          <p style={css.desc}>
            Centralize projetos, acompanhe entregas em tempo real no Kanban e
            conecte sua equipe em um único ambiente. O GIP une organização de
            tarefas, indicadores de desempenho e comunicação integrada para
            transformar planejamento em resultados reais.
          </p>
        </div>
      </div>

      {/* ══ RIGHT ═════════════════════════════════════════════════════════ */}
      <div className="login-panel login-panel-right" style={css.right}>
        <div className="login-card" style={css.card}>
          {/* Icon */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              marginBottom: 16,
            }}
          >
            <div style={css.cardIcon}>
              <span className="material-symbols-outlined" style={{ fontSize: 24 }}>
                {mode === "login" ? "login" : mode === "forgot" ? "lock_reset" : "person_add"}
              </span>
            </div>
          </div>

          <h2 style={css.cardTitle}>
            {mode === "login" ? "Bem-vindo" : mode === "forgot" ? "Recuperar senha" : "Criar Conta"}
          </h2>
          <p style={css.cardSub}>
            {mode === "login"
              ? "Entre na sua conta para continuar"
              : mode === "forgot" ? "Informe seu e-mail para recuperar o acesso" : "Junte-se ao GIP hoje"}
          </p>

          {/* Tabs */}
          <div style={css.tabs}>
            {[
              ["login", "Entrar"],
              ["register", "Cadastrar"],
            ].map(([m, l]) => (
              <button
                key={m}
                style={{ ...css.tab, ...(mode === m ? css.tabOn : {}) }}
                onClick={() => {
                  setMode(m);
                  setError("");
                }}
              >
                {l}
              </button>
            ))}
          </div>

          {error && (
            <div style={css.errBox}>
              <span className="material-symbols-outlined" style={{ fontSize: 16, verticalAlign: "middle", marginRight: 6 }}>error</span>
              {error}
            </div>
          )}

          {mode === "login" ? (
            <>
              <form onSubmit={handleLogin}>
                <div style={css.fieldGroup}>
                  <label style={css.label}>Email ou CPF</label>
                  <div style={css.inputWrap}>
                    <span className="material-symbols-outlined" style={css.inputIcon}>mail</span>
                    <input
                      style={css.input}
                      type="text"
                      placeholder="seu@email.com ou CPF"
                      value={form.email}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, email: e.target.value }))
                      }
                      required
                    />
                  </div>
                </div>

                <div style={css.fieldGroup}>
                  <label style={css.label}>Senha</label>
                  <div style={css.inputWrap}>
                    <span className="material-symbols-outlined" style={css.inputIcon}>
                      lock
                    </span>
                    <input
                      style={css.input}
                      type={showPass ? "text" : "password"}
                      placeholder="••••••••"
                      value={form.password}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, password: e.target.value }))
                      }
                      required
                    />
                    <button
                      type="button"
                      style={css.eyeBtn}
                      onClick={() => setShow((v) => !v)}
                      aria-label={showPass ? "Ocultar senha" : "Mostrar senha"}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                        {showPass ? "visibility_off" : "visibility"}
                      </span>
                    </button>
                  </div>
                </div>

                <div style={css.remRow}>
                  <label style={css.remLabel}>
                    <input type="checkbox" style={{ marginRight: 6 }} />
                    Lembrar de mim
                  </label>
                  <button type="button" style={{ ...css.forgot, background: "none", border: "none", padding: 0 }} onClick={() => setMode("forgot")}>Esqueceu a senha?</button>
                </div>

                <button style={css.submitBtn} type="submit" disabled={loading}>
                  {loading ? "Entrando..." : "Entrar"}
                </button>
              </form>

              {/* Demo */}
              <div style={css.demo}>
                <div style={css.demoHead}>
                  <span className="material-symbols-outlined" style={{ fontSize: 14, verticalAlign: "middle", marginRight: 5, color: "var(--accent-blue)" }}>bolt</span>
                  Acesso rápido — demo
                </div>
                {DEMO_USERS.map((u) => (
                  <button
                    key={u.email}
                    onClick={() => setForm({ email: u.email, password: '123456' })}
                    style={css.demoBtn}
                  >
                    <span style={{ ...css.demoDot, background: u.color }} />
                    <span style={css.demoRole}>{u.label}</span>
                    <span style={css.demoEmail}>{u.email}</span>
                  </button>
                ))}
                <div style={css.demoNote}>Senha: 123456 para todos</div>
              </div>
            </>
          ) : mode === "forgot" ? (
            <ForgotPassword onBack={() => setMode("login")} />
          ) : (
            <RegisterForm
              onSuccess={() => navigate("/dashboard")}
              onBack={() => setMode("login")}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function ForgotPassword({ onBack }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const handle = async (e) => {
    e.preventDefault(); setErr(''); setMsg(''); setLoading(true);
    try {
      const { data } = await authAPI.forgotPassword({ email });
      setMsg(data.message);
    } catch (e) { setErr(e.response?.data?.message || 'Não foi possível solicitar a recuperação. Tente novamente.'); }
    setLoading(false);
  };

  return (
    <div>
      {err && (
        <div style={css.errBox}>
          <span className="material-symbols-outlined" style={{ fontSize: 16, verticalAlign: "middle", marginRight: 6 }}>error</span>
          {err}
        </div>
      )}
      {msg && <div style={{ background: 'var(--status-blue-bg)', color: 'var(--text-primary)', padding: 8, borderRadius: 6 }}>{msg}</div>}
      <form onSubmit={handle} style={{ marginTop: 12 }}>
        <div style={css.fieldGroup}>
          <label style={css.label}>Email</label>
          <div style={css.inputWrap}>
            <span className="material-symbols-outlined" style={css.inputIcon}>mail</span>
            <input style={css.input} type="email" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn" type="button" onClick={onBack}>Voltar</button>
          <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? 'Enviando...' : 'Enviar link'}</button>
        </div>
      </form>
    </div>
  );
}

function RegisterForm({ onSuccess, onBack }) {
  const { register } = useAuth();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    cpf: "",
    department: "Geral",
  });
  const [showPass, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoad] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      setError("As senhas não coincidem");
      return;
    }
    setError("");
    setLoad(true);
    try {
      await register(form);
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || "Erro ao criar conta");
    } finally {
      setLoad(false);
    }
  };

  const f = (label, key, type, placeholder, required = true) => (
    <div style={css.fieldGroup} key={key}>
      <label style={css.label}>{label}</label>

      <div style={css.inputWrap}>
        <span className="material-symbols-outlined" style={css.inputIcon}>
          {type === "password"
            ? "lock"
            : type === "email"
              ? "mail"
              : key === "cpf"
                ? "badge"
                : key === "department"
                  ? "work"
                  : "person"}
        </span>

        <input
          style={css.input}
          type={type === "password" ? (showPass ? "text" : "password") : type}
          placeholder={placeholder}
          value={form[key]}
          onChange={(e) =>
            setForm((p) => ({ ...p, [key]: e.target.value }))
          }
          required={required}
        />

        {type === "password" && key === "password" && (
          <button
            type="button"
            style={css.eyeBtn}
            onClick={() => setShow((v) => !v)}
            aria-label={showPass ? "Ocultar senha" : "Mostrar senha"}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
              {showPass ? "visibility_off" : "visibility"}
            </span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <form onSubmit={handleSubmit}>
      {error && (
        <div style={css.errBox}>
          <span className="material-symbols-outlined" style={{ fontSize: 16, verticalAlign: "middle", marginRight: 6 }}>error</span>
          {error}
        </div>
      )}
      {f("Nome completo", "name", "text", "Seu nome")}
      <div className="login-form-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        {f("Email", "email", "email", "seu@email.com")}
        {f("CPF", "cpf", "text", "000.000.000-00", false)}
      </div>
      {f("Departamento", "department", "text", "TI, Design, RH...", false)}
      <div className="login-form-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        {f("Senha", "password", "password", "Mínimo 6 caracteres")}
        {f("Confirmar senha", "confirmPassword", "password", "Repita a senha")}
      </div>
      <button style={css.submitBtn} type="submit" disabled={loading}>
        {loading ? "Criando conta..." : "Criar Conta"}
      </button>
    </form>
  );
}

/* ═══════════════════════════════ STYLES ═══════════════════════════════════ */
const css = {
  page: {
    display: "flex",
    minHeight: "100vh",
    height: "100vh",
    overflow: "hidden",
  },

  /* LEFT */
  left: {
    flex: "1 1 55%",
    backgroundImage:
      "url('https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1600&q=80')",
    backgroundSize: "cover",
    backgroundPosition: "center",
    borderRight: "1px solid var(--sidebar-border)",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "flex-start",
    padding: "60px 8%",
    position: "relative",
    overflow: "hidden",
  },
  leftGlow: {
    position: "absolute",
    inset: 0,
    pointerEvents: "none",
    background: `radial-gradient(ellipse at 15% 20%, rgba(117, 167, 255, 0.16) 0%, transparent 55%),
                 linear-gradient(160deg, rgba(18, 20, 25, 0.88) 0%, rgba(21, 24, 31, 0.74) 50%, rgba(18, 20, 25, 0.93) 100%)`,
  },
  leftContent: {
    width: "100%",
    maxWidth: 620,
    position: "relative",
    zIndex: 1,
  },
  logo: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    marginBottom: 44,
  },
  logoBox: {
    width: 46,
    height: 46,
    background: "#191e29",
    border: "1px solid var(--border)",
    borderRadius: 12,
    overflow: "hidden",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "var(--shadow-sm)",
  },
  logoText: {
    fontSize: 22,
    fontWeight: 800,
    color: "var(--sidebar-heading)",
    letterSpacing: "-0.02em",
  },

  headline: {
    fontSize: "clamp(38px, 4vw, 58px)",
    fontWeight: 800,
    lineHeight: 1.15,
    color: "var(--sidebar-heading)",
    letterSpacing: "-0.03em",
    marginBottom: 24,
  },
  desc: {
    fontSize: 18.5,
    color: "var(--sidebar-text)",
    lineHeight: 1.65,
    marginBottom: 0,
    maxWidth: 540,
  },

  features: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
    gap: "32px 24px",
    marginBottom: 32,
  },
  feat: { display: "flex", alignItems: "flex-start", gap: 16 },
  featIcon: {
    color: "var(--accent-blue)",
    width: 44,
    height: 44,
    flexShrink: 0,
    background: "rgba(28, 31, 38, 0.75)",
    backdropFilter: "blur(6px)",
    border: "1px solid var(--border)",
    borderRadius: 12,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 18,
  },
  featTitle: {
    fontSize: 15,
    fontWeight: 700,
    color: "var(--text-primary)",
    marginBottom: 2,
  },
  featDesc: { fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.45 },

  stats: { display: "flex", gap: 32, position: "relative", zIndex: 1 },
  stat: {},
  statVal: {
    fontSize: 26,
    fontWeight: 800,
    color: "var(--text-primary)",
    letterSpacing: "-0.02em",
  },
  statLabel: { fontSize: 11.5, color: "var(--text-secondary)", marginTop: 2 },

  /* RIGHT */
  right: {
    flex: "0 0 45%",
    background: "var(--canvas)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "28px 36px",
    overflowY: "auto",
  },
  card: { width: "100%", maxWidth: 400 },

  cardIcon: {
    width: 54,
    height: 54,
    background: "var(--avatar-gradient)",
    borderRadius: 14,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 22,
    color: "#fff",
    boxShadow: "var(--shadow-sm)",
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: 800,
    color: "var(--text-primary)",
    textAlign: "center",
    letterSpacing: "-0.02em",
    marginBottom: 4,
  },
  cardSub: {
    fontSize: 13,
    color: "var(--text-muted)",
    textAlign: "center",
    marginBottom: 18,
  },

  tabs: {
    display: "flex",
    background: "var(--bg-input)",
    border: "1px solid var(--border)",
    borderRadius: 10,
    padding: 4,
    gap: 4,
    marginBottom: 18,
  },
  tab: {
    flex: 1,
    padding: "8px 10px",
    borderRadius: 7,
    border: "none",
    background: "transparent",
    color: "var(--text-muted)",
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
    transition: "all 0.18s",
  },
  tabOn: {
    background: "var(--bg-card)",
    color: "var(--text-primary)",
    boxShadow: "var(--shadow-sm)",
  },

  errBox: {
    background: "var(--status-red-bg)",
    border: "1px solid var(--border)",
    borderRadius: 8,
    padding: "9px 13px",
    fontSize: 13,
    color: "var(--accent-red)",
    marginBottom: 14,
  },

  fieldGroup: { marginBottom: 12 },
  label: {
    display: "block",
    fontSize: 13,
    fontWeight: 600,
    color: "var(--text-secondary)",
    marginBottom: 5,
  },
  inputWrap: { position: "relative" },
  inputIcon: {
    position: "absolute",
    left: 12,
    top: "50%",
    transform: "translateY(-50%)",
    fontSize: 18,
    color: "var(--text-muted)",
    pointerEvents: "none",
  },
  input: {
    width: "100%",
    background: "var(--bg-input)",
    border: "1px solid var(--border)",
    borderRadius: 9,
    padding: "10px 38px 10px 36px",
    color: "var(--text-primary)",
    fontSize: 14,
    outline: "none",
    transition: "border-color 0.2s",
    fontFamily: "inherit",
  },
  eyeBtn: {
    position: "absolute",
    right: 10,
    top: "50%",
    transform: "translateY(-50%)",
    background: "none",
    border: "none",
    fontSize: 14,
    cursor: "pointer",
    padding: 4,
    color: "var(--text-muted)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  remRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    marginTop: 2,
  },
  remLabel: {
    display: "flex",
    alignItems: "center",
    fontSize: 13,
    color: "var(--text-muted)",
    cursor: "pointer",
  },
  forgot: {
    fontSize: 13,
    color: "var(--accent-blue)",
    fontWeight: 600,
    cursor: "pointer",
  },

  submitBtn: {
    width: "100%",
    padding: "11px",
    background: "var(--button-primary)",
    border: "none",
    borderRadius: 9,
    color: "#fff",
    fontSize: 14,
    fontWeight: 700,
    cursor: "pointer",
    transition: "opacity 0.2s",
    boxShadow: "0 3px 10px rgba(40,100,219,0.18)",
    marginBottom: 12,
    fontFamily: "inherit",
  },

  switchLine: {
    textAlign: "center",
    fontSize: 13,
    color: "var(--text-muted)",
    marginBottom: 4,
  },
  switchLink: { color: "var(--accent-blue)", fontWeight: 600, cursor: "pointer" },

  demo: {
    marginTop: 16,
    padding: "12px 14px",
    background: "var(--bg-card)",
    border: "1px solid var(--border)",
    borderRadius: 10,
  },
  demoHead: {
    fontSize: 10.5,
    fontWeight: 700,
    color: "var(--text-muted)",
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: "0.06em",
  },
  demoBtn: {
    width: "100%",
    display: "flex",
    alignItems: "center",
    gap: 8,
    background: "none",
    border: "none",
    borderRadius: 6,
    padding: "4px 4px",
    cursor: "pointer",
    transition: "background 0.15s",
    textAlign: "left",
    fontFamily: "inherit",
  },
  demoDot: { width: 7, height: 7, borderRadius: "50%", flexShrink: 0 },
  demoRole: { fontSize: 11.5, color: "var(--text-muted)", width: 110, flexShrink: 0 },
  demoEmail: { fontSize: 11.5, color: "var(--accent-blue)", fontWeight: 500 },
  demoNote: { fontSize: 10.5, color: "var(--text-muted)", marginTop: 7 },
};
