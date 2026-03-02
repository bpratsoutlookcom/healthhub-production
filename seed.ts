import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
dotenv.config();

const supaUrl = process.env.VITE_SUPABASE_URL || "";
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

if (!supaUrl || !serviceRoleKey) {
    console.error("Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env");
    process.exit(1);
}

// We need the service role key to use admin methods like auth.admin.createUser
const supabaseAdmin = createClient(supaUrl, serviceRoleKey);

const PROFESSIONALS = [
    {
        email: "profesional1@gmail.com",
        password: "profesional1!",
        profile: {
            name: "Dr. Juan Perez",
            slug: "juan-perez",
            specialty: "Traumatologia",
            description: "Especialista en lesiones deportivas.",
            gender: "varon",
            consult_duration: 30
        }
    },
    {
        email: "profesional2@gmail.com",
        password: "profesional2!",
        profile: {
            name: "Dra. Laura Mendez",
            slug: "laura-mendez",
            specialty: "Ginecologia y Obstetricia",
            description: "Atencion integral femenina. Mas de 15 años de experiencia.",
            gender: "mujer",
            consult_duration: 30
        }
    },
    {
        email: "profesional3@gmail.com",
        password: "profesional3!",
        profile: {
            name: "Dr. Martin Lopez",
            slug: "martin-lopez",
            specialty: "Cardiologia",
            description: "Especialista en hipertension y riesgo cardiovascular.",
            gender: "varon",
            consult_duration: 45
        }
    }
];

async function seed() {
    console.log("Starting seed process using Service Role Key...");

    for (const profInput of PROFESSIONALS) {
        console.log(`\nProcessing ${profInput.email}...`);

        // 1. Create or Find Auth User
        let userId = null;

        // Check if user already exists
        const { data: listData, error: listError } = await supabaseAdmin.auth.admin.listUsers();
        if (listError) {
            console.error("Error listing users:", listError.message);
            continue;
        }

        const existingUser = listData.users.find(u => u.email === profInput.email);

        if (existingUser) {
            console.log(`User already exists in Auth: ${existingUser.id}`);
            userId = existingUser.id;
        } else {
            console.log("Creating new user in Auth...");
            const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
                email: profInput.email,
                password: profInput.password,
                email_confirm: true // Mark as confirmed instantly
            });

            if (authError) {
                console.error("Failed to create user:", authError.message);
                continue;
            }
            console.log(`User created. ID: ${authData.user.id}`);
            userId = authData.user.id;
        }

        if (!userId) continue;

        // 2. Insert into "professionals" table linking to auth user id
        console.log("Upserting profile...");
        const { error: profileError } = await supabaseAdmin
            .from('professionals')
            .upsert({
                id: userId,
                ...profInput.profile
            });

        if (profileError) {
            console.error("Failed to upsert profile record:", profileError.message);
            continue;
        }
        console.log("Profile upserted successfully.");

        // 3. Optional: Create a default location if no locations exist for this professional
        const { data: existingLocs } = await supabaseAdmin.from('locations').select('id').eq('professional_id', userId);
        if (!existingLocs || existingLocs.length === 0) {
            console.log("Creating default location...");
            await supabaseAdmin.from('locations').insert({
                professional_id: userId,
                name: "Consultorio Principal",
                address: "Direccion de prueba 123"
            });
        }
    }

    console.log("\nSeed finished!");
}

seed();
