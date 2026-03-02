import React, { useState, useEffect } from "react";
import { useParams } from "react-router";
import { supabase } from "../../../lib/supabase";
import { User, Stethoscope, Clock, CheckCircle2 } from "lucide-react";

const DAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

export function PublicProfile() {
  const { id } = useParams();
  const [profile, setProfile] = useState<any | null>(null);
  const [professionalId, setProfessionalId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Booking state
  const [slots, setSlots] = useState<any[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<any | null>(null);
  const [booking, setBooking] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);

      if (!id) {
        setError("No profile id provided");
        setLoading(false);
        return;
      }

      try {
        // 1. Fetch Profile
        const { data: profData, error: profError } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", id)
          .maybeSingle();

        if (profError) throw profError;
        if (!profData) {
          setError("Profile not found");
          setLoading(false);
          return;
        }
        setProfile(profData);

        // 2. Fetch Professional record ID
        const { data: profRecord, error: pRecError } = await supabase
          .from("professionals")
          .select("id")
          .eq("user_id", id)
          .maybeSingle();

        if (profRecord && !pRecError) {
          setProfessionalId(profRecord.id);
        } else {
          console.error("Professional record not found or error:", pRecError);
        }

        // 3. Fetch Availability Slots
        const { data: slotData, error: slotError } = await supabase
          .from("availability_slots")
          .select("*")
          .eq("user_id", id);

        if (slotError) throw slotError;

        // 4. Fetch Appointments for this professional (to filter out booked slots)
        // Wait until we have the professional_id to filter if possible, otherwise rely on slot_id mapping
        // We know slotData is fetched correctly, so any appointments under these slots are technically booked.
        const { data: apptData, error: apptError } = await supabase
          .from("appointments")
          .select("slot_id"); // Broad query, we will filter locally via slot IDs

        if (apptError) throw apptError;

        // 5. Filter out booked slots
        if (slotData) {
          const bookedSlotIds = new Set(apptData?.map(a => a.slot_id) || []);
          const availableSlots = slotData.filter(s => !bookedSlotIds.has(s.id));
          setSlots(availableSlots);
        }

      } catch (err: any) {
        console.error("Fetch profile error:", err);
        setError(err.message || "An unexpected error occurred");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id]);

  const handleBook = async () => {
    if (!selectedSlot || !profile) return;
    if (!professionalId) {
      alert("Este profesional no está configurado para recibir reservas todavía.");
      return;
    }
    setBooking(true);

    try {
      // 0. Pre-check if an appointment already exists for this slot
      const { data: existingAppt, error: checkError } = await supabase
        .from("appointments")
        .select("id")
        .eq("slot_id", selectedSlot.id)
        .maybeSingle();

      if (checkError) throw checkError;
      if (existingAppt) {
        throw new Error("Este turno ya fue reservado");
      }

      // 1. Insert Appointment (Requires professionals.id)
      const { data: newAppt, error: apptError } = await supabase.from("appointments").insert({
        professional_id: professionalId,
        slot_id: selectedSlot.id,
        status: "confirmed"
      }).select().single();

      if (apptError) throw apptError;

      // 2. Insert Analytics Event
      const { error: eventError } = await supabase.from('events').insert({
        user_id: profile.id,
        event_type: "appointment_created"
      });

      if (eventError) {
        console.error("Failed to log appointment event:", eventError);
        // We do not fail the booking if logging fails
      }

      // 3. Trigger Email via Edge Function
      try {
        // Obtenemos sesión actual para ver si el paciente está logueado
        const { data: { session } } = await supabase.auth.getSession();
        const patientEmail = session?.user?.email;

        const { error: edgeError } = await supabase.functions.invoke("send-booking-confirmation", {
          body: {
            appointment_id: newAppt.id,
            patient_email: patientEmail || null
          }
        });

        if (edgeError) {
          console.warn("Emails not sent out (Edge Function Error):", edgeError);
        } else {
          console.log("Emails de confirmación despachados al Edge");
        }
      } catch (err) {
        console.error("Failed invoking edge function:", err);
        // We catch here explicitly to NOT break the UI flow if mailing fails.
      }

      // 4. Show Success
      setBookingSuccess(true);
      setSlots(slots.filter(s => s.id !== selectedSlot.id)); // Optimistically remove slot
      setSelectedSlot(null);

    } catch (err: any) {
      console.error("Booking failed:", err);
      alert("Hubo un error al reservar el turno: " + err.message);
    } finally {
      setBooking(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-cream-50 text-teal-800 font-medium">
        Cargando perfil...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-cream-50 p-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-red-100 max-w-md w-full text-center">
          <h2 className="text-red-600 font-bold text-lg mb-2">Error cargando perfil</h2>
          <p className="text-muted-foreground text-sm">{error}</p>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div className="min-h-screen bg-cream-50 p-4 md:p-12">
      <div className="max-w-2xl mx-auto bg-white rounded-3xl shadow-sm border border-border overflow-hidden">

        {/* Header Profile Info */}
        <div className="p-8 sm:p-10 text-center sm:text-left flex flex-col sm:flex-row items-center gap-6 border-b border-border">
          <div className="w-24 h-24 rounded-full bg-teal-50 flex items-center justify-center shrink-0 border-4 border-white shadow-md">
            <User className="w-10 h-10 text-teal-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-teal-900 mb-1">
              {profile.name || "Profesional"}
            </h1>
            <p className="text-salmon-500 font-medium flex items-center justify-center sm:justify-start gap-1.5 mb-3">
              <Stethoscope className="w-4 h-4" />
              {profile.specialty || "Sin especialidad"}
            </p>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              {profile.modalities && profile.modalities.map((mod: string) => (
                <span key={mod} className="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 text-xs font-semibold capitalize">
                  {mod}
                </span>
              ))}
              {profile.consult_duration && (
                <span className="px-2.5 py-1 rounded-lg bg-cream-100 text-teal-700 text-xs font-semibold">
                  {profile.consult_duration} min
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="p-8 sm:p-10 space-y-8">

          {/* About */}
          <div>
            <h2 className="text-teal-800 font-bold mb-3 flex items-center gap-2 text-lg">
              Sobre mí
            </h2>
            <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
              {profile.description || "Este profesional aún no ha agregado una descripción a su perfil."}
            </p>
          </div>

          {/* Availability & Booking */}
          {bookingSuccess ? (
            <div className="bg-green-50 border border-green-200 rounded-2xl p-8 text-center animate-in fade-in zoom-in duration-300">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8 text-green-500" />
              </div>
              <h3 className="text-green-800 font-bold text-xl mb-2">¡Turno Confirmado!</h3>
              <p className="text-green-700">Tu reserva se ha completado exitosamente. Recibirás un correo con los detalles.</p>
              <button
                onClick={() => setBookingSuccess(false)}
                className="mt-6 px-6 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 transition font-medium"
              >
                Aceptar
              </button>
            </div>
          ) : (
            <div>
              <h2 className="text-teal-800 font-bold mb-4 flex items-center gap-2 text-lg">
                <Clock className="w-5 h-5 text-purple-500" />
                Disponibilidad
              </h2>

              {slots.length > 0 ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {slots.sort((a, b) => a.day_of_week - b.day_of_week).map(slot => (
                      <button
                        key={slot.id}
                        onClick={() => setSelectedSlot(slot)}
                        className={`text-left p-3 rounded-xl border transition-all flex justify-between items-center ${selectedSlot?.id === slot.id
                          ? "bg-teal-50 border-teal-500 shadow-[0_0_0_1px_#14b8a6]"
                          : "bg-white border-border hover:border-teal-300 hover:bg-cream-50"
                          }`}
                      >
                        <span className={`font-semibold ${selectedSlot?.id === slot.id ? "text-teal-800" : "text-muted-foreground"}`}>
                          {DAYS[slot.day_of_week]}
                        </span>
                        <span className={`px-2 py-1 rounded-md text-sm border shadow-sm ${selectedSlot?.id === slot.id ? "bg-teal-500 text-white border-teal-600" : "bg-white text-teal-600 border-teal-100"}`}>
                          {slot.start_time} - {slot.end_time}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* CTA Booking */}
                  {selectedSlot && (
                    <div className="pt-4 border-t border-border mt-4 flex items-center justify-between">
                      <div className="text-sm">
                        <span className="text-muted-foreground block">Has seleccionado:</span>
                        <span className="text-teal-900 font-bold">{DAYS[selectedSlot.day_of_week]} de {selectedSlot.start_time} a {selectedSlot.end_time}</span>
                      </div>
                      <button
                        onClick={handleBook}
                        disabled={booking}
                        className="px-6 py-3 bg-salmon-500 text-white rounded-xl font-bold hover:bg-salmon-600 transition disabled:opacity-50"
                      >
                        {booking ? "Reservando..." : "Reservar turno"}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-cream-50 p-6 rounded-2xl border border-border text-center">
                  <p className="text-teal-800 font-medium mb-1">
                    {!professionalId
                      ? "Profesional inhabilitado para recibir turnos temporalmente."
                      : "No hay horarios disponibles"}
                  </p>
                  <p className="text-muted-foreground text-sm">
                    {!professionalId
                      ? "Falta configuración de cuenta primaria."
                      : "Este profesional tiene su agenda completa o no ha habilitado turnos aún."}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}