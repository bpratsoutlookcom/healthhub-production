// @ts-nocheck
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const supaUrl = Deno.env.get("SUPABASE_URL") ?? "";
const supaKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const supabase = createClient(supaUrl, supaKey);

serve(async (req) => {
    try {
        const p = await req.json();
        const type = p.type;
        const record = p.record; // The appointment row

        if (type === "INSERT" && record.status === "confirmado") {
            // 1. Determine professional and patient
            console.log(`Processing new appointment for ${record.patient_email}`);

            // 2. Fetch professional to get their setup
            const { data: prof } = await supabase
                .from("professionals")
                .select("*")
                .eq("id", record.professional_id)
                .single();

            if (!prof) {
                throw new Error("Professional not found");
            }

            // 3. Instead of sending real emails right now, we simulate an email send
            // and log it to notification_logs

            const simulateEmailSend = async (to: string, subject: string, body: string) => {
                console.log(`--- SIMULATED EMAIL SEND ---`);
                console.log(`To: ${to}`);
                console.log(`Subject: ${subject}`);
                console.log(`Body: ${body}`);
                console.log(`----------------------------`);
                // Simulate network delay
                await new Promise((resolve) => setTimeout(resolve, 500));
                return true;
            };

            const simulateWhatsAppSend = async (to: string, message: string) => {
                console.log(`--- SIMULATED WHATSAPP SEND ---`);
                console.log(`To: ${to}`);
                console.log(`Message: ${message}`);
                console.log(`-------------------------------`);
                // Simulate network delay
                await new Promise((resolve) => setTimeout(resolve, 500));
                return true;
            };

            const emailSubject = `Confirmacion de turno con ${prof.name}`;
            const emailBody = `Hola ${record.patient_name},\n\nTu turno ha sido confirmado.\nFecha: ${record.date}\nHora: ${record.start_time}\n\nPara cancelar o reprogramar, hace clic aqui: https://healthhub.com/dr/${prof.slug}`;
            const wasSent = await simulateEmailSend(record.patient_email, emailSubject, emailBody);

            const whatsappMessage = `Hola ${record.patient_name}, tu turno con ${prof.name} ha sido confirmado para el ${record.date} a las ${record.start_time}.`;
            const wasWpSent = await simulateWhatsAppSend(record.patient_phone, whatsappMessage);

            // 4. Log the notification
            const { error: logError } = await supabase
                .from("notification_logs")
                .insert([
                    {
                        appointment_id: record.id,
                        channel: "email",
                        type: "confirmacion",
                        status: wasSent ? "enviado" : "fallido"
                    },
                    {
                        appointment_id: record.id,
                        channel: "whatsapp",
                        type: "confirmacion",
                        status: wasWpSent ? "enviado" : "fallido"
                    }
                ]);

            if (logError) {
                console.error("Failed to log notifications:", logError);
            }
        }

        return new Response(JSON.stringify({ success: true }), {
            headers: { "Content-Type": "application/json" },
            status: 200,
        });
    } catch (error) {
        console.error("Error processing webhook:", error);
        return new Response(JSON.stringify({ error: error.message }), {
            headers: { "Content-Type": "application/json" },
            status: 500,
        });
    }
});
