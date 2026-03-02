import React, { useState } from "react";
import { useNavigate } from "react-router";
import { CalendarDays, Mail, Lock, ArrowRight, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../../../lib/supabase";
import doctorHero from "../../../assets/doctor-hero.png";

export function LoginPage() {
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isRegister) {
        // Sign up
        const redirectUrl = import.meta.env.VITE_APP_URL || window.location.origin;

        const { data: authData, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${redirectUrl}/dashboard`,
          }
        });

        if (authError) throw authError;

        // the insert here for completeness if needed but
        // for this phase we focus on the auth.

        if (authData.user) {
          const { error: eventError } = await supabase.from('events').insert([
            {
              user_id: authData.user.id,
              event_type: "user_registered",
            }
          ]);
          if (eventError) {
            console.error("No se pudo registrar evento de usuario:", eventError);
          }
        }

        if (authData.session === null) {
          toast.success("¡Registro exitoso! Revisa tu bandeja de entrada para confirmar tu correo.");
        } else {
          toast.success("Cuenta registrada con éxito. Iniciando sesión...");
          navigate("/dashboard");
        }
      } else {
        // Log in
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;
        toast.success("Sesión iniciada correctamente");
        navigate("/dashboard");
      }
    } catch (error: any) {
      console.error("Auth error:", error);

      if (error.message?.includes("rate limit") || error.message?.includes("rate exceeded") || error.status === 429) {
        toast.error("Has intentado muchas veces. Por favor, espera unos minutos y vuelve a intentarlo.");
      } else {
        toast.error(error.message || "Error al autenticar");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream-50 flex">
      {/* Left side - Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="flex items-center gap-2.5 mb-10">
            <button
              onClick={() => navigate("/")}
              className="flex items-center gap-2.5"
            >
              <div className="w-9 h-9 rounded-xl bg-teal-500 flex items-center justify-center">
                <CalendarDays className="w-5 h-5 text-white" />
              </div>
              <span className="text-teal-800 tracking-tight" style={{ fontSize: "1.15rem", fontWeight: 700 }}>
                Health Hub
              </span>
            </button>
          </div>

          <h1 className="text-teal-800 mb-2" style={{ fontSize: "1.75rem", fontWeight: 700 }}>
            {isRegister ? "Crea tu cuenta" : "Bienvenido de vuelta"}
          </h1>
          <p className="text-muted-foreground mb-8" style={{ fontSize: "0.95rem" }}>
            {isRegister
              ? "Empieza a gestionar tu agenda profesional"
              : "Accede a tu panel de turnos"}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <div>
                <label
                  htmlFor="name"
                  className="block text-teal-800 mb-1.5"
                  style={{ fontSize: "0.85rem", fontWeight: 500 }}
                >
                  Nombre completo
                </label>
                <div className="relative">
                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Dra. Maria Garcia"
                    className="w-full px-4 py-3 rounded-xl bg-white border border-border focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition-all"
                    style={{ fontSize: "0.9rem" }}
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="email"
                className="block text-teal-800 mb-1.5"
                style={{ fontSize: "0.85rem", fontWeight: 500 }}
              >
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@email.com"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-border focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition-all"
                  style={{ fontSize: "0.9rem" }}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-teal-800 mb-1.5"
                style={{ fontSize: "0.85rem", fontWeight: 500 }}
              >
                Contraseña
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-12 py-3 rounded-xl bg-white border border-border focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition-all"
                  style={{ fontSize: "0.9rem" }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-teal-700"
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-teal-500 text-white hover:bg-teal-600 disabled:opacity-50 transition-all shadow-sm flex items-center justify-center gap-2 mt-6"
              style={{ fontSize: "0.95rem", fontWeight: 600 }}
            >
              {loading ? "Cargando..." : isRegister ? "Crear cuenta" : "Iniciar sesion"}
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <p className="text-center mt-6 text-muted-foreground" style={{ fontSize: "0.85rem" }}>
            {isRegister ? "Ya tenes cuenta?" : "No tenes cuenta?"}{" "}
            <button
              onClick={() => setIsRegister(!isRegister)}
              className="text-teal-600 hover:text-teal-700 underline"
              style={{ fontWeight: 500 }}
            >
              {isRegister ? "Inicia sesion" : "Registrate gratis"}
            </button>
          </p>
        </div>
      </div>

      {/* Right side - Abstract Graphic Area */}
      <div className="hidden lg:flex flex-1 items-center justify-center p-12 bg-teal-50">
        <div className="max-w-md w-full">
          {/* Premium Image Block */}
          <div className="relative group perspective-1000 mb-8">
            {/* Soft glow behind image */}
            <div className="absolute inset-0 bg-teal-400/20 blur-3xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

            <div className="relative bg-white/10 backdrop-blur-md rounded-3xl p-4 border border-white/20 shadow-2xl transition-transform duration-500 group-hover:-rotate-1 group-hover:scale-[1.02]">
              <div className="rounded-2xl overflow-hidden aspect-[4/3]">
                <img
                  src={doctorHero}
                  alt="Doctor Hero"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </div>

              {/* Floating Badge */}
              <div className="absolute -bottom-4 -left-4 bg-white p-3 rounded-2xl shadow-xl flex items-center gap-3 animate-bounce-slow border border-teal-50">
                <div className="w-10 h-10 rounded-xl bg-teal-100 flex items-center justify-center">
                  <CalendarDays className="w-5 h-5 text-teal-600" />
                </div>
                <div>
                  <p className="text-teal-800 text-[10px] uppercase font-bold tracking-wider">Hoy</p>
                  <p className="text-teal-900 font-bold" style={{ fontSize: "0.8rem" }}>12 Turnos</p>
                </div>
              </div>
            </div>

            {/* Floating decorative elements */}
            <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-salmon-100 rounded-full blur-3xl opacity-40 animate-pulse" />
            <div className="absolute -top-6 -left-6 w-32 h-32 bg-teal-100 rounded-full blur-3xl opacity-40 animate-pulse" />
          </div>

          <div className="text-center">
            <p className="text-teal-800 mb-2 italic" style={{ fontSize: "1.1rem", fontWeight: 600 }}>
              "Deje de perder 2 horas por dia coordinando turnos por WhatsApp"
            </p>
            <p className="text-teal-600 font-medium" style={{ fontSize: "0.85rem" }}>
              — Dra. Laura Mendez, Ginecologia
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}