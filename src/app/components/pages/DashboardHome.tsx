import React, { useState, useEffect } from "react";
import { Copy, Check, User, MapPin, Edit3 } from "lucide-react";
import { useNavigate } from "react-router";
import { supabase } from "../../../lib/supabase";

export function DashboardHome() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [prof, setProf] = useState<any>(null);
  const [linkCopied, setLinkCopied] = useState(false);

  useEffect(() => {
    async function fetchData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profData } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();
        if (profData) {
          setProf(profData);
        }
      }
      setLoading(false);
    }
    fetchData();
  }, []);

  const handleCopyLink = () => {
    if (prof) {
      const baseUrl = window.location.origin;
      navigator.clipboard?.writeText(`${baseUrl}/public-profile/${prof.id}`);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    }
  };

  if (loading) return <div className="p-8 text-center text-teal-600">Cargando panel...</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Welcome header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-teal-800" style={{ fontSize: "1.5rem", fontWeight: 700 }}>
            Hola, {prof?.name?.split(" ")[1] || prof?.name?.split(" ")[0] || "Doc"} 👋
          </h1>
          <p className="text-muted-foreground mt-0.5" style={{ fontSize: "0.9rem" }}>
            Bienvenido a tu panel principal
          </p>
        </div>
        <div className="flex flex-wrap gap-3 self-start">
          <button
            onClick={handleCopyLink}
            disabled={!prof}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500 text-white hover:bg-teal-600 transition-all shadow-sm"
          >
            {linkCopied ? (
              <Check className="w-4 h-4 text-white" />
            ) : (
              <Copy className="w-4 h-4 text-white" />
            )}
            <span style={{ fontSize: "0.8rem", fontWeight: 600 }}>
              {linkCopied ? "Link copiado!" : "Copiar link de perfil"}
            </span>
          </button>
        </div>
      </div>

      {/* Main Profile Info Card */}
      <div className="bg-white rounded-2xl border border-border p-6 shadow-sm">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-teal-100 flex items-center justify-center shrink-0">
              <User className="w-8 h-8 text-teal-600" />
            </div>
            <div>
              <h2 className="text-teal-800" style={{ fontSize: "1.2rem", fontWeight: 700 }}>
                {prof?.name || "Sin nombre registrado"}
              </h2>
              <p className="text-salmon-500 font-medium" style={{ fontSize: "0.9rem" }}>
                {prof?.specialty || "Sin especialidad"}
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate("/dashboard/perfil")}
            className="p-2 rounded-lg text-teal-600 hover:bg-teal-50 transition-colors"
            title="Editar Perfil"
          >
            <Edit3 className="w-5 h-5" />
          </button>
        </div>

        {prof?.description && (
          <p className="text-muted-foreground mt-4" style={{ fontSize: "0.85rem", lineHeight: 1.6 }}>
            {prof.description}
          </p>
        )}

        {prof?.gender && (
          <div className="mt-4 flex gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-cream-50 text-teal-700 border border-border" style={{ fontSize: "0.75rem", fontWeight: 500 }}>
              Género: <span className="capitalize">{prof.gender}</span>
            </span>
          </div>
        )}
      </div>

      {/* Basic Metrics Hint */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-cream-50 rounded-2xl border border-border p-5 flex items-center justify-center min-h-[120px]">
          <p className="text-muted-foreground text-center" style={{ fontSize: "0.9rem" }}>
            Completá los datos de tu perfil para mejorar tu visibilidad con los pacientes.
          </p>
        </div>
        <div className="bg-teal-50 rounded-2xl border border-teal-100 p-5 flex items-center justify-center min-h-[120px] text-center cursor-pointer hover:bg-teal-100 transition-colors" onClick={() => navigate("/dashboard/analiticas")}>
          <div>
            <h3 className="text-teal-800 font-bold mb-1">Métricas del Perfil</h3>
            <p className="text-teal-600" style={{ fontSize: "0.85rem" }}>
              Revisá los eventos recientes y estadísticas básicas.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}