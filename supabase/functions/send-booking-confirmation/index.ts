import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders })
    }

    try {
        const { appointment_id, patient_email } = await req.json()

        // Usar Role Key para bypassear RLS si es necesario leer info privada de appointments/professionals
        const supabaseClient = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        )

        // Obtener detalles de la cita
        const { data: appointment, error: apptError } = await supabaseClient
            .from('appointments')
            .select(`
        id,
        created_at,
        slot_id,
        professionals (
          user_id,
          full_name,
          email
        ),
        availability_slots (
          day_of_week,
          start_time,
          end_time
        )
      `)
            .eq('id', appointment_id)
            .single()

        if (apptError || !appointment) {
            throw new Error(`Appointment fetch error: ${apptError?.message}`)
        }

        const professionalEmail = appointment.professionals?.email
        const professionalName = appointment.professionals?.full_name || 'Profesional'

        // Convertir día de semana a legible
        const DAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
        const dayName = DAYS[appointment.availability_slots?.day_of_week] || 'Día'
        const timeSlot = `${appointment.availability_slots?.start_time} a ${appointment.availability_slots?.end_time}`

        const resendApiKey = Deno.env.get('RESEND_API_KEY')
        if (!resendApiKey) {
            throw new Error("RESEND_API_KEY no configurado en los secrets de Supabase")
        }

        // Email para el paciente (si se nos proveyó el email)
        if (patient_email) {
            await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${resendApiKey}`
                },
                body: JSON.stringify({
                    from: 'HealthHub <reservas@tudominio.com>', // REEMPLAZAR con tu dominio verificado en Resend
                    to: [patient_email],
                    subject: `Turno Confirmado con ${professionalName}`,
                    html: `
             <h3>Hola! Tu turno está confirmado.</h3>
             <p>Tienes una reserva confirmada con <strong>${professionalName}</strong>.</p>
             <p><strong>Cuándo:</strong> ${dayName} de ${timeSlot}</p>
             <p>Gracias por usar HealthHub.</p>
           `
                })
            })
        }

        // Email para el profesional
        if (professionalEmail) {
            await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${resendApiKey}`
                },
                body: JSON.stringify({
                    from: 'HealthHub Notificaciones <reservas@tudominio.com>', // REEMPLAZAR con tu dominio verificado en Resend
                    to: [professionalEmail],
                    subject: `Nuevo Turno Reservado - ${dayName} ${timeSlot}`,
                    html: `
             <h3>Tienes un nuevo turno reservado</h3>
             <p>Un paciente ha reservado el horario de <strong>${dayName} de ${timeSlot}</strong>.</p>
             <p>Revisa tu panel de HealthHub para más detalles.</p>
           `
                })
            })
        }

        return new Response(
            JSON.stringify({ success: true, message: 'Emails enviados correctamente' }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
        )

    } catch (error) {
        console.error("Error en edge function:", error.message)
        return new Response(
            JSON.stringify({ error: error.message }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
        )
    }
})
