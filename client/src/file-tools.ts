/* pdf-lib is loaded ONLY when a PDF is actually built (performance
   pass 27 Dec 2026): it is one of the heaviest libraries in the app
   and nobody needs it to open the home page, check eligibility or
   read a Guide. First PDF action loads it once, then it is cached. */
let pdfLibPromise: Promise<typeof import("pdf-lib")> | null = null;
function loadPdfLib(): Promise<typeof import("pdf-lib")> {
  pdfLibPromise ??= import("pdf-lib");
  return pdfLibPromise;
}

// Everything in this module runs ONLY in the user's browser.
// No function here makes a network call or uploads anything.

export type RouteId = "study" | "work" | "visit" | "hajj" | "business" | "family" | "medical" | "transit";
export interface ChecklistItemDef {
  id: string; slug: string; en: string; ur: string; required: boolean; hintEn: string; hintUr: string;
}
export const ROUTES: { id: RouteId; en: string; ur: string; items: ChecklistItemDef[] }[] = [
  {
    id: "study", en: "Study", ur: "Study",
    items: [
      { id: "passport", slug: "Passport", en: "Passport (bio page + old visas)", ur: "Passport (bio page + puranay visas)", required: true, hintEn: "Valid for at least 6 months.", hintUr: "Kam az kam 6 mahinay valid ho." },
      { id: "cnic", slug: "National-ID", en: "National ID card (CNIC in Pakistan) (front + back)", ur: "National ID card (Pakistan mein CNIC) (front + back)", required: true, hintEn: "Scan both sides clearly.", hintUr: "Dono side saaf scan karein." },
      { id: "photo", slug: "Photo", en: "Passport-size photo", ur: "Passport-size photo", required: true, hintEn: "White background, recent photo.", hintUr: "White background, recent photo." },
      { id: "admission", slug: "Admission-Letter", en: "Admission / offer letter", ur: "Admission / offer letter", required: true, hintEn: "The university's official letter.", hintUr: "University ki official letter." },
      { id: "transcripts", slug: "Transcripts", en: "Transcripts + degrees (attested)", ur: "Transcripts + degrees (attested)", required: true, hintEn: "From matric to your last degree.", hintUr: "Matric se akhri degree tak." },
      { id: "ielts", slug: "IELTS", en: "IELTS / language certificate", ur: "IELTS / language certificate", required: false, hintEn: "Required if your route asks for it.", hintUr: "Agar route mangta hai to lazmi." },
      { id: "funds", slug: "Bank-Statement", en: "Bank statement / funds proof", ur: "Bank statement / funds proof", required: true, hintEn: "Real history, no sudden deposits.", hintUr: "Asli history, achanak deposit na ho." },
      { id: "sop", slug: "SOP", en: "SOP / motivation letter", ur: "SOP / motivation letter", required: false, hintEn: "Write the truth in your own words.", hintUr: "Apnay alfaaz mein sach likhein." },
      { id: "cv", slug: "CV", en: "CV", ur: "CV", required: false, hintEn: "One or two pages, clean format.", hintUr: "Ek ya do page, saaf format." },
      { id: "form", slug: "Visa-Form", en: "Visa form + appointment receipt", ur: "Visa form + appointment receipt", required: true, hintEn: "Filled on the official portal.", hintUr: "Official portal se bhara hua." },
      { id: "police", slug: "Police-Certificate", en: "Police character certificate", ur: "Police character certificate", required: false, hintEn: "Some countries ask for it.", hintUr: "Kuch countries mangtay hain." },
      { id: "medical", slug: "Medical", en: "Medical certificate", ur: "Medical certificate", required: false, hintEn: "If your route asks for it.", hintUr: "Agar route mangta hai." },
    ],
  },
  {
    id: "work", en: "Work / Job", ur: "Work / Job",
    items: [
      { id: "passport", slug: "Passport", en: "Passport (bio page + old visas)", ur: "Passport (bio page + puranay visas)", required: true, hintEn: "Valid for at least 6 months.", hintUr: "Kam az kam 6 mahinay valid ho." },
      { id: "cnic", slug: "National-ID", en: "National ID card (CNIC in Pakistan) (front + back)", ur: "National ID card (Pakistan mein CNIC) (front + back)", required: true, hintEn: "Scan both sides clearly.", hintUr: "Dono side saaf scan karein." },
      { id: "photo", slug: "Photo", en: "Passport-size photo", ur: "Passport-size photo", required: true, hintEn: "White background, recent photo.", hintUr: "White background, recent photo." },
      { id: "offer", slug: "Job-Offer", en: "Job offer / contract", ur: "Job offer / contract", required: true, hintEn: "Verify the Permission Number.", hintUr: "Permission Number verify karein." },
      { id: "cv", slug: "CV", en: "CV", ur: "CV", required: true, hintEn: "Write your skills and experience clearly.", hintUr: "Skills aur experience saaf likhein." },
      { id: "experience", slug: "Experience-Letters", en: "Experience letters", ur: "Experience letters", required: false, hintEn: "Letters from past jobs.", hintUr: "Purani jobs ke letters." },
      { id: "certificates", slug: "Certificates", en: "Education / skill certificates", ur: "Education / skill certificates", required: true, hintEn: "Trade test certificate too.", hintUr: "Trade test certificate bhi." },
      { id: "protector", slug: "Protector", en: "Protector stamp papers", ur: "Protector stamp papers", required: false, hintEn: "After the BEOE process.", hintUr: "BEOE process ke baad." },
      { id: "medical", slug: "Medical", en: "Medical certificate", ur: "Medical certificate", required: true, hintEn: "From an approved centre.", hintUr: "Approved centre se." },
      { id: "police", slug: "Police-Certificate", en: "Police character certificate", ur: "Police character certificate", required: false, hintEn: "Some countries ask for it.", hintUr: "Kuch countries mangtay hain." },
      { id: "form", slug: "Visa-Form", en: "Visa form + receipts", ur: "Visa form + receipts", required: true, hintEn: "Through the official channel.", hintUr: "Official channel se." },
    ],
  },
  {
    id: "visit", en: "Visit", ur: "Visit",
    items: [
      { id: "passport", slug: "Passport", en: "Passport (bio page + old visas)", ur: "Passport (bio page + puranay visas)", required: true, hintEn: "Usually valid at least 6 months.", hintUr: "Aam tor par kam az kam 6 mahinay valid ho." },
      { id: "cnic", slug: "National-ID", en: "National ID card (CNIC in Pakistan) (front + back)", ur: "National ID card (Pakistan mein CNIC) (front + back)", required: true, hintEn: "Scan both sides clearly.", hintUr: "Dono side saaf scan karein." },
      { id: "photo", slug: "Photo", en: "Passport-size photo", ur: "Passport-size photo", required: true, hintEn: "Use the exact official size/background.", hintUr: "Bilkul official size/background use karein." },
      { id: "funds", slug: "Bank-Statement", en: "Bank statement / funds proof", ur: "Bank statement / funds proof", required: true, hintEn: "Real history; no sudden deposits.", hintUr: "Asli history; achanak deposit na ho." },
      { id: "itinerary", slug: "Travel-Plan", en: "Travel plan / itinerary", ur: "Travel plan / itinerary", required: true, hintEn: "Dates, cities and return plan must match.", hintUr: "Dates, sheher aur wapsi plan match karein." },
      { id: "stay", slug: "Stay-Proof", en: "Hotel booking or invitation", ur: "Hotel booking ya invitation", required: false, hintEn: "Only genuine, verifiable bookings/invitations.", hintUr: "Sirf asli, verifiable booking/invitation." },
      { id: "insurance", slug: "Travel-Insurance", en: "Travel insurance", ur: "Travel insurance", required: false, hintEn: "Required for Schengen and some other routes.", hintUr: "Schengen aur kuch routes mein lazmi hai." },
      { id: "ties", slug: "Home-Ties", en: "Job / family / property ties", ur: "Job / family / property ties", required: false, hintEn: "Honest proof you will return home.", hintUr: "Wapsi ka sachha saboot." },
      { id: "form", slug: "Visa-Form", en: "Visa form + appointment receipt", ur: "Visa form + appointment receipt", required: true, hintEn: "Filled on the official portal.", hintUr: "Official portal se bhara hua." },
    ],
  },
  {
    id: "hajj", en: "Hajj & Umrah", ur: "Hajj & Umrah",
    items: [
      { id: "passport", slug: "Passport", en: "Passport (bio page)", ur: "Passport (bio page)", required: true, hintEn: "Check the official validity rule for your route.", hintUr: "Apne route ka official validity rule check karein." },
      { id: "cnic", slug: "National-ID", en: "National ID card (CNIC in Pakistan) (front + back)", ur: "National ID card (Pakistan mein CNIC) (front + back)", required: true, hintEn: "Scan both sides clearly.", hintUr: "Dono side saaf scan karein." },
      { id: "photo", slug: "Photo", en: "Passport-size photo", ur: "Passport-size photo", required: true, hintEn: "Recent photo, official size/background.", hintUr: "Recent photo, official size/background." },
      { id: "vaccination", slug: "Vaccination", en: "Vaccination / health certificate", ur: "Vaccination / health certificate", required: true, hintEn: "Only the vaccines the official rules ask for.", hintUr: "Sirf wohi vaccines jo official rules mangain." },
      { id: "booking", slug: "Official-Booking", en: "Official booking / package proof", ur: "Official booking / package proof", required: true, hintEn: "Must appear in Pak Hajj app / Nusuk where required.", hintUr: "Jahan lazmi ho, Pak Hajj app / Nusuk mein nazar aana chahiye." },
      { id: "payment", slug: "Payment-Receipt", en: "Official payment receipt", ur: "Official payment receipt", required: false, hintEn: "Pay only through the official system.", hintUr: "Payment sirf official system se karein." },
      { id: "family", slug: "Family-Papers", en: "Family / relationship papers", ur: "Family / relationship papers", required: false, hintEn: "If travelling with family and asked officially.", hintUr: "Agar family ke saath hain aur officially manga jaye." },
    ],
  },
  {
    id: "business", en: "Business", ur: "Business / Karobar",
    items: [
      { id: "passport", slug: "Passport", en: "Passport (bio page + old visas)", ur: "Passport (bio page + puranay visas)", required: true, hintEn: "Valid for at least 6 months.", hintUr: "Kam az kam 6 mahinay valid ho." },
      { id: "invitation", slug: "Host-Invitation", en: "Host-company invitation", ur: "Host company invitation", required: true, hintEn: "Purpose, dates, host address, who pays.", hintUr: "Maqsad, dates, host address, kon pay karega." },
      { id: "company", slug: "Company-Papers", en: "Your company papers / employer letter", ur: "Apni company papers / employer letter", required: true, hintEn: "Registration, tax, your role proof.", hintUr: "Registration, tax, apna role saboot." },
      { id: "event", slug: "Event-Registration", en: "Event / meeting registration", ur: "Event / meeting registration", required: false, hintEn: "Conference or trade-fair proof.", hintUr: "Conference ya trade-fair saboot." },
      { id: "funds", slug: "Bank-Statement", en: "Bank statement / funds proof", ur: "Bank statement / funds proof", required: true, hintEn: "Real history, no sudden deposits.", hintUr: "Asli history, achanak deposit na ho." },
      { id: "insurance", slug: "Travel-Insurance", en: "Travel insurance", ur: "Travel insurance", required: false, hintEn: "Required for Schengen and some routes.", hintUr: "Schengen aur kuch routes mein lazmi hai." },
      { id: "form", slug: "Visa-Form", en: "Visa form + appointment receipt", ur: "Visa form + appointment receipt", required: true, hintEn: "Filled on the official portal.", hintUr: "Official portal se bhara hua." },
    ],
  },
  {
    id: "family", en: "Family / Spouse", ur: "Family / Spouse",
    items: [
      { id: "passport", slug: "Passport", en: "Passport (bio page + old visas)", ur: "Passport (bio page + puranay visas)", required: true, hintEn: "Valid for at least 6 months.", hintUr: "Kam az kam 6 mahinay valid ho." },
      { id: "relationship", slug: "Relationship-Proof", en: "Relationship proof (marriage / birth certificates)", ur: "Rishta saboot (marriage / birth certificates)", required: true, hintEn: "Attested/translated where officially asked.", hintUr: "Jahan officially manga jaye, attested/translated." },
      { id: "sponsor", slug: "Sponsor-Status", en: "Sponsor status proof (citizen / PR / visa)", ur: "Sponsor status saboot (citizen / PR / visa)", required: true, hintEn: "Host passport/residence proof.", hintUr: "Host passport/residence saboot." },
      { id: "invitation", slug: "Invitation", en: "Invitation + host address", ur: "Invitation + host address", required: false, hintEn: "Where you will stay.", hintUr: "Jahan aap rahenge." },
      { id: "funds", slug: "Income-Funds", en: "Income / funds proof", ur: "Income / funds saboot", required: true, hintEn: "Sponsor and/or your real income.", hintUr: "Sponsor aur/ya aap ki asli income." },
      { id: "language", slug: "Language-Test", en: "Language test result", ur: "Language test result", required: false, hintEn: "If your route asks for it.", hintUr: "Agar route mangta hai." },
      { id: "form", slug: "Visa-Form", en: "Visa form + receipts", ur: "Visa form + receipts", required: true, hintEn: "Through the official channel.", hintUr: "Official channel se." },
    ],
  },
  {
    id: "medical", en: "Medical", ur: "Medical / Ilaaj",
    items: [
      { id: "passport", slug: "Passport", en: "Passport (bio page + old visas)", ur: "Passport (bio page + puranay visas)", required: true, hintEn: "Valid for at least 6 months.", hintUr: "Kam az kam 6 mahinay valid ho." },
      { id: "hospital", slug: "Hospital-Letter", en: "Hospital appointment / acceptance letter + cost estimate", ur: "Hospital appointment / acceptance letter + cost estimate", required: true, hintEn: "Patient, treatment, acceptance, estimated cost.", hintUr: "Mareez, ilaaj, acceptance, estimated cost." },
      { id: "records", slug: "Medical-Records", en: "Medical records + doctor referral", ur: "Medical records + doctor referral", required: true, hintEn: "Translated if required.", hintUr: "Agar lazmi ho to translated." },
      { id: "funds", slug: "Bank-Statement", en: "Funds proof (treatment + stay + return)", ur: "Funds saboot (ilaaj + stay + wapsi)", required: true, hintEn: "Cover the full estimated cost.", hintUr: "Poori estimated cost cover karein." },
      { id: "companion", slug: "Companion-Documents", en: "Companion documents", ur: "Saath walay ke documents", required: false, hintEn: "If travelling together.", hintUr: "Agar saath ja rahe hain." },
      { id: "insurance", slug: "Insurance-Sponsor", en: "Insurance / sponsor letter", ur: "Insurance / sponsor letter", required: false, hintEn: "Only real, verifiable cover.", hintUr: "Sirf asli, verifiable cover." },
      { id: "form", slug: "Visa-Form", en: "Visa form + receipts", ur: "Visa form + receipts", required: true, hintEn: "Through the official channel.", hintUr: "Official channel se." },
    ],
  },
  {
    id: "transit", en: "Transit", ur: "Transit / Guzarna",
    items: [
      { id: "passport", slug: "Passport", en: "Passport (bio page + old visas)", ur: "Passport (bio page + puranay visas)", required: true, hintEn: "Valid for the whole journey.", hintUr: "Pooray safar ke liye valid ho." },
      { id: "ticket", slug: "Onward-Ticket", en: "Confirmed onward ticket + full itinerary", ur: "Confirmed onward ticket + poora itinerary", required: true, hintEn: "Shows you leave within the transit limit.", hintUr: "Dikhaye ke transit limit mein nikal jayenge." },
      { id: "destination-visa", slug: "Destination-Visa", en: "Destination visa (where required)", ur: "Manzil ka visa (jahan lazmi ho)", required: false, hintEn: "Proof you can enter the final country.", hintUr: "Saboot ke aakhri mulk mein enter kar sakte hain." },
      { id: "funds", slug: "Bank-Statement", en: "Funds proof for the stop", ur: "Stop ke liye funds saboot", required: false, hintEn: "For hotel/food during the stop.", hintUr: "Stop ke hotel/khanay ke liye." },
      { id: "hotel", slug: "Hotel-Booking", en: "Hotel booking (if leaving airport)", ur: "Hotel booking (agar airport se bahir jana hai)", required: false, hintEn: "Genuine booking matching stop dates.", hintUr: "Asli booking, stop dates ke mutabiq." },
      { id: "form", slug: "Visa-Form", en: "Transit visa form + receipts", ur: "Transit visa form + receipts", required: false, hintEn: "If your passport needs a transit visa.", hintUr: "Agar passport ko transit visa chahiye." },
    ],
  },
];

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}
export function slugifyName(name: string): string {
  const base = name.replace(/\.[^.]+$/, "");
  const clean = base.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
  return clean || "Document";
}
export function renamedName(index: number, slug: string, ext: string): string {
  return `${String(index + 1).padStart(2, "0")}_${slug}.${ext.replace(/^\./, "").toLowerCase()}`;
}
export const yieldToUi = () => new Promise<void>((r) => setTimeout(r, 0));

export interface MergeEntry {
  name: string; // display / renamed name
  kind: "pdf" | "image";
  bytes: Uint8Array; // pdf bytes, or jpg/png bytes for images
  imageType?: "jpg" | "png";
  rotation: number; // extra degrees for pdf pages
}

/** Merge PDFs + images (as A4 pages) into one ordered PDF, locally. */
export async function mergeToPdf(
  entries: MergeEntry[],
  opts: { coverTitle?: string; coverLines?: string[]; onProgress?: (done: number, total: number) => void; cancelled?: () => boolean },
): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, degrees, rgb } = await loadPdfLib();
  const out = await PDFDocument.create();
  out.setTitle(opts.coverTitle ?? "Visa Application File");
  out.setProducer("Local File Builder (documents never left this device)");
  if (opts.coverTitle) {
    const font = await out.embedFont(StandardFonts.HelveticaBold);
    const regular = await out.embedFont(StandardFonts.Helvetica);
    const page = out.addPage([595, 842]);
    page.drawRectangle({ x: 0, y: 742, width: 595, height: 100, color: rgb(0.04, 0.11, 0.2) });
    page.drawText("VISA APPLICATION FILE", { x: 48, y: 790, size: 13, font, color: rgb(0.85, 0.7, 0.23) });
    page.drawText(opts.coverTitle.slice(0, 60), { x: 48, y: 762, size: 20, font, color: rgb(1, 1, 1) });
    let y = 700;
    for (const line of opts.coverLines ?? []) {
      page.drawText(line.slice(0, 92), { x: 48, y, size: 11, font: regular, color: rgb(0.15, 0.2, 0.3) });
      y -= 20;
    }
    y -= 12;
    page.drawText("Contents (in order):", { x: 48, y, size: 12, font, color: rgb(0.04, 0.11, 0.2) });
    y -= 22;
    entries.forEach((e, i) => {
      if (y < 60) return;
      page.drawText(`${String(i + 1).padStart(2, "0")}.  ${e.name}`.slice(0, 92), { x: 48, y, size: 10.5, font: regular, color: rgb(0.2, 0.25, 0.35) });
      y -= 15.5;
    });
  }
  let done = 0;
  for (const entry of entries) {
    if (opts.cancelled?.()) throw new Error("CANCELLED");
    if (entry.kind === "pdf") {
      const src = await PDFDocument.load(entry.bytes, { ignoreEncryption: false });
      const pages = await out.copyPages(src, src.getPageIndices());
      for (const p of pages) {
        if (entry.rotation) p.setRotation(degrees((p.getRotation().angle + entry.rotation) % 360));
        out.addPage(p);
      }
    } else {
      const img = entry.imageType === "png" ? await out.embedPng(entry.bytes) : await out.embedJpg(entry.bytes);
      const page = out.addPage([595, 842]);
      const margin = 36;
      const scale = Math.min((595 - margin * 2) / img.width, (842 - margin * 2) / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      page.drawImage(img, { x: (595 - w) / 2, y: (842 - h) / 2, width: w, height: h });
    }
    done += 1;
    opts.onProgress?.(done, entries.length);
    await yieldToUi();
  }
  return out.save({ useObjectStreams: true });
}

export async function pdfPageCount(bytes: Uint8Array): Promise<number> {
  const { PDFDocument } = await loadPdfLib();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: false });
  return doc.getPageCount();
}

/** Re-save a PDF with object streams; sometimes smaller. Returns new bytes. */
export async function recompressPdf(bytes: Uint8Array): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: false });
  return doc.save({ useObjectStreams: true });
}

export async function rotatePdf(bytes: Uint8Array, degreesToAdd: number): Promise<Uint8Array> {
  const { PDFDocument, degrees } = await loadPdfLib();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: false });
  for (const p of doc.getPages()) p.setRotation(degrees((p.getRotation().angle + degreesToAdd) % 360));
  return doc.save({ useObjectStreams: true });
}

/** Split a PDF into one PDF per page, locally. */
export async function splitPdfPages(bytes: Uint8Array): Promise<Uint8Array[]> {
  const { PDFDocument } = await loadPdfLib();
  const src = await PDFDocument.load(bytes, { ignoreEncryption: false });
  const out: Uint8Array[] = [];
  for (let i = 0; i < src.getPageCount(); i++) {
    const doc = await PDFDocument.create();
    const [page] = await doc.copyPages(src, [i]);
    if (page) doc.addPage(page);
    out.push(await doc.save({ useObjectStreams: true }));
    await yieldToUi();
  }
  return out;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const b of bytes) crc = (CRC_TABLE[(crc ^ b) & 0xff] ?? 0) ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** Build a ZIP locally (store method — PDFs/JPGs are already compressed). */
export async function makeZip(files: { name: string; bytes: Uint8Array }[], checklistText: string | null): Promise<Blob> {
  const all = checklistText === null ? [...files] : [{ name: "00_Checklist.txt", bytes: new TextEncoder().encode(checklistText) }, ...files];
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const now = new Date();
  const dosTime = ((now.getHours() & 31) << 11) | ((now.getMinutes() & 63) << 5) | ((now.getSeconds() >> 1) & 31);
  const dosDate = (((now.getFullYear() - 1980) & 127) << 9) | (((now.getMonth() + 1) & 15) << 5) | (now.getDate() & 31);
  for (const f of all) {
    const nameBytes = new TextEncoder().encode(f.name);
    const crc = crc32(f.bytes);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // UTF-8 names
    local.setUint16(8, 0, true); // store
    local.setUint16(10, dosTime, true);
    local.setUint16(12, dosDate, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, f.bytes.length, true);
    local.setUint32(22, f.bytes.length, true);
    local.setUint16(26, nameBytes.length, true);
    local.setUint16(28, 0, true);
    chunks.push(new Uint8Array(local.buffer), nameBytes, f.bytes);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true);
    cen.setUint16(4, 20, true);
    cen.setUint16(6, 20, true);
    cen.setUint16(8, 0x0800, true);
    cen.setUint16(10, 0, true);
    cen.setUint16(12, dosTime, true);
    cen.setUint16(14, dosDate, true);
    cen.setUint32(16, crc, true);
    cen.setUint32(20, f.bytes.length, true);
    cen.setUint32(24, f.bytes.length, true);
    cen.setUint16(28, nameBytes.length, true);
    cen.setUint32(42, offset, true);
    central.push(new Uint8Array(cen.buffer), nameBytes);
    offset += 30 + nameBytes.length + f.bytes.length;
    await yieldToUi();
  }
  const centralSize = central.reduce((sum, c) => sum + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, all.length, true);
  end.setUint16(10, all.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...chunks, ...central, new Uint8Array(end.buffer)] as BlobPart[], { type: "application/zip" });
}

/** Print-friendly checklist as a clean local PDF. */
export async function checklistPdf(title: string, lines: { text: string; done: boolean }[]): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await loadPdfLib();
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  let page = doc.addPage([595, 842]);
  let y = 790;
  page.drawText(title.slice(0, 64), { x: 48, y, size: 17, font, color: rgb(0.04, 0.11, 0.2) });
  y -= 26;
  page.drawText("Documents were prepared on the user's own device. Upload them yourself on the official portal only.", { x: 48, y, size: 9.5, font: regular, color: rgb(0.35, 0.4, 0.5) });
  y -= 34;
  for (const line of lines) {
    if (y < 56) { page = doc.addPage([595, 842]); y = 790; }
    page.drawRectangle({ x: 48, y: y - 2, width: 13, height: 13, borderColor: rgb(0.1, 0.2, 0.35), borderWidth: 1, color: line.done ? rgb(0.05, 0.49, 0.42) : rgb(1, 1, 1) });
    if (line.done) page.drawText("X", { x: 51.5, y: y + 1, size: 9, font, color: rgb(1, 1, 1) });
    page.drawText(line.text.slice(0, 88), { x: 72, y, size: 11, font: regular, color: rgb(0.12, 0.17, 0.27) });
    y -= 24;
  }
  return doc.save({ useObjectStreams: true });
}

/** Clean professional text PDF (proposal / CV / SOP / guide), made locally.
 *  Headings: lines starting "# " = H1, "## " = H2, "### " = H3.
 *  Body 11pt with 16.5pt line spacing; paragraph spacing; page numbers.
 *  Standard PDF fonts cannot draw Urdu/Arabic script — unsupported characters
 *  are replaced with "?" and the caller should offer the .txt export too. */
export async function textDocumentPdf(title: string, body: string, opts?: { testMark?: boolean }): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await loadPdfLib();
  const doc = await PDFDocument.create();
  doc.setTitle(title);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const clean = (s: string) => s.replace(/[^\x20-\x7E£€–—‘’“”•·]/g, "?");
  const wrap = (text: string, font: typeof regular, size: number, maxWidth: number): string[] => {
    const words = clean(text).split(/\s+/).filter(Boolean);
    if (words.length === 0) return [""];
    const lines: string[] = [];
    let line = "";
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (font.widthOfTextAtSize(next, size) > maxWidth && line) { lines.push(line); line = w; }
      else line = next;
    }
    if (line) lines.push(line);
    return lines;
  };
  let page = doc.addPage([595, 842]);
  let pageNo = 1;
  let y = 786;
  const footer = () => {
    page.drawText(`${opts?.testMark ? "TEST SAMPLE - " : ""}${clean(title).slice(0, 60)}  |  Page ${pageNo}`, {
      x: 48, y: 36, size: 9, font: regular, color: rgb(0.35, 0.4, 0.5),
    });
  };
  const newPage = () => { footer(); page = doc.addPage([595, 842]); pageNo++; y = 786; };
  if (opts?.testMark) {
    page.drawText("TEST SAMPLE - NOT A REAL APPLICATION", { x: 48, y, size: 13, font: bold, color: rgb(0.65, 0.12, 0.09) });
    y -= 30;
  }
  for (const rawLine of body.split("\n")) {
    const line = rawLine.trimEnd();
    if (!line.trim()) { y -= 10; continue; }
    const level = line.startsWith("### ") ? 3 : line.startsWith("## ") ? 2 : line.startsWith("# ") ? 1 : 0;
    const text = level ? line.slice(level + 1) : line;
    const size = level === 1 ? 18 : level === 2 ? 14.5 : level === 3 ? 12.5 : 11;
    const font = level ? bold : regular;
    const leading = level === 1 ? 24 : level === 2 ? 20 : level === 3 ? 18 : 16.5;
    if (level) y -= level === 1 ? 10 : 8;
    for (const part of wrap(text, font, size, 499)) {
      if (y < 64) newPage();
      page.drawText(part, { x: 48, y, size, font, color: level ? rgb(0.04, 0.11, 0.2) : rgb(0.12, 0.17, 0.27) });
      y -= leading;
    }
    if (level) y -= 4;
  }
  footer();
  return doc.save({ useObjectStreams: true });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/* ---------- Client-side encrypted vault (true end-to-end) ----------
   Notes are encrypted in the browser with a random data key. That key is
   wrapped by a key derived from the user's PIN, and separately by a key
   derived from a recovery key shown once at setup. The server only ever
   stores ciphertext it cannot read. */
const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = (bytes: Uint8Array) => {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
};
const unb64 = (s: string) => {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};
async function deriveKek(secret: string, salt: Uint8Array): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey("raw", enc.encode(secret), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations: 150_000 },
    base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"],
  );
}
interface Wrap { salt: string; iv: string; wrapped: string }
async function wrapKey(dataKeyRaw: Uint8Array, secret: string): Promise<Wrap> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const kek = await deriveKek(secret, salt);
  const wrapped = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as BufferSource }, kek, dataKeyRaw as BufferSource);
  return { salt: b64(salt), iv: b64(iv), wrapped: b64(new Uint8Array(wrapped)) };
}
async function unwrapKey(wrap: Wrap, secret: string): Promise<Uint8Array> {
  const kek = await deriveKek(secret, unb64(wrap.salt));
  const raw = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: unb64(wrap.iv) as BufferSource }, kek, unb64(wrap.wrapped) as BufferSource,
  );
  return new Uint8Array(raw);
}
export interface VaultBlob { v: 2; iv: string; data: string; pin: Wrap; rec: Wrap }
export function makeVaultRecoveryKey(): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  const chars = [...bytes].map((b) => alphabet[b % alphabet.length] ?? "A");
  return [0, 5, 10, 15].map((i) => chars.slice(i, i + 5).join("")).join("-");
}
const normalizeSecret = (s: string) => s.replace(/[^A-Za-z0-9]/g, "").toUpperCase();

export async function encryptVault(plaintext: string, pin: string, recoveryKey: string): Promise<string> {
  const dataKeyRaw = crypto.getRandomValues(new Uint8Array(32));
  const dataKey = await crypto.subtle.importKey("raw", dataKeyRaw as BufferSource, "AES-GCM", false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as BufferSource }, dataKey, enc.encode(plaintext));
  const blob: VaultBlob = {
    v: 2, iv: b64(iv), data: b64(new Uint8Array(data)),
    pin: await wrapKey(dataKeyRaw, pin),
    rec: await wrapKey(dataKeyRaw, normalizeSecret(recoveryKey)),
  };
  return JSON.stringify(blob);
}
/** Re-encrypt with a (possibly new) PIN while keeping the same recovery key. */
export async function reencryptVault(plaintext: string, pin: string, recoveryKey: string): Promise<string> {
  return encryptVault(plaintext, pin, recoveryKey);
}
export async function decryptVault(ciphertext: string, secret: string, via: "pin" | "recovery"): Promise<string> {
  const blob = JSON.parse(ciphertext) as VaultBlob;
  if (blob.v !== 2) throw new Error("UNSUPPORTED_VAULT");
  const dataKeyRaw = await unwrapKey(via === "pin" ? blob.pin : blob.rec, via === "pin" ? secret : normalizeSecret(secret));
  const dataKey = await crypto.subtle.importKey("raw", dataKeyRaw as BufferSource, "AES-GCM", false, ["decrypt"]);
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: unb64(blob.iv) as BufferSource }, dataKey, unb64(blob.data) as BufferSource,
  );
  return dec.decode(plain);
}

/** Unlock returning the data key so notes can be re-saved without the recovery key. */
export async function unlockVault(ciphertext: string, secret: string, via: "pin" | "recovery"): Promise<{ text: string; dataKeyB64: string }> {
  const blob = JSON.parse(ciphertext) as VaultBlob;
  if (blob.v !== 2) throw new Error("UNSUPPORTED_VAULT");
  const dataKeyRaw = await unwrapKey(via === "pin" ? blob.pin : blob.rec, via === "pin" ? secret : normalizeSecret(secret));
  const dataKey = await crypto.subtle.importKey("raw", dataKeyRaw as BufferSource, "AES-GCM", false, ["decrypt"]);
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: unb64(blob.iv) as BufferSource }, dataKey, unb64(blob.data) as BufferSource,
  );
  return { text: dec.decode(plain), dataKeyB64: b64(dataKeyRaw) };
}

/** Re-encrypt notes with the same data key; recovery wrap from the old blob stays valid. */
export async function encryptVaultWithKey(plaintext: string, dataKeyB64: string, pin: string, existingCiphertext: string): Promise<string> {
  const old = JSON.parse(existingCiphertext) as VaultBlob;
  const dataKeyRaw = unb64(dataKeyB64);
  const dataKey = await crypto.subtle.importKey("raw", dataKeyRaw as BufferSource, "AES-GCM", false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as BufferSource }, dataKey, enc.encode(plaintext));
  const blob: VaultBlob = {
    v: 2, iv: b64(iv), data: b64(new Uint8Array(data)),
    pin: await wrapKey(dataKeyRaw, pin), rec: old.rec,
  };
  return JSON.stringify(blob);
}


/* ---------- Professional CV PDF (country-aware, local only) ----------
   Executive single-column design to current ATS/recruiter standards
   (researched 17 Dec 2026, sources in DATA-PLAN.md): white A4 page,
   18mm margins, Helvetica (Arial-metric, ATS-safe) 10.5pt body,
   restrained deep-navy + slate palette, hairline rules, standard
   section headings, plain-text skills/languages — no coloured bands,
   pill tags, icons, skill bars or other decoration. */
export interface CvPdfSection {
  title: string; body?: string; bullets?: string[]; tags?: string[];
  kind?: "text" | "entries" | "skills" | "languages";
}
export interface CvPdfData {
  name: string; headline: string; contact: string[]; countryLabel: string; purposeLabel: string;
  dateLabel: string; keyFacts: { label: string; value: string }[]; sections: CvPdfSection[];
  footerNote: string; photoBytes?: Uint8Array | null; photoKind?: "jpg" | "png" | null; testMark?: boolean;
}
export async function designedCvPdf(cv: CvPdfData): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, clip, endPath, popGraphicsState,
    pushGraphicsState, rectangle, rgb, setCharacterSpacing } = await loadPdfLib();
  const doc = await PDFDocument.create();
  doc.setTitle(`${cv.testMark ? "TEST SAMPLE - " : ""}CV - ${cv.name || "Applicant"}`);
  doc.setAuthor(cleanAuthor(cv.name));
  doc.setSubject(`${cv.countryLabel} ${cv.purposeLabel} CV`);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const italic = await doc.embedFont(StandardFonts.HelveticaOblique);
  function cleanAuthor(t: string) { return t.replace(/[^\x20-\x7E]/g, "").trim() || "Applicant"; }
  const clean = (t: string) => t.replace(/[^\x20-\x7E£€–—‘’“”•·]/g, "?");
  // Restrained corporate palette: deep navy, slate, hairline grey.
  const navy = rgb(0.075, 0.16, 0.24);       // #13293d
  const slate = rgb(0.24, 0.33, 0.4);        // #3d5466
  const ink = rgb(0.13, 0.16, 0.19);         // #21292f
  const grey = rgb(0.38, 0.43, 0.47);        // #616e78
  const hairline = rgb(0.78, 0.82, 0.85);    // #c7d1d9
  const testRed = rgb(0.62, 0.16, 0.13);
  const PAGE_W = 595, PAGE_H = 842, M = 52, W = PAGE_W - M * 2; // 18mm margins
  const BODY = 10.5, LEAD = 14.4;
  const widthOf = (text: string, font: typeof regular, size: number, spacing = 0) =>
    font.widthOfTextAtSize(text, size) + spacing * Math.max(0, text.length - 1);
  const wrap = (text: string, font: typeof regular, size: number, maxWidth: number, spacing = 0): string[] => {
    const words = clean(text).split(/\s+/).filter(Boolean); const lines: string[] = []; let line = "";
    const pushLong = (word: string) => {
      // Break over-long tokens (emails, URLs) so nothing ever clips.
      let rest = word;
      while (widthOf(rest, font, size, spacing) > maxWidth && rest.length > 1) {
        let cut = rest.length - 1;
        while (cut > 1 && widthOf(rest.slice(0, cut), font, size, spacing) > maxWidth) cut--;
        lines.push(rest.slice(0, cut)); rest = rest.slice(cut);
      }
      return rest;
    };
    for (const raw of words) {
      const w = widthOf(raw, font, size, spacing) > maxWidth ? pushLong(raw) : raw;
      const next = line ? `${line} ${w}` : w;
      if (widthOf(next, font, size, spacing) > maxWidth && line) { lines.push(line); line = w; } else line = next;
    }
    if (line) lines.push(line);
    return lines.length ? lines : [""];
  };
  let page = doc.addPage([PAGE_W, PAGE_H]); let pageNo = 1; let y = PAGE_H - 48;
  const footer = () => {
    page.drawRectangle({ x: M, y: 44, width: W, height: 0.6, color: hairline });
    const left = clean(`${cv.testMark ? "TEST SAMPLE — " : ""}${cv.name || "CV"}`);
    page.drawText(left, { x: M, y: 33, size: 8, font: regular, color: grey });
    const right = `Page ${pageNo}`;
    page.drawText(right, { x: PAGE_W - M - regular.widthOfTextAtSize(right, 8), y: 33, size: 8, font: regular, color: grey });
  };
  const newPage = () => { footer(); page = doc.addPage([PAGE_W, PAGE_H]); pageNo++; y = PAGE_H - 52; };
  const need = (h: number) => { if (y - h < 56) newPage(); };
  const drawSpaced = (text: string, x: number, yy: number, size: number, font: typeof bold, color: typeof navy, spacing: number) => {
    page.pushOperators(setCharacterSpacing(spacing));
    page.drawText(text, { x, y: yy, size, font, color });
    page.pushOperators(setCharacterSpacing(0));
  };

  /* Header — white page, name first, no coloured band. Photo (only where
     the destination norm allows it) is a small passport-ratio rectangle. */
  let textWidth = W; let photoBottom = 0;
  if (cv.photoBytes && cv.photoKind) {
    try {
      const img = cv.photoKind === "png" ? await doc.embedPng(cv.photoBytes) : await doc.embedJpg(cv.photoBytes);
      const pw = 70, ph = 88, px = PAGE_W - M - pw, py = PAGE_H - 48 - ph;
      const scale = Math.max(pw / img.width, ph / img.height);
      const dw = img.width * scale, dh = img.height * scale;
      page.pushOperators(pushGraphicsState(), rectangle(px, py, pw, ph), clip(), endPath());
      page.drawImage(img, { x: px + (pw - dw) / 2, y: py + (ph - dh) / 2, width: dw, height: dh });
      page.pushOperators(popGraphicsState());
      page.drawRectangle({ x: px, y: py, width: pw, height: ph, borderColor: hairline, borderWidth: 0.8 });
      textWidth = W - pw - 24; photoBottom = py;
    } catch { /* unreadable photo: CV still exports without it */ }
  }
  let hy = cv.testMark ? PAGE_H - 76 : PAGE_H - 62;
  if (cv.testMark) {
    drawSpaced("TEST SAMPLE — NOT A REAL PERSON", M, PAGE_H - 46, 8.5, bold, testRed, 1.1);
  }
  for (const line of wrap(cv.name || "Your Name", bold, 23, textWidth)) {
    page.drawText(line, { x: M, y: hy, size: 23, font: bold, color: navy }); hy -= 28;
  }
  hy += 6;
  for (const line of wrap((cv.headline || cv.purposeLabel).toUpperCase(), bold, 10.5, textWidth, 1.1)) {
    drawSpaced(line, M, hy, 10.5, bold, slate, 1.1); hy -= 16;
  }
  const contact = cv.contact.filter((c) => c.trim()).join("   ·   ");
  if (contact) {
    hy += 2;
    for (const line of wrap(contact, regular, 9.5, textWidth)) {
      page.drawText(line, { x: M, y: hy, size: 9.5, font: regular, color: grey }); hy -= 14;
    }
  }
  // Key facts (e.g. truthful work-rights note) as quiet labelled lines.
  for (const f of cv.keyFacts.filter((k) => k.value.trim())) {
    hy -= 2;
    const label = clean(`${f.label}:  `);
    const labelW = bold.widthOfTextAtSize(label, 9.5);
    const lines = wrap(f.value, regular, 9.5, textWidth - labelW);
    lines.forEach((line, i) => {
      if (i === 0) page.drawText(label, { x: M, y: hy, size: 9.5, font: bold, color: slate });
      page.drawText(line, { x: M + labelW, y: hy, size: 9.5, font: regular, color: ink });
      hy -= 14;
    });
  }
  const ruleY = Math.min(hy - 2, photoBottom ? photoBottom - 14 : hy - 2);
  page.drawRectangle({ x: M, y: ruleY, width: W, height: 2.2, color: navy });
  page.drawRectangle({ x: M, y: ruleY - 4.5, width: W, height: 0.7, color: hairline });
  y = ruleY - 28;

  const paragraph = (text: string) => {
    for (const para of text.split(/\n+/).map((p) => p.trim()).filter(Boolean)) {
      if (/^[•\-–]\s+/.test(para)) { bullet(para.replace(/^[•\-–]\s+/, "")); continue; }
      for (const line of wrap(para, regular, BODY, W)) {
        need(LEAD); page.drawText(line, { x: M, y, size: BODY, font: regular, color: ink }); y -= LEAD;
      }
      y -= 2;
    }
  };
  const bullet = (text: string) => {
    const lines = wrap(text, regular, BODY, W - 16);
    lines.forEach((line, i) => {
      need(LEAD);
      if (i === 0) page.drawText("•", { x: M + 2, y, size: 9, font: bold, color: navy });
      page.drawText(line, { x: M + 16, y, size: BODY, font: regular, color: ink }); y -= LEAD;
    });
    y -= 1.5;
  };
  /* Entry = "Title — Organisation — Dates — Detail": bold title line,
     quiet detail line beneath. Plain "Title — Detail" stays one entry. */
  const entry = (text: string) => {
    const parts = clean(text).split(/\s+—\s+/).map((p) => p.trim()).filter(Boolean);
    const title = parts[0] ?? text;
    const detail = parts.slice(1).join("  ·  ");
    need(detail ? 34 : 20);
    for (const line of wrap(title, bold, BODY, W)) {
      need(LEAD); page.drawText(line, { x: M, y, size: BODY, font: bold, color: ink }); y -= LEAD;
    }
    if (detail) for (const line of wrap(detail, regular, 10, W)) {
      need(13.5); page.drawText(line, { x: M, y, size: 10, font: regular, color: slate }); y -= 13.5;
    }
    y -= 3;
  };

  for (const section of cv.sections) {
    const hasBody = Boolean(section.body?.trim());
    const bullets = (section.bullets ?? []).filter((b) => b.trim());
    const tags = (section.tags ?? []).filter((t) => t.trim());
    if (!hasBody && !bullets.length && !tags.length) continue;
    need(50);
    y -= 4;
    const heading = clean(section.title).toUpperCase();
    for (const line of wrap(heading, bold, 10.5, W, 1.2)) {
      need(16); drawSpaced(line, M, y, 10.5, bold, navy, 1.2); y -= 14.5;
    }
    y += 8.5;
    page.drawRectangle({ x: M, y, width: W, height: 0.7, color: hairline });
    y -= 14.5;
    if (hasBody) {
      // Experience-style body: a "Role — Employer — Dates" line followed by
      // bullet lines renders as a proper entry; other text is paragraphs.
      const rawLines = (section.body ?? "").split(/\n/).map((l) => l.trim()).filter(Boolean);
      let i = 0;
      while (i < rawLines.length) {
        const line = rawLines[i] ?? "";
        const next = rawLines[i + 1] ?? "";
        if (/\s—\s/.test(line) && line.length <= 120 && /^[•\-–]\s+/.test(next)) {
          entry(line); i++; continue;
        }
        if (/^[•\-–]\s+/.test(line)) { bullet(line.replace(/^[•\-–]\s+/, "")); i++; continue; }
        paragraph(line); i++;
      }
    }
    if (section.kind === "entries") bullets.forEach(entry);
    else bullets.forEach(bullet);
    if (tags.length && section.kind === "languages") {
      for (const tag of tags) {
        const parts = clean(tag).split(/\s+—\s+|\s+–\s+|\s+-\s+|:\s+/).map((p) => p.trim()).filter(Boolean);
        need(16);
        if (parts.length > 1) {
          const lang = parts[0] ?? "";
          const level = parts.slice(1).join(" — ");
          const langLines = wrap(lang, bold, BODY, 150);
          const levelLines = wrap(level, regular, BODY, W - 166);
          const rows = Math.max(langLines.length, levelLines.length);
          for (let r = 0; r < rows; r++) {
            need(LEAD);
            const langLine = langLines[r]; const levelLine = levelLines[r];
            if (langLine) page.drawText(langLine, { x: M, y, size: BODY, font: bold, color: ink });
            if (levelLine) page.drawText(levelLine, { x: M + 166, y, size: BODY, font: regular, color: ink });
            y -= LEAD;
          }
        } else {
          for (const line of wrap(tag, regular, BODY, W)) {
            need(LEAD); page.drawText(line, { x: M, y, size: BODY, font: regular, color: ink }); y -= LEAD;
          }
        }
        y -= 1;
      }
    } else if (tags.length) {
      // Skills as plain ATS-readable text, never pill boxes or bars.
      paragraph(tags.map((t) => clean(t)).join("   ·   "));
    }
    y -= 3;
  }
  if (cv.footerNote.trim()) {
    need(30); y -= 2;
    for (const line of wrap(cv.footerNote, italic, 9.5, W)) {
      need(14); page.drawText(line, { x: M, y, size: 9.5, font: italic, color: grey }); y -= 14;
    }
  }
  footer();
  return doc.save({ useObjectStreams: true });
}
