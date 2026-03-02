import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { resolve } from 'path';

dotenv.config({ path: resolve(process.cwd(), '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://kpwcjdnylcgcsytttgyw.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.argv[2];

if (!supabaseUrl || !supabaseKey) {
    console.error("Missing Supabase API Keys.");
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Random helpers
function randomInt(min: number, max: number) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomDateInLast6Months(): Date {
    const now = new Date();
    const sixMonthsAgo = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
    return new Date(sixMonthsAgo.getTime() + Math.random() * (now.getTime() - sixMonthsAgo.getTime()));
}

// Data Sets
const FIRST_NAMES = ["Martin", "Lucia", "Juan", "Maria", "Pedro", "Florencia", "Santiago", "Camila", "Facundo", "Valentina", "Matias", "Julieta", "Agustin", "Sofia", "Nicolas", "Martina", "Tomas", "Milagros", "Joaquin", "Delfina"];
const LAST_NAMES = ["Gonzalez", "Rodriguez", "Gomez", "Fernandez", "Lopez", "Diaz", "Martinez", "Perez", "Garcia", "Sanchez", "Romero", "Sosa", "Alvarez", "Torres", "Ruiz", "Ramirez", "Flores", "Benitez", "Acosta", "Medina"];

async function main() {
    console.log("Starting real mock data seeding for patients and appointments...");

    // 1. Fetch all professionals
    const { data: professionals, error: profError } = await supabase.from('professionals').select('*');

    if (profError || !professionals) {
        console.error("Error fetching professionals:", profError);
        return;
    }

    console.log(`Found ${professionals.length} professionals. Generating 25-40 patients per professional...`);

    for (const prof of professionals) {
        console.log(`\nProcessing professional: ${prof.name} (ID: ${prof.id})`);

        // Fetch their typical locations or fallback
        let locationId = null;
        const { data: locations } = await supabase.from('locations').select('id').eq('professional_id', prof.id).limit(1);
        if (locations && locations.length > 0) {
            locationId = locations[0].id;
        }

        const numPatients = randomInt(25, 40);
        console.log(`Instructing database via RPC to generate ${numPatients} patients...`);

        const { error: rpcError } = await supabase.rpc('generate_mock_data', {
            prof_id: prof.id,
            num_patients: numPatients
        });

        if (rpcError) {
            console.error(`Error generating data for ${prof.name}:`, rpcError);
        } else {
            console.log(`Successfully generated patients and appointments for ${prof.name}.`);
        }
    }

    console.log("\nSeeding complete!");
}

main().catch(console.error);
