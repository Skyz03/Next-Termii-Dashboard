/**
 * Seeds the Termi demo database with fake data. Safe to re-run: it wipes all
 * tables first, so it doubles as a "reset the demo" command.
 *
 *   npm run db:seed
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local.
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

import type { Category, Status, Urgency } from "../src/core/lib/domain";
import type { Database } from "../src/core/lib/supabase/types";

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !secretKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in .env.local");
  process.exit(1);
}
const db = createClient<Database>(url, secretKey, { auth: { persistSession: false } });

// Deterministic PRNG (mulberry32) so every reset produces the same demo data.
let seed = 20261202;
function rand() {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)]!;
const between = (min: number, max: number) => min + rand() * (max - min);
const digits = (n: number) => Array.from({ length: n }, () => Math.floor(rand() * 10)).join("");

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const now = Date.now();

// ---------------------------------------------------------------------------
// Reference data
// ---------------------------------------------------------------------------

type RegionSeed = {
  name: string;
  lat: number;
  lng: number;
  language: "sw" | "ha" | "fr" | "en";
  phone: () => string;
  officer: string;
  farmers: string[];
};

const REGIONS: RegionSeed[] = [
  {
    name: "Rift Valley",
    lat: -0.3031,
    lng: 36.08,
    language: "sw",
    phone: () => `+254 7${digits(2)} ${digits(3)} ${digits(3)}`,
    officer: "Grace Wanjiru",
    farmers: ["Wanjiku Kamau", "Otieno Odhiambo", "Achieng Atieno", "Kipchoge Ruto", "Njeri Mwangi", "Chebet Kiprono", "Mutua Musyoka", "Akinyi Okoth", "Kariuki Njoroge", "Jepkosgei Kirui", "Wambui Githinji", "Omondi Ouma", "Cherono Langat", "Nyambura Kimani", "Kibet Rotich"],
  },
  {
    name: "Kano",
    lat: 12.0022,
    lng: 8.592,
    language: "ha",
    phone: () => `+234 80${digits(1)} ${digits(3)} ${digits(4)}`,
    officer: "Musa Abdullahi",
    farmers: ["Aisha Bello", "Ibrahim Sani", "Fatima Usman", "Abubakar Garba", "Hauwa Musa", "Yusuf Lawal", "Zainab Aliyu", "Sani Danjuma", "Maryam Idris", "Bashir Haruna", "Amina Yakubu", "Umar Shehu", "Halima Abdullahi", "Nasiru Tanko", "Rabi Isah"],
  },
  {
    name: "Kaolack",
    lat: 14.1652,
    lng: -16.0726,
    language: "fr",
    phone: () => `+221 77 ${digits(3)} ${digits(2)} ${digits(2)}`,
    officer: "Aminata Diop",
    farmers: ["Fatou Ndiaye", "Moussa Sarr", "Awa Fall", "Cheikh Diallo", "Mariama Ba", "Ousmane Faye", "Khady Sow", "Ibrahima Gueye", "Ndeye Cisse", "Mamadou Diouf", "Astou Mbaye", "Abdoulaye Seck", "Coumba Thiam", "Modou Ndour", "Bineta Kane"],
  },
  {
    name: "Ashanti",
    lat: 6.6885,
    lng: -1.6244,
    language: "en",
    phone: () => `+233 24 ${digits(3)} ${digits(4)}`,
    officer: "Kwame Mensah",
    farmers: ["Akosua Boateng", "Kofi Asante", "Ama Owusu", "Yaw Mensah", "Abena Osei", "Kwabena Darko", "Efua Appiah", "Kwaku Agyeman", "Adwoa Frimpong", "Kojo Antwi", "Afia Ofori", "Kwesi Amoah", "Yaa Asantewaa", "Fiifi Acheampong", "Esi Sarpong"],
  },
];

// Farmer messages per language, with the triage result an AI would produce.
type Template = {
  raw: string;
  category: Category;
  urgency: Urgency;
  summary: string;
  reply: string;
  confidence: number;
};

const T = (
  category: Category,
  urgency: Urgency,
  confidence: number,
  raw: string,
  summary: string,
  reply: string,
): Template => ({ category, urgency, confidence, raw, summary, reply });

const TEMPLATES: Record<RegionSeed["language"], Template[]> = {
  sw: [
    T("pest", "high", 0.93, "Viwavi jeshi wamevamia shamba langu la mahindi, majani yanaliwa sana. Nifanye nini haraka?", "Fall armyworm attacking maize field; leaves heavily eaten. Farmer requests urgent control advice.", "Pole! Nyunyizia dawa iliyoidhinishwa asubuhi mapema. Afisa wa kilimo atakupigia leo. Kagua mimea kila siku."),
    T("seed", "medium", 0.88, "Mbegu za mahindi zinazostahimili ukame zinapatikana wapi karibu na Nakuru?", "Asks where to buy drought-tolerant maize seed near Nakuru.", "Mbegu zilizothibitishwa zinapatikana kwa wauzaji walioidhinishwa Nakuru. Tutakutumia orodha kwa SMS."),
    T("advice", "low", 0.9, "Ni wakati gani mzuri wa kuweka mbolea ya pili kwenye mahindi?", "Asks best timing for second fertilizer (top-dressing) application on maize.", "Weka mbolea ya pili mahindi yakiwa na majani 6-8, wiki 4-6 baada ya kupanda, udongo ukiwa na unyevu."),
    T("pest", "medium", 0.71, "Nyanya zangu zina madoa meusi kwenye majani na zinanyauka.", "Tomato leaves have black spots and plants are wilting; possible blight.", "Huenda ni ukungu. Ondoa majani yaliyoathirika, usimwagilie juu ya majani. Afisa atakushauri zaidi."),
    T("other", "low", 0.84, "Asante kwa ujumbe wa msimu. Mkutano wa wakulima ni lini?", "Thanks for seasonal message; asks when the next farmer meeting is.", "Karibu! Mkutano ujao wa wakulima utatangazwa wiki hii kwa SMS. Asante kwa kufuatilia."),
    T("advice", "medium", 0.79, "Mvua imechelewa, nipande sasa au nisubiri?", "Rains are late; farmer asks whether to plant now or wait.", "Subiri udongo uwe na unyevu wa kina cha sm 15 baada ya mvua. Kupanda mapema kunaweza kupoteza mbegu."),
    T("pest", "high", 0.86, "Nzige wameonekana karibu na shamba letu, ni wengi sana!", "Large locust swarm spotted near the farm; urgent alert.", "Asante kwa taarifa! Timu ya kudhibiti nzige imejulishwa. Usinyunyizie dawa mwenyewe. Afisa atakupigia leo."),
  ],
  ha: [
    T("pest", "high", 0.91, "Tsutsotsi sun mamaye gonar masara ta, suna cin ganye sosai. Me zan yi?", "Armyworms overrunning maize farm and eating leaves heavily; asks what to do.", "Ka fesa maganin kwari da aka amince da shi da safe. Jami'in noma zai kira ka yau. Ka duba gona kowace rana."),
    T("seed", "medium", 0.87, "Ina zan samu irin gero mai jure fari a Kano?", "Asks where to get drought-resistant millet seed in Kano.", "Ana samun ingantaccen iri a wuraren sayarwa da aka amince a Kano. Za mu turo maka jerinsu ta SMS."),
    T("advice", "low", 0.85, "Yaushe ya kamata in sa taki a gonar dawa?", "Asks when to apply fertilizer on sorghum farm.", "Ka sa taki makonni 2-3 bayan shuka, sannan na biyu kafin fitar kai. Ka tabbata kasa na da danshi."),
    T("pest", "medium", 0.74, "Ganyen wake na sun yi rawaya kuma akwai kananan kwari a karkashinsu.", "Cowpea leaves turning yellow with small insects underneath; likely aphids.", "Watakila aphids ne. Ka fesa ruwan ganyen neem ko maganin da aka amince. Jami'i zai ziyarce ka."),
    T("advice", "medium", 0.8, "Ruwan sama ya tsaya, shin in sake shuka?", "Rain stopped after planting; farmer asks whether to replant.", "Kada ka sake shuka yanzu. Jira ruwan sama mai kyau. Za mu aiko da sanarwar yanayi a wannan makon."),
    T("other", "low", 0.82, "Na gode da sakon. Ina son shiga kungiyar manoma.", "Thanks for the message; wants to join a farmers' group.", "Madalla! Jami'in yankinku zai tuntube ka game da kungiyar manoma ta kusa da kai."),
    T("other", "high", 0.45, "gona ta duka ta lalace taimako", "Says the entire farm is destroyed and asks for help; cause unclear.", "Muna tausaya maka. Jami'in noma zai kira ka yau don sanin abin da ya faru da yadda za mu taimaka."),
  ],
  fr: [
    T("pest", "high", 0.94, "Les chenilles attaquent mon champ de mil, presque toutes les feuilles sont mangées. Aidez-moi vite.", "Caterpillars attacking millet field, nearly all leaves eaten; urgent help requested.", "Traitez tôt le matin avec un insecticide homologué. Un agent vous appelle aujourd'hui. Inspectez le champ chaque jour."),
    T("seed", "medium", 0.9, "Où trouver des semences d'arachide certifiées à Kaolack ?", "Asks where to find certified groundnut seed in Kaolack.", "Semences certifiées disponibles chez les distributeurs agréés de Kaolack. Nous vous envoyons la liste par SMS."),
    T("advice", "low", 0.89, "Quand faut-il récolter l'arachide ?", "Asks when to harvest groundnuts.", "Récoltez quand 70% des gousses sont mûres (intérieur foncé), soit 90 à 120 jours après semis selon la variété."),
    T("advice", "medium", 0.76, "Mon sol est très sableux, quel engrais utiliser pour le mil ?", "Sandy soil; asks which fertilizer to use for millet.", "Apportez fumier ou compost avant semis, puis un peu de NPK 15-15-15 au démariage. Un agent peut tester votre sol."),
    T("pest", "medium", 0.68, "Des oiseaux mangent tout mon sorgho avant la récolte.", "Birds eating sorghum crop before harvest.", "Utilisez épouvantails et rubans réfléchissants, surveillez matin et soir, et récoltez dès maturité."),
    T("other", "low", 0.83, "Merci pour les conseils. Y a-t-il une formation ce mois-ci ?", "Thanks for advice; asks about training sessions this month.", "Merci ! Une formation est prévue ce mois-ci. Nous vous enverrons la date et le lieu par SMS."),
    T("seed", "high", 0.58, "Mes semences n'ont pas germé, j'ai tout perdu, la pluie arrive", "Seeds failed to germinate; farmer needs replacement seed before the rains.", "Désolé. Gardez le sac et le reçu. Un agent vous contacte aujourd'hui pour un remplacement avant les pluies."),
  ],
  en: [
    T("pest", "high", 0.95, "Black pod disease spreading fast on my cocoa trees. What should I spray?", "Black pod disease spreading quickly on cocoa trees; asks for spray recommendation.", "Remove infected pods now and spray an approved copper fungicide. Your officer will call today to advise on dosage."),
    T("seed", "medium", 0.9, "Where can I get improved cassava cuttings in Kumasi?", "Asks where to get improved cassava planting material in Kumasi.", "Certified cassava cuttings are available at the district agric office in Kumasi. We will SMS you the contact details."),
    T("advice", "low", 0.92, "How far apart should I plant maize?", "Asks recommended spacing for planting maize.", "Plant maize 75cm between rows and 25cm between plants, one seed per hole, for good yield and airflow."),
    T("advice", "medium", 0.66, "My plantain leaves are drying from the edges. Is it lack of water?", "Plantain leaves drying from edges; asks if caused by water shortage.", "Could be drought stress or leaf spot. Mulch around plants and water if you can. An officer can check this week."),
    T("pest", "medium", 0.85, "Weevils in my stored maize. How do I protect the rest?", "Weevils found in stored maize; asks how to protect remaining grain.", "Dry grain well and store in hermetic bags. Remove infested grain. Ask your officer about approved storage treatments."),
    T("other", "low", 0.88, "Thanks for the reminder messages, very helpful.", "Thanks the team for seasonal reminder messages.", "Thank you for the feedback! We will keep sending seasonal tips. Reply anytime if you need help."),
    T("other", "high", 0.55, "flood took everything farm gone what help", "Flooding destroyed the farm; asks what support is available.", "We are very sorry. Your officer will call today to record the damage and explain the support available."),
  ],
};

// Seasonal awareness SMS, tied to a planting -> pest -> harvest crop calendar.
const CAMPAIGNS: { region: number; daysAgo: number; body: string }[] = [
  { region: 0, daysAgo: 110, body: "Msimu wa kupanda mahindi umeanza. Tumia mbegu zilizothibitishwa na panda baada ya mvua ya kutosha." },
  { region: 1, daysAgo: 105, body: "Lokacin shuka ya zo. Ka yi amfani da ingantaccen iri kuma ka shuka bayan ruwan sama mai kyau." },
  { region: 2, daysAgo: 100, body: "Début des semis : utilisez des semences certifiées d'arachide et de mil. Semez après une pluie utile de 20 mm." },
  { region: 3, daysAgo: 95, body: "Cocoa season tip: prune and remove mistletoe now to reduce black pod risk when the rains peak." },
  { region: 0, daysAgo: 75, body: "Tahadhari: viwavi jeshi wameripotiwa. Kagua shamba lako kila wiki na ripoti mapema kwa afisa." },
  { region: 1, daysAgo: 60, body: "Lokacin sa taki na biyu ga dawa da gero. Ka sa taki lokacin da kasa ke da danshi." },
  { region: 2, daysAgo: 50, body: "Alerte chenilles : inspectez vos champs de mil deux fois par semaine et signalez toute attaque." },
  { region: 3, daysAgo: 40, body: "Fertilizer subsidy registration is open at district offices until month end. Bring your farmer ID." },
  { region: 0, daysAgo: 20, body: "Maandalizi ya mavuno: kausha mahindi vizuri kabla ya kuhifadhi ili kuzuia sumukuvu (aflatoxin)." },
  { region: 1, daysAgo: 10, body: "Shirin girbi: ka bushe hatsi sosai kafin ajiya. Yi amfani da buhunan ajiya masu rufewa." },
];

const REQUESTS_PER_REGION = [13, 13, 12, 12]; // 50 total

// ---------------------------------------------------------------------------

function must<T>(result: { data: T | null; error: { message: string } | null }, what: string): T {
  if (result.error || !result.data) throw new Error(`${what}: ${result.error?.message ?? "no data"}`);
  return result.data;
}

async function wipe() {
  // Children first. PostgREST requires a filter on delete, hence the no-op `not is null`.
  for (const table of ["requests", "campaign_messages", "farmers", "officers", "regions"] as const) {
    const { error } = await db.from(table).delete().not("id", "is", null);
    if (error) throw new Error(`wipe ${table}: ${error.message}`);
  }
}

function pickStatus(): Status {
  const r = rand();
  if (r < 0.08) return "new";
  if (r < 0.4) return "ai_drafted";
  if (r < 0.5) return "approved";
  return "sent";
}

async function main() {
  for (const tpls of Object.values(TEMPLATES)) {
    for (const t of tpls) {
      if (t.reply.length > 160) throw new Error(`Reply over 160 chars (${t.reply.length}): ${t.reply}`);
    }
  }

  console.log("Wiping tables…");
  await wipe();

  const regions = must(
    await db.from("regions").insert(REGIONS.map(({ name, lat, lng }) => ({ name, lat, lng }))).select(),
    "insert regions",
  );
  const regionId = (i: number) => regions.find((r) => r.name === REGIONS[i]!.name)!.id;

  const officers = must(
    await db.from("officers").insert(REGIONS.map((r, i) => ({ name: r.officer, region_id: regionId(i) }))).select(),
    "insert officers",
  );

  const farmers = must(
    await db
      .from("farmers")
      .insert(
        REGIONS.flatMap((r, i) =>
          r.farmers.map((name) => ({ name, phone: r.phone(), region_id: regionId(i), language: r.language })),
        ),
      )
      .select(),
    "insert farmers",
  );

  const requests: Database["public"]["Tables"]["requests"]["Insert"][] = [];
  REGIONS.forEach((r, i) => {
    const rid = regionId(i);
    const regionFarmers = farmers.filter((f) => f.region_id === rid);
    const officer = officers.find((o) => o.region_id === rid)!;
    const tpls = TEMPLATES[r.language];

    for (let n = 0; n < REQUESTS_PER_REGION[i]!; n++) {
      const t = tpls[n % tpls.length]!;
      const status = pickStatus();
      const open = status === "new" || status === "ai_drafted";
      // Open requests are recent (queue waiting time); resolved ones span the season (chart).
      const created = open ? now - between(0.3, 72) * HOUR : now - between(3, 120) * DAY;
      const triaged = status !== "new";
      const confidence = triaged
        ? Math.round(Math.min(0.99, Math.max(0.3, t.confidence + between(-0.04, 0.04))) * 100) / 100
        : null;

      requests.push({
        farmer_id: pick(regionFarmers).id,
        region_id: rid,
        raw_text: t.raw,
        language: triaged ? r.language : null,
        category: triaged ? t.category : null,
        urgency: triaged ? t.urgency : null,
        summary_en: triaged ? t.summary : null,
        draft_reply: triaged ? t.reply : null,
        confidence,
        needs_review: confidence !== null && confidence < 0.6,
        status,
        created_at: new Date(created).toISOString(),
        // Response times skew fast but with a long tail, so "% within 24h" is not 100%.
        approved_at: open ? null : new Date(created + between(1, 8) ** 2 * HOUR).toISOString(),
        approved_by: open ? null : officer.id,
      });
    }
  });
  must(await db.from("requests").insert(requests).select("id"), "insert requests");

  must(
    await db
      .from("campaign_messages")
      .insert(
        CAMPAIGNS.map((c) => {
          const sent = Math.round(between(1200, 4800));
          const failed = Math.round(sent * between(0.04, 0.14));
          return {
            region_id: regionId(c.region),
            body: c.body,
            sent_count: sent,
            delivered_count: sent - failed,
            failed_count: failed,
            sent_at: new Date(now - c.daysAgo * DAY).toISOString(),
          };
        }),
      )
      .select("id"),
    "insert campaign_messages",
  );

  console.log(
    `Seeded ${regions.length} regions, ${officers.length} officers, ${farmers.length} farmers, ` +
      `${requests.length} requests, ${CAMPAIGNS.length} campaign messages.`,
  );
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
