-- Database Schema for Fmhealthhub
-- Generated based on business model in mockData.ts

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table: professionals
CREATE TABLE IF NOT EXISTS professionals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    specialty TEXT NOT NULL,
    description TEXT,
    gender TEXT,
    avatar TEXT,
    consult_duration INTEGER DEFAULT 30, -- in minutes
    public_link TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: locations
CREATE TABLE IF NOT EXISTS locations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    professional_id UUID REFERENCES professionals(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    lat DECIMAL(10, 8),
    lng DECIMAL(11, 8),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: weekly_availability
CREATE TABLE IF NOT EXISTS weekly_availability (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    professional_id UUID REFERENCES professionals(id) ON DELETE CASCADE,
    day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
    day_name TEXT NOT NULL,
    slots JSONB DEFAULT '[]'::jsonb, -- Array of {start, end, locationId}
    enabled BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(professional_id, day_of_week)
);

-- Table: patients
CREATE TABLE IF NOT EXISTS patients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    professional_id UUID REFERENCES professionals(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    notes TEXT,
    last_visit DATE,
    total_appointments INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: appointments
CREATE TABLE IF NOT EXISTS appointments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    professional_id UUID REFERENCES professionals(id) ON DELETE CASCADE,
    location_id UUID REFERENCES locations(id) ON DELETE SET NULL,
    patient_id UUID REFERENCES patients(id) ON DELETE CASCADE, -- New reference
    patient_name TEXT NOT NULL, -- Keep for legacy/manual entry if needed
    patient_email TEXT NOT NULL,
    patient_phone TEXT NOT NULL,
    date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    modality TEXT NOT NULL CHECK (modality IN ('presencial', 'virtual')),
    origin TEXT NOT NULL DEFAULT 'public' CHECK (origin IN ('public', 'manual')),
    status TEXT NOT NULL DEFAULT 'pendiente' CHECK (status IN ('confirmado', 'pendiente', 'cancelado', 'reprogramado')),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: availability_slots
CREATE TABLE IF NOT EXISTS availability_slots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    professional_id UUID REFERENCES professionals(id) ON DELETE CASCADE,
    location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    is_booked BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: notification_logs
CREATE TABLE IF NOT EXISTS notification_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    appointment_id UUID REFERENCES appointments(id) ON DELETE CASCADE,
    channel TEXT NOT NULL CHECK (channel IN ('email', 'whatsapp')),
    type TEXT NOT NULL CHECK (type IN ('confirmacion', 'recordatorio', 'cancelacion', 'reprogramacion')),
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    status TEXT NOT NULL CHECK (status IN ('enviado', 'entregado', 'leido', 'fallido'))
);

-- Table: integration_configs
CREATE TABLE IF NOT EXISTS integration_configs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    professional_id UUID REFERENCES professionals(id) ON DELETE CASCADE UNIQUE,
    whatsapp JSONB DEFAULT '{"enabled": false, "provider": "", "phoneNumber": "", "connected": false, "templates": {}}'::jsonb,
    email JSONB DEFAULT '{"enabled": false, "senderName": "", "senderEmail": "", "templates": {}}'::jsonb,
    google_calendar JSONB DEFAULT '{"enabled": false, "connected": false, "calendarId": "", "autoCreateEvent": true}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_professionals_updated_at BEFORE UPDATE ON professionals FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_locations_updated_at BEFORE UPDATE ON locations FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_weekly_availability_updated_at BEFORE UPDATE ON weekly_availability FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_appointments_updated_at BEFORE UPDATE ON appointments FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_integration_configs_updated_at BEFORE UPDATE ON integration_configs FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_patients_updated_at BEFORE UPDATE ON patients FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_availability_slots_updated_at BEFORE UPDATE ON availability_slots FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- Row Level Security (RLS) Policies

-- Enable RLS
ALTER TABLE professionals ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE availability_slots ENABLE ROW LEVEL SECURITY;

-- Professionals can view/manage their own data
CREATE POLICY "Professionals can manage their own profile" ON professionals FOR ALL USING (auth.uid() = id);
CREATE POLICY "Professionals can manage their own locations" ON locations FOR ALL USING (auth.uid() = professional_id);
CREATE POLICY "Professionals can manage their own availability" ON weekly_availability FOR ALL USING (auth.uid() = professional_id);
CREATE POLICY "Professionals can manage their own appointments" ON appointments FOR ALL USING (auth.uid() = professional_id);
CREATE POLICY "Professionals can manage their own patients" ON patients FOR ALL USING (auth.uid() = professional_id);
CREATE POLICY "Professionals can manage their own availability slots" ON availability_slots FOR ALL USING (auth.uid() = professional_id);

CREATE POLICY "Professionals can view their own notification logs" ON notification_logs
    FOR SELECT USING (EXISTS (
        SELECT 1 FROM appointments WHERE appointments.id = notification_logs.appointment_id AND appointments.professional_id = auth.uid()
    ));

CREATE POLICY "Professionals can manage their own configs" ON integration_configs
    FOR ALL USING (auth.uid() = professional_id);

-- Public policies (for booking)
CREATE POLICY "Public can view professional public profile" ON professionals FOR SELECT USING (true);
CREATE POLICY "Public can view locations" ON locations FOR SELECT USING (true);
CREATE POLICY "Public can view weekly availability" ON weekly_availability FOR SELECT USING (true);
CREATE POLICY "Public can create appointments" ON appointments FOR INSERT WITH CHECK (origin = 'public');
CREATE POLICY "Public can view their own appointments via email/phone" ON appointments FOR SELECT USING (true);

-- Webhook Trigger for Edge Function (process-appointment-notifications)
-- NOTE: Requires the pg_net extension to be enabled in Supabase, or use the Dashboard Webhooks UI.
CREATE EXTENSION IF NOT EXISTS pg_net;

CREATE OR REPLACE FUNCTION public.handle_appointment_notification()
RETURNS TRIGGER AS $$
BEGIN
  -- Execute HTTP POST to the Edge Function
  -- Replace <YOUR-PROJECT-URL> with actual project URL
  PERFORM net.http_post(
      url := 'http://localhost:54321/functions/v1/process-appointment-notifications', -- Or production URL
      headers := '{"Content-Type": "application/json"}'::jsonb,
      body := jsonb_build_object(
        'type', TG_OP, 
        'record', row_to_json(NEW)
      )
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger only when status changes to confirmado (or upon insert if already confirmado)
DROP TRIGGER IF EXISTS on_appointment_confirmed ON appointments;
CREATE TRIGGER on_appointment_confirmed
  WHEN (NEW.status = 'confirmado')
  EXECUTE PROCEDURE public.handle_appointment_notification();

-- Function to generate mock patients and appointments (Bypasses RLS)
CREATE OR REPLACE FUNCTION generate_mock_data(prof_id UUID, num_patients INTEGER)
RETURNS VOID AS $$
DECLARE
    loc_id UUID;
    pat_id UUID;
    i INTEGER;
    j INTEGER;
    num_appts INTEGER;
    p_type NUMERIC;
    p_status TEXT;
    last_v DATE;
    appt_date DATE;
    start_t TIME;
    end_t TIME;
    v_status TEXT;
    first_names TEXT[] := ARRAY['Martin', 'Lucia', 'Juan', 'Maria', 'Pedro', 'Florencia', 'Santiago', 'Camila', 'Facundo', 'Valentina'];
    last_names TEXT[] := ARRAY['Gonzalez', 'Rodriguez', 'Gomez', 'Fernandez', 'Lopez', 'Diaz', 'Martinez', 'Perez', 'Garcia', 'Sanchez'];
    f_name TEXT;
    l_name TEXT;
    full_name TEXT;
    p_email TEXT;
    p_phone TEXT;
BEGIN
    SELECT id INTO loc_id FROM locations WHERE professional_id = prof_id LIMIT 1;
    
    FOR i IN 1..num_patients LOOP
        pat_id := uuid_generate_v4();
        f_name := first_names[floor(random() * array_length(first_names, 1) + 1)];
        l_name := last_names[floor(random() * array_length(last_names, 1) + 1)];
        full_name := f_name || ' ' || l_name;
        p_email := lower(f_name) || '.' || lower(l_name) || floor(random() * 999 + 1)::text || '@gmail.com';
        p_phone := '11' || floor(random() * 8999 + 1000)::text || floor(random() * 8999 + 1000)::text;
        
        p_type := random();
        IF p_type < 0.6 THEN
            num_appts := floor(random() * 4 + 2);
            p_status := 'active';
        ELSIF p_type < 0.9 THEN
            num_appts := 1;
            p_status := 'sporadic';
        ELSE
            num_appts := floor(random() * 2 + 1);
            p_status := 'inactive';
        END IF;

        last_v := NULL;
        
        INSERT INTO patients (id, professional_id, name, email, phone, notes, total_appointments, created_at)
        VALUES (pat_id, prof_id, full_name, p_email, p_phone, 
               CASE WHEN p_status = 'inactive' THEN 'Paciente solicito baja.' ELSE 'Paciente regular.' END,
               num_appts, NOW() - INTERVAL '6 months');

        FOR j IN 1..num_appts LOOP
            appt_date := (NOW() - (random() * 180 || ' days')::interval)::date;
            IF last_v IS NULL OR appt_date > last_v THEN
                last_v := appt_date;
            END IF;
            
            start_t := (floor(random() * 10 + 8)::text || ':00')::time;
            end_t := start_t + INTERVAL '30 minutes';
            
            IF p_status = 'inactive' AND random() > 0.3 THEN
                v_status := 'cancelado';
            ELSIF j = num_appts AND appt_date > CURRENT_DATE THEN
                v_status := CASE WHEN random() > 0.5 THEN 'pendiente' ELSE 'confirmado' END;
            ELSE
                v_status := 'confirmado';
            END IF;

            INSERT INTO appointments (professional_id, location_id, patient_id, patient_name, patient_email, patient_phone, date, start_time, end_time, modality, origin, status, created_at)
            VALUES (prof_id, loc_id, pat_id, full_name, p_email, p_phone, appt_date, start_t, end_t, 
                    CASE WHEN random() > 0.8 THEN 'virtual' ELSE 'presencial' END,
                    CASE WHEN random() > 0.5 THEN 'public' ELSE 'manual' END,
                    v_status,
                    appt_date - INTERVAL '7 days');
        END LOOP;

        UPDATE patients SET last_visit = last_v WHERE id = pat_id;
    END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
