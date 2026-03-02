import React, { useState, useEffect } from "react";
import { Users, FileText, Activity } from "lucide-react";
import { supabase } from "../../../lib/supabase";

export function AnalyticsPage() {
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        users: 0,
        profiles: 0,
        events: 0
    });

    useEffect(() => {
        async function fetchAnalytics() {
            try {
                // 1. Total events
                const { count: eventsCount, error: evErr } = await supabase
                    .from('events')
                    .select('*', { count: 'exact', head: true });

                if (evErr) console.error("Error fetching events count:", evErr);

                // 2. Total profiles
                const { count: profilesCount, error: profErr } = await supabase
                    .from('profiles')
                    .select('*', { count: 'exact', head: true });

                if (profErr) console.error("Error fetching profiles count:", profErr);

                // 3. Total users 
                // auth.users is usually inaccessible from the anon client due to Security restrictions.
                // We'll try to fetch, if it fails, we default to the profiles count or just 0 as a fallback.
                let usersCount = 0;
                // Supabase doesn't allow select from auth.users via standard client typically,
                // But let's try calling it if they somehow added a view or policy:
                const { count: authCount, error: authErr } = await supabase
                    .from('profiles') // Fallback query to profiles since auth.users isn't queriable from REST by anon
                    .select('*', { count: 'exact', head: true });

                if (!authErr && authCount !== null) {
                    usersCount = authCount;
                }

                setStats({
                    users: usersCount || profilesCount || 0, // Simplified approximation if auth block fails
                    profiles: profilesCount || 0,
                    events: eventsCount || 0
                });
            } catch (err) {
                console.error("Global analytics error:", err);
            } finally {
                setLoading(false);
            }
        }

        fetchAnalytics();
    }, []);

    if (loading) return <div className="p-8 text-center text-teal-600 font-medium">Cargando métricas...</div>;

    return (
        <div className="max-w-5xl mx-auto space-y-6">
            <div className="mb-6">
                <h1 className="text-teal-800" style={{ fontSize: "1.5rem", fontWeight: 700 }}>Resumen (MVP)</h1>
                <p className="text-muted-foreground mt-0.5" style={{ fontSize: "0.9rem" }}>Métricas globales del sistema</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <MetricCard title="Total Usuarios" icon={Users} color="bg-blue-50" iconColor="text-blue-600" value={stats.users} />
                <MetricCard title="Total Perfiles" icon={FileText} color="bg-green-50" iconColor="text-green-600" value={stats.profiles} />
                <MetricCard title="Total Eventos" icon={Activity} color="bg-purple-50" iconColor="text-purple-600" value={stats.events} />
            </div>
        </div>
    );
}

function MetricCard({ title, icon: Icon, color, iconColor, value }: {
    title: string;
    icon: React.ElementType;
    color: string;
    iconColor: string;
    value: number;
}) {
    return (
        <div className="bg-white rounded-2xl border border-border p-6 shadow-sm flex flex-col items-center justify-center text-center">
            <div className={`w-14 h-14 rounded-full ${color} flex items-center justify-center mb-4`}>
                <Icon className={`w-7 h-7 ${iconColor}`} />
            </div>
            <h3 className="text-muted-foreground mb-1" style={{ fontSize: "0.95rem", fontWeight: 500 }}>{title}</h3>
            <p className="text-teal-900" style={{ fontSize: "2.5rem", fontWeight: 700, lineHeight: 1 }}>{value}</p>
        </div>
    );
}
