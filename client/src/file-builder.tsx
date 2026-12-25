import { useEffect, useMemo, useRef, useState } from "react";
import {
ArrowDown, ArrowUp, Camera, CheckCircle2, Download, FileArchive, FileImage,
FileText, FolderOpen, GripVertical, ListOrdered, Lock, Minimize2, Plus, RotateCw,
ArrowLeft, CircleHelp, Pencil, Replace, ScanSearch, Search, ShieldCheck, Trash2, TriangleAlert, Undo2, Volume2, X,
} from "lucide-react";
import {
ROUTES, checklistPdf, downloadBlob, formatBytes, makeZip, mergeToPdf,
pdfPageCount, recompressPdf, renamedName, rotatePdf, slugifyName, yieldToUi,
type MergeEntry, type RouteId,
} from "./file-tools";
import {
DOC_TYPE_LABELS, mergeScanFields, nameMismatches, scanFile,
type ScanResult, type ScanWarningCode,
} from "./document-scan";
import { ScanOpportunities } from "./scan-opportunities";
import { globalSummary, type GlobalContext } from "./global-flow";
import { pick, type Lang, type Quad, speechLangFor } from "./i18n";
import type { ApiResponse } from "./api";
import type { api } from "./api";

type LFn = (en: string, ur: string) => string;
type Dashboard = ApiResponse<typeof api, "getDashboard">;
interface LocalFile {
  id: string; blob: Blob; originalName: string; kind: "pdf" | "image";
  checklistId: string; expiry: string; pages: number | null;
  signature: string; thumb: string | null; note: string;
  scan?: ScanResult; scanConfirmed?: boolean;
}

const SCAN_WARNING_TEXT: Record<ScanWarningCode, Quad> = {
  blurry: ["This photo looks blurry. Please take a sharper photo in good light, holding the phone still.", "Yeh photo blurry lagti hai. Achhi roshni mein, phone still rakh kar saaf photo lein.", "یہ تصویر دھندلی لگتی ہے۔ اچھی روشنی میں، فون ساکت رکھ کر صاف تصویر لیں۔", "تبدو هذه الصورة غير واضحة. التقط صورة أوضح في إضاءة جيدة مع تثبيت الهاتف."],
  dark: ["This photo is too dark. Please take it again in brighter light.", "Yeh photo bohat dark hai. Zyada roshni mein dobara lein.", "یہ تصویر بہت تاریک ہے۔ زیادہ روشنی میں دوبارہ لیں۔", "هذه الصورة مظلمة جداً. التقطها مجدداً في إضاءة أفتح."],
  bright: ["This photo is too bright / washed out. Please avoid flash glare and take it again.", "Yeh photo bohat bright hai. Flash ki chamak se bachein aur dobara lein.", "یہ تصویر بہت روشن ہے۔ فلیش کی چمک سے بچیں اور دوبارہ لیں۔", "هذه الصورة ساطعة جداً. تجنب وهج الفلاش والتقطها مجدداً."],
  cropped: ["Edges look cut off. Please keep the full document inside the photo, with a small border around it.", "Kinare katay hue lagte hain. Poora document photo ke andar rakhein, aas paas thora border ho.", "کنارے کٹے ہوئے لگتے ہیں۔ پوری دستاویز تصویر کے اندر رکھیں، ارد گرد تھوڑا بارڈر ہو۔", "تبدو الحواف مقصوصة. اجعل المستند كاملاً داخل الصورة مع هامش صغير حوله."],
  "low-res": ["This image is small / low quality. A bigger, clearer photo is safer for the official portal.", "Yeh image choti / low quality hai. Official portal ke liye bari, saaf photo zyada safe hai.", "یہ تصویر چھوٹی / کم معیار کی ہے۔ سرکاری پورٹل کے لیے بڑی، صاف تصویر زیادہ محفوظ ہے۔", "هذه الصورة صغيرة / منخفضة الجودة. صورة أكبر وأوضح أكثر أماناً للبوابة الرسمية."],
  "low-contrast": ["Writing may be hard to read (low contrast). Please use a white background and good light.", "Likhai parhna mushkil ho sakta hai (low contrast). White background aur achhi roshni use karein.", "لکھائی پڑھنا مشکل ہو سکتا ہے۔ سفید پس منظر اور اچھی روشنی استعمال کریں۔", "قد تكون الكتابة صعبة القراءة. استخدم خلفية بيضاء وإضاءة جيدة."],
  "no-text-pdf": ["This PDF has no readable text (it is a scanned picture). Scan cannot read inside it on this device — please check the type and details yourself below.", "Is PDF mein parhne wala text nahi hai (yeh scanned tasveer hai). Is device par scan andar nahi parh sakta — neeche type aur details khud check karein.", "اس PDF میں پڑھنے والا متن نہیں ہے (یہ اسکین شدہ تصویر ہے)۔ اس ڈیوائس پر اسکین اندر نہیں پڑھ سکتا — نیچے قسم اور تفصیلات خود چیک کریں۔", "لا نص قابلاً للقراءة في هذا PDF (إنه صورة ممسوحة). لا يستطيع المسح قراءته على هذا الجهاز — تحقق من النوع والبيانات بنفسك أدناه."],
  "no-ocr": ["Photo text reading (OCR) is not available in this browser, so only quality and file-name checks ran. Please confirm the document type and details yourself. A PDF with real text scans best.", "Is browser mein photo text reading (OCR) available nahi hai, is liye sirf quality aur file-name checks hue. Document type aur details khud confirm karein. Asli text wali PDF sab se achhi scan hoti hai.", "اس براؤزر میں تصویر متن پڑھنا (OCR) دستیاب نہیں، اس لیے صرف معیار اور فائل نام چیک ہوئے۔ دستاویز کی قسم اور تفصیلات خود تصدیق کریں۔ اصل متن والی PDF سب سے اچھی اسکین ہوتی ہے۔", "قراءة نص الصورة (OCR) غير متاحة في هذا المتصفح، لذا جرت فحوص الجودة واسم الملف فقط. أكّد نوع المستند وبياناته بنفسك. PDF بنص حقيقي يُمسح أفضل."],
  "few-words": ["Very little text could be read. The photo may be blurry, dark or cropped — please check it and confirm details yourself.", "Bohat kam text parha gaya. Photo blurry, dark ya kati hui ho sakti hai — check karke details khud confirm karein.", "بہت کم متن پڑھا گیا۔ تصویر دھندلی، تاریک یا کٹی ہو سکتی ہے — چیک کرکے تفصیلات خود تصدیق کریں۔", "قُرئ نص قليل جداً. قد تكون الصورة غير واضحة أو مظلمة أو مقصوصة — تحقق وأكّد البيانات بنفسك."],
  expired: ["This document looks EXPIRED. Please renew it and add the new one.", "Yeh document EXPIRE ho chuka lagta hai. Renew karke naya add karein.", "یہ دستاویز ختم ہو چکی لگتی ہے۔ تجدید کرکے نئی شامل کریں۔", "يبدو هذا المستند منتهياً. جدّده وأضف الجديد."],
  "expiring-soon": ["This document expires soon (under 6 months). It is better to renew it now.", "Yeh document jald expire hoga (6 mahinay se kam). Abhi renew karna behtar hai.", "یہ دستاویز جلد ختم ہوگی (6 مہینے سے کم)۔ ابھی تجدید بہتر ہے۔", "ينتهي هذا المستند قريباً (أقل من 6 أشهر). الأفضل تجديده الآن."],
  "large-file": ["This file is large. Scanning and merging may be slow on this phone — compress it if the portal limit is smaller.", "Yeh file bari hai. Is phone par scan aur merge slow ho sakta hai — agar portal limit choti hai to compress karein.", "یہ فائل بڑی ہے۔ اس فون پر اسکین اور مرج سست ہو سکتا ہے — اگر پورٹل حد چھوٹی ہے تو کمپریس کریں۔", "هذا الملف كبير. قد يكون المسح والدمج بطيئين على هذا الهاتف — اضغطه إذا كان حد البوابة أصغر."],
  "type-unsure": ["Scan is not sure what this document is. Please choose the correct type below.", "Scan ko pakka nahi pata yeh konsa document hai. Neeche sahi type choose karein.", "اسکین کو یقین نہیں یہ کونسی دستاویز ہے۔ نیچے درست قسم منتخب کریں۔", "المسح غير متأكد من نوع هذا المستند. اختر النوع الصحيح أدناه."],
};
const card = "rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6";
const inputCls = "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-base outline-none focus:border-[#a67c1f]";
const btnGold = "rounded-2xl bg-[#1d4ed8] px-5 py-3.5 font-bold text-white disabled:opacity-50 dark:bg-[#a67c1f] dark:text-[#0b1220]";
const btnGhost = "rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 font-bold disabled:opacity-50";
let seq = 0;

async function imageToJpegBytes(blob: Blob, maxDim = 2000, quality = 0.88): Promise<Uint8Array> {
  const bmp = await createImageBitmap(blob);
  const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bmp.width * scale));
  canvas.height = Math.max(1, Math.round(bmp.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  const out = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", quality));
  if (!out) throw new Error("Image convert failed");
  return new Uint8Array(await out.arrayBuffer());
}

export function LocalFileBuilder(props: {
  L: LFn; lang: Lang; data: Dashboard | undefined;
  invalidate: () => void; onOpenPrivacy: () => void; onBack: () => void;
  initialRoute?: "study" | "work"; onOpenReport?: () => void; globalCtx?: GlobalContext;
}) {
  const { L, lang } = props;
  const t = (q: Quad) => pick(lang, q);
  const [route, setRoute] = useState<RouteId>(props.initialRoute ?? "study");
  const [files, setFiles] = useState<LocalFile[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [busy, setBusy] = useState("");
  const [progress, setProgress] = useState(0);
  const [limitMb, setLimitMb] = useState(5);
  const [cover, setCover] = useState(true);
  const [search, setSearch] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const [photoId, setPhotoId] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState("");
  const [pending, setPending] = useState<File[]>([]);
  const [profileKey, setProfileKey] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);
  const [voiceNote, setVoiceNote] = useState("");
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [undoFiles, setUndoFiles] = useState<LocalFile[] | null>(null);
  const [detailsConfirmed, setDetailsConfirmed] = useState(false);
  // Separate Guide page view: after details are confirmed, only the
  // guide shows — scan form, file list and build sections hide.
  const [guideView, setGuideView] = useState(false);
  const [, setScanMode] = useState<"cv" | "documents">("documents");
  const [manualDetails, setManualDetails] = useState(false);
  const [built, setBuilt] = useState(false);
  const replaceRef = useRef<HTMLInputElement>(null);
  const replaceIdRef = useRef<string | null>(null);
  const cancelRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // Arriving from Easy Start "Study / Work — scan my CV": bring the scan
  // flow straight onto the screen, no hunting/scrolling for simple users.
  useEffect(() => {
    if (props.initialRoute) {
      const el = rootRef.current;
      if (el) requestAnimationFrame(() => el.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // After scanning, take the user straight to checking their details.
  // The Guide page opens only after they confirm (separate page).
  useEffect(() => {
    if (profileKey === 0) return;
    const id = window.setTimeout(() => {
      document.getElementById("scan-details")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 350);
    return () => window.clearTimeout(id);
  }, [profileKey]);

  const routeDef = ROUTES.find((r) => r.id === route) ?? ROUTES[0]!;
  const assigned = useMemo(() => new Set(files.map((f) => f.checklistId).filter(Boolean)), [files]);
  const requiredItems = routeDef.items.filter((i) => i.required);
  const requiredDone = requiredItems.filter((i) => assigned.has(i.id)).length;
  const pct = requiredItems.length ? Math.round((requiredDone / requiredItems.length) * 100) : 0;
  const totalBytes = files.reduce((s, f) => s + f.blob.size, 0);
  const missing = requiredItems.filter((i) => !assigned.has(i.id));
  const dupSigs = useMemo(() => {
    const seen = new Map<string, number>();
    for (const f of files) {
      const key = f.scan?.hash || f.signature;
      seen.set(key, (seen.get(key) ?? 0) + 1);
    }
    return new Set([...seen.entries()].filter(([, n]) => n > 1).map(([s]) => s));
  }, [files]);
  const scannedFiles = files.filter((f) => f.scan);
  const mergedFields = useMemo(
    () => mergeScanFields(scannedFiles.map((f) => f.scan!.fields)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [files],
  );
  const expiryFor = (type: string) =>
    scannedFiles.find((f) => f.scan?.type === type)?.scan?.fields.expiryDate ?? "";
  const readyTypes = useMemo(
    () => [...new Set([
      ...files.map((f) => f.checklistId).filter(Boolean),
      ...scannedFiles.map((f) => f.scan!.type),
    ])],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [files],
  );

  const extOf = (f: LocalFile) => (f.kind === "pdf" ? "pdf" : f.blob.type === "image/png" ? "png" : "jpg");
  const slugOf = (f: LocalFile) => routeDef.items.find((i) => i.id === f.checklistId)?.slug ?? slugifyName(f.originalName);
  const newName = (f: LocalFile, i: number) => renamedName(i, slugOf(f), extOf(f));

  // Step A: user chooses files. Nothing is read yet — we first ask
  // explicit permission to scan, in the panel below.
  function chooseFiles(list: FileList | null) {
    if (!list?.length) return;
    setPending(Array.from(list));
    setDoneMsg("");
    if (inputRef.current) inputRef.current.value = "";
  }

  function checklistForScan(scan: ScanResult): string {
    const direct = routeDef.items.find((i) => i.id === scan.type);
    if (direct) return direct.id;
    if (scan.type === "admission") return routeDef.items.find((i) => i.id === "offer")?.id ?? "";
    if (scan.type === "offer") return routeDef.items.find((i) => i.id === "admission")?.id ?? "";
    if (scan.type === "certificates") return routeDef.items.find((i) => i.id === "transcripts")?.id ?? "";
    return "";
  }

  async function runScan(entry: LocalFile): Promise<LocalFile> {
    const scan = await scanFile(
      { blob: entry.blob, name: entry.originalName, kind: entry.kind },
      { cancelled: () => cancelRef.current, onProgress: setProgress },
    );
    const checklistId = checklistForScan(scan) || entry.checklistId;
    return {
      ...entry, scan, scanConfirmed: false, checklistId,
      expiry: scan.fields.expiryDate || entry.expiry,
    };
  }

  // Step B: only after the user taps "Scan on my phone" (permission) or
  // "Add without scanning" do we open the files, inside this browser.
  async function addPending(withScan: boolean) {
    const list = pending;
    setPending([]);
    if (!list.length) return;
    const notes: string[] = [];
    const added: LocalFile[] = [];
    cancelRef.current = false;
    setBusy(withScan
      ? t(["Scanning on your phone… nothing is being uploaded.", "Aap ke phone par scan ho raha hai… kuch upload nahi ho raha.", "آپ کے فون پر اسکین ہو رہا ہے… کچھ اپلوڈ نہیں ہو رہا۔", "جارٍ المسح على هاتفك… لا يُرفع شيء."])
      : L("Checking your files…", "Files check ho rahi hain…"));
    setProgress(0);
    for (const [idx, file] of list.entries()) {
      if (cancelRef.current) break;
      const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
      const isImage = file.type.startsWith("image/");
      if (!isPdf && !isImage) {
        notes.push(L(`"${file.name}" is not supported. Please add a PDF or a photo (JPG/PNG).`, `"${file.name}" supported nahi hai — sirf PDF ya photo (JPG/PNG) add karein.`));
        continue;
      }
      if (file.size > 60 * 1024 * 1024) {
        notes.push(L(`"${file.name}" is very large (${formatBytes(file.size)}). Your phone may slow down. Please compress it first, or make a smaller scan.`, `"${file.name}" bohat bari hai (${formatBytes(file.size)}). Phone slow ho sakta hai — pehle compress karein ya choti scan banayein.`));
        continue;
      }
      let pages: number | null = null;
      let note = "";
      if (isPdf) {
        try { pages = await pdfPageCount(new Uint8Array(await file.arrayBuffer())); }
        catch { note = L("This PDF looks password-protected or damaged, so it cannot be merged. Please remove the password and add it again.", "Yeh PDF password-protected ya kharab lagti hai — merge nahi hogi. Password hata kar dobara add karein."); }
      }
      const lower = file.name.toLowerCase();
      const guess = routeDef.items.find((i) => lower.includes(i.id) || lower.includes(i.slug.toLowerCase().replace(/-/g, " ")))
        ?? (lower.includes("passport") ? routeDef.items.find((i) => i.id === "passport") : undefined)
        ?? (lower.includes("cnic") ? routeDef.items.find((i) => i.id === "cnic") : undefined)
        ?? (lower.includes("bank") ? routeDef.items.find((i) => i.id === "funds") : undefined);
      let entry: LocalFile = {
        id: `f${++seq}`, blob: file, originalName: file.name,
        kind: isPdf ? "pdf" : "image", checklistId: guess?.id ?? "",
        expiry: "", pages, signature: `${file.name}|${file.size}|${file.lastModified}`,
        thumb: isImage ? URL.createObjectURL(file) : null, note,
      };
      if (withScan) {
        try {
          setBusy(`${t(["Scanning on your phone", "Aap ke phone par scan ho raha hai", "آپ کے فون پر اسکین ہو رہا ہے", "جارٍ المسح على هاتفك"])} (${idx + 1}/${list.length}): ${file.name}`);
          entry = await runScan(entry);
        } catch (e) {
          if (e instanceof Error && e.message === "CANCELLED") break;
          notes.push(t([
            `"${file.name}" could not be scanned on this device. It was added without scan — please choose its type yourself.`,
            `"${file.name}" is device par scan nahi ho saka. Baghair scan add ho gaya hai — type khud choose karein.`,
            `"${file.name}" اس ڈیوائس پر اسکین نہیں ہو سکا۔ بغیر اسکین شامل ہو گیا ہے — قسم خود منتخب کریں۔`,
            `تعذر مسح "${file.name}" على هذا الجهاز. أُضيف دون مسح — اختر نوعه بنفسك.`,
          ]));
        }
      }
      added.push(entry);
      setProgress(Math.round(((idx + 1) / list.length) * 100));
      await yieldToUi();
    }
    setFiles((prev) => [...prev, ...added]);
    setWarnings(notes);
    setBusy("");
    setProgress(0);
    if (withScan && added.some((f) => f.scan)) setProfileKey((k) => k + 1);
  }

  // Per-file scan: tapping this button is the permission for that file.
  async function scanOne(f: LocalFile) {
    cancelRef.current = false;
    setBusy(`${t(["Scanning on your phone", "Aap ke phone par scan ho raha hai", "آپ کے فون پر اسکین ہو رہا ہے", "جارٍ المسح على هاتفك"])}: ${f.originalName}`);
    setProgress(0);
    try {
      const scanned = await runScan(f);
      setFiles((prev) => prev.map((x) => (x.id === f.id ? scanned : x)));
      setProfileKey((k) => k + 1);
    } catch (e) {
      if (!(e instanceof Error && e.message === "CANCELLED")) {
        setWarnings([t([
          "This file could not be scanned on this device. Please choose its type and details yourself.",
          "Yeh file is device par scan nahi ho saki. Type aur details khud choose karein.",
          "یہ فائل اس ڈیوائس پر اسکین نہیں ہو سکی۔ قسم اور تفصیلات خود منتخب کریں۔",
          "تعذر مسح هذا الملف على هذا الجهاز. اختر نوعه وبياناته بنفسك.",
        ])]);
      }
    }
    setBusy("");
    setProgress(0);
  }

  function sortCorrectOrder() {
    const order = new Map(routeDef.items.map((i, idx) => [i.id, idx]));
    setFiles((prev) => [...prev].sort((a, b) =>
      (order.get(a.checklistId) ?? 999) - (order.get(b.checklistId) ?? 999)));
    setDoneMsg(t([
      "Documents are now in the correct checklist order, and names are made automatically (01_Passport.pdf, 02_National-ID.pdf…).",
      "Documents ab sahi checklist tartib mein hain, aur naam khud ban gaye hain (01_Passport.pdf, 02_National-ID.pdf…).",
      "دستاویزات اب درست چیک لسٹ ترتیب میں ہیں، اور نام خود بن گئے ہیں (01_Passport.pdf، 02_National-ID.pdf…)۔",
      "المستندات الآن بترتيب القائمة الصحيح، والأسماء تُنشأ تلقائياً (01_Passport.pdf، 02_National-ID.pdf…).",
    ]));
  }

  function move(id: string, dir: -1 | 1) {
    setFiles((prev) => {
      const i = prev.findIndex((f) => f.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(i, 1);
      if (item) next.splice(j, 0, item);
      return next;
    });
  }
  function dropOn(targetId: string) {
    if (!dragId || dragId === targetId) return;
    setFiles((prev) => {
      const from = prev.findIndex((f) => f.id === dragId);
      const to = prev.findIndex((f) => f.id === targetId);
      if (from < 0 || to < 0) return prev;
      const next = [...prev];
      const [item] = next.splice(from, 1);
      if (item) next.splice(to, 0, item);
      return next;
    });
    setDragId(null);
  }
  function patch(id: string, p: Partial<LocalFile>) {
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, ...p } : f)));
  }
  function removeFile(f: LocalFile) {
    setUndoFiles(files);
    setConfirmRemoveId(null);
    setFiles((prev) => prev.filter((x) => x.id !== f.id));
    setProfileKey((k) => k + 1);
  }
  function clearAllLocal() {
    setUndoFiles(files);
    setConfirmClear(false);
    setFiles([]); setPending([]); setWarnings([]); setDoneMsg("");
    setDetailsConfirmed(false); setBuilt(false); setManualDetails(false);
    setProfileKey((k) => k + 1);
  }
  function undoLast() {
    if (!undoFiles) return;
    setFiles(undoFiles);
    setUndoFiles(null);
    setProfileKey((k) => k + 1);
  }
  async function replaceFile(list: FileList | null) {
    const file = list?.[0];
    const targetId = replaceIdRef.current;
    if (!file || !targetId) return;
    const old = files.find((f) => f.id === targetId);
    if (!old) return;
    setUndoFiles(files);
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    let pages: number | null = null;
    if (isPdf) {
      try { pages = await pdfPageCount(new Uint8Array(await file.arrayBuffer())); } catch { pages = null; }
    }
    let entry: LocalFile = {
      ...old, blob: file, originalName: file.name, kind: isPdf ? "pdf" : "image",
      pages, signature: `${file.name}|${file.size}|${file.lastModified}`,
      thumb: !isPdf ? URL.createObjectURL(file) : null,
      scan: undefined, scanConfirmed: false, expiry: "",
    };
    // Replacing is the user's permission to scan the new document here.
    cancelRef.current = false;
    setBusy(`${t(["Scanning on your phone", "Aap ke phone par scan ho raha hai", "آپ کے فون پر اسکین ہو رہا ہے", "جارٍ المسح على هاتفك"])}: ${file.name}`);
    try { entry = await runScan(entry); } catch { /* added without scan */ }
    setFiles((prev) => prev.map((x) => (x.id === targetId ? entry : x)));
    setProfileKey((k) => k + 1);
    setBusy("");
    if (replaceRef.current) replaceRef.current.value = "";
  }
  function speak(text: string) {
    const noVoice = t(["Sorry — your phone does not have a voice for this language. Please read the words, or ask a family member to read them to you.",
      "Maaf karein — aap ke phone mein is zaban ki awaaz nahi hai. Alfaz parh lein, ya ghar ke kisi fard se parhwa lein.",
      "معاف کیجیے — آپ کے فون میں اس زبان کی آواز نہیں ہے۔ الفاظ پڑھ لیں، یا گھر کے کسی فرد سے پڑھوا لیں۔",
      "عذراً — هاتفك لا يحتوي صوتاً لهذه اللغة. اقرأ الكلمات، أو اطلب من أحد أفراد العائلة قراءتها لك."]);
    if (typeof window === "undefined" || !("speechSynthesis" in window)) { setVoiceNote(noVoice); return; }
    const synth = window.speechSynthesis;
    const want = speechLangFor(lang).split("-")[0] ?? "en";
    const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(want));
    if (!voice && lang !== "en") { setVoiceNote(noVoice); return; }
    setVoiceNote("");
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = voice?.lang ?? speechLangFor(lang);
    if (voice) u.voice = voice;
    u.rate = 0.92;
    synth.speak(u);
  }

  async function compress(f: LocalFile) {
    setBusy(L("Compressing…", "Compress ho raha hai…"));
    try {
      const before = f.blob.size;
      if (f.kind === "image") {
        const bytes = await imageToJpegBytes(f.blob, 1600, 0.78);
        const blob = new Blob([bytes as BlobPart], { type: "image/jpeg" });
        if (blob.size < before) {
          patch(f.id, { blob, thumb: URL.createObjectURL(blob), note: `${formatBytes(before)} → ${formatBytes(blob.size)} ✓` });
        } else patch(f.id, { note: L("This photo is already small. It does not need compressing.", "Yeh photo pehle se choti hai, compress ki zaroorat nahi.") });
      } else {
        const bytes = await recompressPdf(new Uint8Array(await f.blob.arrayBuffer()));
        if (bytes.length < before) {
          patch(f.id, { blob: new Blob([bytes as BlobPart], { type: "application/pdf" }), note: `${formatBytes(before)} → ${formatBytes(bytes.length)} ✓` });
        } else {
          patch(f.id, { note: L("This PDF is already optimized. To make it smaller, scan again at 200 DPI or split the pages.", "PDF pehle se optimized hai. Size kam karne ke liye scan 200 DPI par dobara banayein ya pages alag karein.") });
        }
      }
    } catch {
      patch(f.id, { note: L("Compressing did not work. Please add the file again and try once more.", "Compress nahi hua — file dobara add karke dekhein.") });
    }
    setBusy("");
  }

  async function rotate(f: LocalFile) {
    setBusy(L("Rotating…", "Rotate ho raha hai…"));
    try {
      if (f.kind === "pdf") {
        const bytes = await rotatePdf(new Uint8Array(await f.blob.arrayBuffer()), 90);
        patch(f.id, { blob: new Blob([bytes as BlobPart], { type: "application/pdf" }), note: L("PDF rotated 90° ✓", "PDF 90° rotate ho gayi ✓") });
      } else {
        const bmp = await createImageBitmap(f.blob);
        const canvas = document.createElement("canvas");
        canvas.width = bmp.height; canvas.height = bmp.width;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("canvas");
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(bmp, -bmp.width / 2, -bmp.height / 2);
        bmp.close();
        const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.9));
        if (blob) patch(f.id, { blob, thumb: URL.createObjectURL(blob), note: L("Photo rotated 90° ✓", "Photo 90° rotate ho gayi ✓") });
      }
    } catch {
      patch(f.id, { note: L("Rotating did not work.", "Rotate nahi hua.") });
    }
    setBusy("");
  }

  async function buildEntries(): Promise<MergeEntry[]> {
    const entries: MergeEntry[] = [];
    for (const [i, f] of files.entries()) {
      if (f.kind === "pdf") {
        entries.push({ name: newName(f, i), kind: "pdf", bytes: new Uint8Array(await f.blob.arrayBuffer()), rotation: 0 });
      } else if (f.blob.type === "image/png") {
        entries.push({ name: newName(f, i), kind: "image", imageType: "png", bytes: new Uint8Array(await f.blob.arrayBuffer()), rotation: 0 });
      } else {
        entries.push({ name: newName(f, i), kind: "image", imageType: "jpg", bytes: await imageToJpegBytes(f.blob), rotation: 0 });
      }
      await yieldToUi();
    }
    return entries;
  }

  const checklistText = () => {
    const lines = routeDef.items.map((i) => `${assigned.has(i.id) ? "[x]" : "[ ]"} ${i.en}${i.required ? " (required)" : ""}`);
    return `Visa File Checklist — ${routeDef.en}\nPrepared on your own device. Upload yourself on the official portal only.\n\n${lines.join("\n")}\n\nFiles in order:\n${files.map((f, i) => `${newName(f, i)}  (${formatBytes(f.blob.size)})`).join("\n")}`;
  };

  async function downloadMerged() {
    if (!files.length) return;
    if (totalBytes > 100 * 1024 * 1024) {
      setWarnings([L("The total size is too large. Please compress the big files first, or your phone may freeze.", "Total size bohat zyada hai — pehle bari files compress karein, warna phone hang ho sakta hai.")]);
      return;
    }
    cancelRef.current = false;
    setBusy(L("Making one PDF on your phone. Nothing is being uploaded…", "Ek PDF ban rahi hai — phone par hi, kahin upload nahi ho rahi…"));
    setProgress(0); setDoneMsg("");
    try {
      const entries = await buildEntries();
      const bytes = await mergeToPdf(entries, {
        coverTitle: cover ? `${routeDef.en} Application File` : undefined,
        coverLines: cover ? [
          `Route: ${routeDef.en}`, `Documents: ${files.length}`,
          `Prepared: ${new Date().toLocaleDateString()} (on your own device)`,
          "Upload this file yourself on the official portal only.",
        ] : undefined,
        onProgress: (done, total) => setProgress(Math.round((done / total) * 100)),
        cancelled: () => cancelRef.current,
      });
      downloadBlob(new Blob([bytes as BlobPart], { type: "application/pdf" }), `Visa-File-${routeDef.en.replace(/\W+/g, "-")}.pdf`);
      setBuilt(true); setDoneMsg(L(`Done! One PDF has downloaded (${formatBytes(bytes.length)}). Now upload it yourself on the official portal. We submit nothing for you.`, `Tayyar! Ek PDF download ho gayi (${formatBytes(bytes.length)}). Ab official portal par khud upload karein — hum kuch submit nahi karte.`));
    } catch (e) {
      setWarnings([e instanceof Error && e.message === "CANCELLED"
        ? L("Cancelled.", "Cancel kar diya gaya.")
        : L("The PDF could not be made. Please remove any password-protected or damaged PDF and try again.", "PDF nahi bani — password wali ya kharab PDF hata kar dobara koshish karein.")]);
    }
    setBusy(""); setProgress(0);
  }

  async function downloadZip() {
    if (!files.length) return;
    setBusy(L("Making the ZIP on your phone…", "ZIP ban raha hai — phone par hi…"));
    try {
      const entries = await buildEntries();
      const blob = await makeZip(entries.map((e) => ({ name: e.name, bytes: e.bytes })), checklistText());
      downloadBlob(blob, `Visa-File-${routeDef.en.replace(/\W+/g, "-")}.zip`);
      setBuilt(true); setDoneMsg(L("Done! The ZIP with renamed files has downloaded. Please upload it yourself on the official portal.", "Tayyar! Renamed files ki ZIP download ho gayi. Official portal par khud upload karein."));
    } catch {
      setWarnings([L("The ZIP could not be made. Please try again.", "ZIP nahi bana — dobara koshish karein.")]);
    }
    setBusy("");
  }

  async function downloadChecklist() {
    const bytes = await checklistPdf(`${routeDef.en} — Document Checklist`,
      routeDef.items.map((i) => ({ text: `${i.en}${i.required ? " (required)" : ""}`, done: assigned.has(i.id) })));
    downloadBlob(new Blob([bytes as BlobPart], { type: "application/pdf" }), "Document-Checklist.pdf");
  }

  const journeyStep = built ? 6 : detailsConfirmed ? 4 : files.length > 0 ? 3 : 2;
  const JOURNEY: { label: Quad; now: Quad; next: Quad }[] = [
    { label: ["Choose Study or Work", "Study ya Work choose karein", "اسٹڈی یا ورک منتخب کریں", "اختر الدراسة أو العمل"],
      now: ["Tap one: Study or Work. Visit and Hajj/Umrah are separate options below.", "Ek dabayein: Study ya Work. Visit aur Hajj/Umrah neeche alag options hain.", "ایک دبائیں: اسٹڈی یا ورک۔ وزٹ اور حج/عمرہ نیچے الگ آپشنز ہیں۔", "اضغط واحداً: الدراسة أو العمل. الزيارة والحج/العمرة خياران منفصلان أدناه."],
      next: ["Next: scan your CV or documents.", "Agla: apni CV ya documents scan karein.", "اگلا: اپنی CV یا دستاویزات اسکین کریں۔", "التالي: امسح سيرتك الذاتية أو مستنداتك."] },
    { label: ["Scan CV / documents", "CV / documents scan karein", "CV / دستاویزات اسکین کریں", "امسح السيرة الذاتية / المستندات"],
      now: ["Tap “Scan my CV” or “Scan my documents”. Then tap “Yes, scan on my phone”.", "“Meri CV scan karein” ya “Mere documents scan karein” dabayein. Phir “Haan, mere phone par scan karein” dabayein.", "”میری CV اسکین کریں“ یا ”میری دستاویزات اسکین کریں“ دبائیں۔ پھر ”ہاں، میرے فون پر اسکین کریں“ دبائیں۔", "اضغط «امسح سيرتي الذاتية» أو «امسح مستنداتي». ثم اضغط «نعم، امسح على هاتفي»."],
      next: ["Next: check your details — name and details fill automatically.", "Agla: details check karein — naam aur details khud bhar jayengi.", "اگلا: تفصیلات چیک کریں — نام اور تفصیلات خود بھر جائیں گی۔", "التالي: تحقق من بياناتك — سيُملأ الاسم والبيانات تلقائياً."] },
    { label: ["Check your details", "Details check karein", "تفصیلات چیک کریں", "تحقق من بياناتك"],
      now: ["Check your name and details. Fix anything wrong. Then tap the big confirm button.", "Naam aur details check karein. Jo ghalat ho theek karein. Phir bara confirm button dabayein.", "نام اور تفصیلات چیک کریں۔ جو غلط ہو ٹھیک کریں۔ پھر بڑا تصدیق بٹن دبائیں۔", "تحقق من اسمك وبياناتك. صحّح أي خطأ. ثم اضغط زر التأكيد الكبير."],
      next: ["Next: your separate Guide page opens — suitable options and full step-by-step process.", "Agla: aap ka alag Guide page khulay ga — suitable options aur poora step-by-step process.", "اگلا: آپ کا الگ گائیڈ پیج کھلے گا — موزوں آپشنز اور پورا قدم بہ قدم عمل۔", "التالي: تُفتح صفحة دليلك المنفصلة — الخيارات المناسبة والعملية كاملة خطوة بخطوة."] },
    { label: ["Suitable options + process", "Suitable options + process", "موزوں آپشنز + عمل", "الخيارات المناسبة + العملية"],
      now: ["See what is suitable for you, why, its real cost, last date and full step-by-step process.", "Dekhein aap ke liye kya suitable hai, kyun, asal kharcha, aakhri tareekh aur poora step-by-step process.", "دیکھیں آپ کے لیے کیا موزوں ہے، کیوں، اصل لاگت، آخری تاریخ اور پورا قدم بہ قدم عمل۔", "شاهد ما يناسبك ولماذا وتكلفته الحقيقية وآخر موعد والعملية كاملة خطوة بخطوة."],
      next: ["Next: build your file and make your Personal Report.", "Agla: apni file banayein aur Personal Report banayein.", "اگلا: اپنی فائل بنائیں اور ذاتی رپورٹ بنائیں۔", "التالي: ابنِ ملفك وأنشئ تقريرك الشخصي."] },
    { label: ["Build file + Personal Report", "File + Personal Report banayein", "فائل + ذاتی رپورٹ بنائیں", "ابنِ الملف + التقرير الشخصي"],
      now: ["Tap “Download one PDF”. Your file downloads to your phone.", "“Ek PDF download” dabayein. File aap ke phone mein download hogi.", "”ایک PDF ڈاؤن لوڈ“ دبائیں۔ فائل آپ کے فون میں ڈاؤن لوڈ ہوگی۔", "اضغط «تنزيل PDF واحد». سيُنزَّل ملفك إلى هاتفك."],
      next: ["Next: apply yourself on the official website.", "Agla: official website par khud apply karein.", "اگلا: سرکاری ویب سائٹ پر خود اپلائی کریں۔", "التالي: قدّم بنفسك في الموقع الرسمي."] },
    { label: ["Apply yourself on the official website", "Official website par khud apply karein", "سرکاری ویب سائٹ پر خود اپلائی کریں", "قدّم بنفسك في الموقع الرسمي"],
      now: ["Upload your downloaded file yourself on the official website. Pay only there. Never pay an agent.", "Download ki hui file official website par khud upload karein. Payment sirf wahan karein. Agent ko paisay kabhi na dein.", "ڈاؤن لوڈ کی ہوئی فائل سرکاری ویب سائٹ پر خود اپلوڈ کریں۔ ادائیگی صرف وہاں کریں۔ ایجنٹ کو پیسے کبھی نہ دیں۔", "ارفع ملفك المنزَّل بنفسك في الموقع الرسمي. ادفع هناك فقط. لا تدفع لوكيل أبداً."],
      next: ["You are done. Keep your receipt safe.", "Ho gaya. Apni receipt mehfooz rakhein.", "ہو گیا۔ اپنی رسید محفوظ رکھیں۔", "انتهيت. احتفظ بإيصالك بأمان."] },
  ];
  const journey = JOURNEY[journeyStep - 1] ?? JOURNEY[1]!;

  const visibleItems = routeDef.items.filter((i) =>
    !search.trim() || `${i.en} ${i.ur}`.toLowerCase().includes(search.trim().toLowerCase()));
  const photoFile = files.find((f) => f.id === photoId) ?? null;

  return (
    <div ref={rootRef} className="scroll-mt-3 space-y-5">
      {!guideView && (<>
      <section className="overflow-hidden rounded-3xl bg-[#1d4ed8] text-white shadow-lg">
        <div className="p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#15803d] px-3 py-1.5 text-xs font-extrabold">
              <Lock size={14} aria-hidden /> {L("100% PRIVATE — YOUR DOCUMENTS NEVER LEAVE YOUR PHONE", "100% PRIVATE — DOCUMENTS PHONE SE BAHAR NAHI JATAY")}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold">
              <ShieldCheck size={14} aria-hidden /> {L("No upload · No server copy", "No upload · No server copy")}
            </span>
          </div>
          <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">{t(["Scan documents, check your details, see your opportunities, build your file", "Documents scan karein, details check karein, opportunities dekhein, file banayein", "دستاویزات اسکین کریں، تفصیلات چیک کریں، مواقع دیکھیں، فائل بنائیں", "امسح المستندات، تحقق من بياناتك، شاهد فرصك، ابنِ ملفك"])}</h2>
          <p className="mt-2 max-w-2xl leading-relaxed text-white/85">
            {t([
              "With your permission, this page reads your documents only inside the browser on your phone: it detects each document type, fills your name and details automatically, warns about blurry, expired, missing or duplicate documents, finds matching verified opportunities, then builds your file in the correct order. Documents, extracted text and personal numbers are never sent to our server, never stored with us, and never shown to anyone else. Scan helps catch mistakes — it cannot prove a document is genuine or verify with NADRA, a bank, a university or an embassy. The official authority always decides. We submit nothing for you.",
              "Aap ki permission se, yeh page aap ke documents sirf aap ke phone ke browser ke andar parhta hai: har document ki type pehchanta hai, naam aur details khud bhar deta hai, blurry, expire, missing ya duplicate documents ki warning deta hai, matching verified opportunities dhoondhta hai, phir sahi tartib mein file banata hai. Documents, nikla hua text aur personal numbers kabhi hamaray server par nahi jatay, hamaray paas store nahi hotay, aur kisi aur ko nahi dikhte. Scan ghalti pakarne mein madad karta hai — yeh document ke asli honay ka saboot nahi de sakta, aur NADRA, bank, university ya embassy se verify nahi kar sakta. Faisla hamesha official authority ka hota hai. Hum aap ki taraf se kuch submit nahi karte.",
              "آپ کی اجازت سے، یہ صفحہ آپ کی دستاویزات صرف آپ کے فون کے براؤزر کے اندر پڑھتا ہے: ہر دستاویز کی قسم پہچانتا ہے، نام اور تفصیلات خود بھرتا ہے، دھندلی، ختم شدہ، گم شدہ یا ڈپلیکیٹ دستاویزات کی وارننگ دیتا ہے، ملتے جلتے تصدیق شدہ مواقع ڈھونڈتا ہے، پھر درست ترتیب میں فائل بناتا ہے۔ دستاویزات، نکلا ہوا متن اور ذاتی نمبر کبھی ہمارے سرور پر نہیں جاتے، ہمارے پاس محفوظ نہیں ہوتے، اور کسی اور کو نہیں دکھتے۔ اسکین غلطی پکڑنے میں مدد کرتا ہے — یہ دستاویز کے اصل ہونے کا ثبوت نہیں دے سکتا، اور نادرا، بینک، یونیورسٹی یا سفارت خانے سے تصدیق نہیں کر سکتا۔ فیصلہ ہمیشہ سرکاری اتھارٹی کا ہوتا ہے۔ ہم آپ کی طرف سے کچھ جمع نہیں کراتے۔",
              "بإذنك، تقرأ هذه الصفحة مستنداتك فقط داخل متصفح هاتفك: تتعرّف على نوع كل مستند، وتملأ اسمك وبياناتك تلقائياً، وتحذّر من المستندات غير الواضحة أو المنتهية أو الناقصة أو المكررة، وتجد الفرص الموثقة المطابقة، ثم تبني ملفك بالترتيب الصحيح. المستندات والنص المستخرج والأرقام الشخصية لا تُرسل أبداً إلى خادمنا، ولا تُحفظ لدينا، ولا تُعرض لأي شخص آخر. المسح يساعد على اكتشاف الأخطاء — لا يستطيع إثبات أصالة مستند أو التحقق لدى نادرا أو بنك أو جامعة أو سفارة. القرار دائماً للسلطة الرسمية. لا نقدّم شيئاً نيابة عنك.",
            ])}
          </p>
          <ol className="mt-4 grid gap-2 text-sm sm:grid-cols-4">
            {[t(["1. Scan your documents", "1. Documents scan karein", "1. دستاویزات اسکین کریں", "1. امسح مستنداتك"]),
              t(["2. Check your details", "2. Details check karein", "2. تفصیلات چیک کریں", "2. تحقق من بياناتك"]),
              t(["3. See your opportunities", "3. Opportunities dekhein", "3. مواقع دیکھیں", "3. شاهد فرصك"]),
              t(["4. Build file, apply yourself", "4. File banayein, khud apply karein", "4. فائل بنائیں، خود اپلائی کریں", "4. ابنِ الملف، قدّم بنفسك"])]
              .map((s) => <li key={s} className="rounded-2xl bg-white/10 px-3 py-2.5 font-semibold">{s}</li>)}
          </ol>
        </div>
      </section>

      <section className={card} aria-label={t(["Your 6 simple steps", "Aap ke 6 asaan steps", "آپ کے 6 آسان قدم", "خطواتك الست البسيطة"])}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold">{t(["Your 6 simple steps", "Aap ke 6 asaan steps", "آپ کے 6 آسان قدم", "خطواتك الست البسيطة"])}</h2>
          <span className="rounded-full bg-[#1d4ed8] px-3 py-1.5 text-sm font-extrabold text-white dark:bg-[#d9b45c] dark:text-[#10222b]" aria-live="polite">
            {t([`Step ${journeyStep} of 6`, `Step ${journeyStep} of 6`, `قدم ${journeyStep} از 6`, `الخطوة ${journeyStep} من 6`])}
          </span>
        </div>
        <ol className="mt-3 grid grid-cols-3 gap-1.5 sm:gap-2 lg:grid-cols-6">
          {JOURNEY.map((j, i) => {
            const n = i + 1;
            const state = n < journeyStep ? "done" : n === journeyStep ? "now" : "later";
            return (
              <li key={n} aria-current={state === "now" ? "step" : undefined}
                className={`rounded-2xl border-2 p-2.5 sm:p-3 ${state === "now" ? "border-[#a67c1f] bg-[#a67c1f]/12" : state === "done" ? "border-[#15803d]/50 bg-[#15803d]/8" : "border-[var(--border)] bg-[var(--surface2)]"}`}>
                <span className={`flex h-9 w-9 items-center justify-center rounded-full text-base font-extrabold ${state === "done" ? "bg-[#15803d] text-white" : state === "now" ? "bg-[#1d4ed8] text-white dark:bg-[#d9b45c] dark:text-[#10222b]" : "bg-[var(--surface)] text-[var(--dim)]"}`}>
                  {state === "done" ? "✓" : n}
                </span>
                <span className="mt-1.5 block text-xs font-bold leading-snug sm:text-sm">{t(j.label)}</span>
              </li>
            );
          })}
        </ol>
        <p className="mt-4 text-lg font-extrabold leading-snug">{t(journey.now)}</p>
        <p className="mt-1 text-base text-[var(--dim)]">{t(journey.next)}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={props.onBack}
            className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-base font-extrabold">
            <ArrowLeft size={21} aria-hidden /> {t(["Back", "Wapas", "واپس", "رجوع"])}
          </button>
          <button type="button" onClick={() => speak(`${t(journey.now)} ${t(journey.next)}`)}
            className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#1d4ed8] px-4 py-3 text-base font-extrabold text-white dark:bg-[#d9b45c] dark:text-[#10222b]">
            <Volume2 size={21} aria-hidden /> {t(["Listen", "Sunein", "سنیں", "استمع"])}
          </button>
          <button type="button" onClick={() => setHelpOpen((v) => !v)} aria-expanded={helpOpen}
            className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-base font-extrabold">
            <CircleHelp size={21} aria-hidden /> {t(["I do not understand", "Mujhe samajh nahi aaya", "مجھے سمجھ نہیں آیا", "لا أفهم"])}
          </button>
        </div>
        {voiceNote && <p role="status" className="mt-3 rounded-2xl bg-[#a67c1f]/15 p-3.5 text-base font-semibold leading-relaxed">{voiceNote}</p>}
        {helpOpen && (
          <p className="mt-3 rounded-2xl bg-[var(--surface2)] p-4 text-base leading-relaxed">
            {t([
              "Do not worry. Follow the numbered steps one by one. Your documents stay on your phone — nothing is uploaded, and no login is needed. If a word is hard, tap Listen. You can go Back any time, and nothing is submitted for you.",
              "Fikar na karein. Number walay steps ek ek karke follow karein. Documents aap ke phone par rehte hain — kuch upload nahi hota, aur login ki zaroorat nahi. Agar koi lafz mushkil ho to Sunein dabayein. Aap kabhi bhi Wapas ja sakte hain, aur aap ki taraf se kuch submit nahi hota.",
              "فکر نہ کریں۔ نمبر والے قدم ایک ایک کرکے فالو کریں۔ دستاویزات آپ کے فون پر رہتی ہیں — کچھ اپلوڈ نہیں ہوتا، اور لاگ اِن کی ضرورت نہیں۔ اگر کوئی لفظ مشکل ہو تو سنیں دبائیں۔ آپ کبھی بھی واپس جا سکتے ہیں، اور آپ کی طرف سے کچھ جمع نہیں ہوتا۔",
              "لا تقلق. اتبع الخطوات المرقمة واحدة تلو الأخرى. تبقى مستنداتك على هاتفك — لا يُرفع شيء، ولا حاجة لتسجيل الدخول. إذا كانت كلمة صعبة، اضغط استمع. يمكنك الرجوع في أي وقت، ولا يُقدَّم شيء نيابة عنك.",
            ])}
          </p>
        )}
        {undoFiles && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--surface2)] p-3.5" role="status">
            <p className="font-semibold">{t(["Removed. Changed your mind?", "Hata diya. Irada badal gaya?", "ہٹا دیا۔ ارادہ بدل گیا؟", "أُزيل. غيّرت رأيك؟"])}</p>
            <button type="button" onClick={undoLast}
              className="flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#1d4ed8] px-4 py-2.5 font-extrabold text-white dark:bg-[#d9b45c] dark:text-[#10222b]">
              <Undo2 size={18} aria-hidden /> {t(["Undo", "Wapas layein", "واپس لائیں", "تراجع"])}
            </button>
          </div>
        )}
      </section>

      <section className={card}>
        <h3 className="text-lg font-bold">{t(["Step 1 of 6 — Study or Work?", "Step 1 of 6 — Study ya Work?", "قدم 1 از 6 — اسٹڈی یا ورک؟", "الخطوة 1 من 6 — الدراسة أم العمل؟"])}</h3>
        {props.globalCtx?.nationality && (
          <p className="mt-2 rounded-2xl bg-[var(--surface2)] p-3.5 text-base font-extrabold" role="status">
            {globalSummary(props.globalCtx, t)}
          </p>
        )}
        <p className="mt-1 text-base leading-relaxed text-[var(--dim)]">
          {props.initialRoute
            ? t([`You chose ${props.initialRoute === "study" ? "Study" : "Work"} ✓. You can change it here if you tapped wrong.`,
                 `Aap ne ${props.initialRoute === "study" ? "Study" : "Work"} choose kiya ✓. Agar ghalat dab gaya tha to yahan badal sakte hain.`,
                 `آپ نے ${props.initialRoute === "study" ? "اسٹڈی" : "ورک"} منتخب کیا ✓۔ اگر غلط دب گیا تھا تو یہاں بدل سکتے ہیں۔`,
                 `اخترت ${props.initialRoute === "study" ? "الدراسة" : "العمل"} ✓. يمكنك التغيير هنا إن ضغطت خطأً.`])
            : t(["Tap one big button. Then scan your CV or documents — no need to select from lists below.",
                 "Ek bara button dabayein. Phir apni CV ya documents scan karein — neeche lists se select karne ki zaroorat nahi.",
                 "ایک بڑا بٹن دبائیں۔ پھر اپنی CV یا دستاویزات اسکین کریں — نیچے فہرستوں سے منتخب کرنے کی ضرورت نہیں۔",
                 "اضغط زراً كبيراً واحداً. ثم امسح سيرتك الذاتية أو مستنداتك — لا حاجة للاختيار من القوائم أدناه."])}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2" role="group" aria-label="Study or Work">
          {ROUTES.filter((r) => r.id === "study" || r.id === "work").map((r) => (
            <button key={r.id} type="button" aria-pressed={route === r.id} onClick={() => setRoute(r.id)}
              aria-label={L(r.en, r.ur)}
              className={`min-h-[76px] rounded-3xl border-2 px-3 py-4 text-xl font-extrabold ${route === r.id ? "text-white" : "border-[var(--border)]"}`}
              style={route === r.id ? { backgroundColor: `var(--door-${r.id})`, borderColor: `var(--door-${r.id})` } : undefined}>
              {L(r.en, r.ur)}{route === r.id ? " ✓" : ""}
            </button>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label="Other options">
          {ROUTES.filter((r) => r.id !== "study" && r.id !== "work").map((r) => (
            <button key={r.id} type="button" aria-pressed={route === r.id} onClick={() => setRoute(r.id)}
              aria-label={r.id === "hajj" ? t(["Hajj and Umrah — separate section", "Hajj aur Umrah — alag section", "حج و عمرہ — الگ سیکشن", "الحج والعمرة — قسم منفصل"]) : L(r.en, r.ur)}
              className={`min-h-[52px] rounded-2xl border-2 px-3 py-3 text-base font-extrabold ${route === r.id ? "text-white" : "border-[var(--border)]"}`}
              style={route === r.id ? { backgroundColor: `var(--door-${r.id})`, borderColor: `var(--door-${r.id})` } : undefined}>
              {L(r.en, r.ur)}{r.id === "hajj" ? t([" (separate)", " (alag)", " (الگ)", " (منفصل)"]) : ""}{route === r.id ? " ✓" : ""}
            </button>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="font-bold">{L("Checklist progress", "Checklist progress")}: {requiredDone}/{requiredItems.length} {L("required documents", "lazmi documents")}</span>
          <span className="text-2xl font-extrabold">{pct}%</span>
        </div>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-[var(--border)]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Checklist progress">
          <div className={`h-full rounded-full transition-all ${pct === 100 ? "bg-[#15803d]" : "bg-[#a67c1f]"}`} style={{ width: `${pct}%` }} />
        </div>
        {missing.length > 0 && files.length > 0 && (
          <p className="mt-3 flex items-start gap-2 rounded-2xl bg-[#9a6206]/10 p-3 text-sm font-semibold text-[var(--amber)]">
            <TriangleAlert size={17} className="mt-0.5 shrink-0" aria-hidden />
            <span>{L("These required documents are still missing: ", "Abhi yeh lazmi documents reh gaye hain: ")}{missing.map((m) => L(m.en, m.ur)).join(", ")}</span>
          </p>
        )}
        <details className="mt-4">
          <summary className="flex min-h-[52px] cursor-pointer items-center rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base font-extrabold">
            {t(["See more options — full checklist", "Mazeed options dekhein — poori checklist", "مزید آپشنز دیکھیں — پوری چیک لسٹ", "شاهد المزيد — القائمة الكاملة"])}
          </summary>
        <label className="mt-4 block">
          <span className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold"><Search size={15} aria-hidden /> {L("Search the checklist", "Checklist search karein")}</span>
          <input aria-label="Search checklist" className={inputCls} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={L("e.g. passport, bank, photo…", "masalan passport, bank, photo…")} />
        </label>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {visibleItems.map((i) => {
            const done = assigned.has(i.id);
            return (
              <li key={i.id} className={`flex items-start gap-2.5 rounded-2xl border p-3 ${done ? "border-[#15803d]/40 bg-[#15803d]/5" : "border-[var(--border)]"}`}>
                {done
                  ? <CheckCircle2 size={19} className="mt-0.5 shrink-0 text-[var(--teal)]" aria-hidden />
                  : <span className="mt-0.5 flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-full border-2 border-[var(--border)]" aria-hidden />}
                <span className="min-w-0">
                  <span className="block font-semibold">{L(i.en, i.ur)}{i.required ? <span className="text-[var(--red)]"> *</span> : ""}</span>
                  <span className="block text-xs text-[var(--dim)]">{L(i.hintEn, i.hintUr)}</span>
                </span>
              </li>
            );
          })}
        </ul>
        </details>
        <p className="mt-2 text-sm text-[var(--dim)]">{L("* Required document. Always confirm the real checklist on the official portal. Every country has different requirements.", "* lazmi document. Asli checklist hamesha official portal par confirm karein — har country ki requirements alag hoti hain.")}</p>
      </section>

      <section className={card}>
        <h3 className="text-lg font-bold">{t(["Step 2 of 6 — Scan your CV or documents", "Step 2 of 6 — Apni CV ya documents scan karein", "قدم 2 از 6 — اپنی CV یا دستاویزات اسکین کریں", "الخطوة 2 من 6 — امسح سيرتك الذاتية أو مستنداتك"])}</h3>
        <input ref={inputRef} type="file" multiple accept="application/pdf,image/*" className="sr-only" aria-label="Add documents from device"
          onChange={(e) => chooseFiles(e.target.files)} />
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <button type="button" disabled={!!busy}
            onClick={() => { setScanMode("cv"); inputRef.current?.click(); }}
            aria-label={t(["Scan my CV", "Meri CV scan karein", "میری CV اسکین کریں", "امسح سيرتي الذاتية"])}
            className="flex min-h-[88px] flex-col items-center justify-center gap-1 rounded-3xl border-2 border-[#15803d] bg-[#15803d] px-5 py-4 text-white shadow-sm disabled:opacity-50">
            <span className="flex items-center gap-2 text-xl font-extrabold"><ScanSearch size={26} aria-hidden /> {t(["Scan my CV", "Meri CV scan karein", "میری CV اسکین کریں", "امسح سيرتي الذاتية"])}</span>
            <span className="text-sm font-semibold text-white/85">{t(["One CV file — PDF or photo", "Ek CV file — PDF ya photo", "ایک CV فائل — PDF یا تصویر", "ملف سيرة ذاتية واحد — PDF أو صورة"])}</span>
          </button>
          <button type="button" disabled={!!busy}
            onClick={() => { setScanMode("documents"); inputRef.current?.click(); }}
            aria-label={t(["Scan my documents", "Mere documents scan karein", "میری دستاویزات اسکین کریں", "امسح مستنداتي"])}
            className="flex min-h-[88px] flex-col items-center justify-center gap-1 rounded-3xl border-2 border-[#15803d] bg-[#15803d]/8 px-5 py-4 shadow-sm disabled:opacity-50">
            <span className="flex items-center gap-2 text-xl font-extrabold"><FolderOpen size={26} aria-hidden /> {t(["Scan my documents", "Mere documents scan karein", "میری دستاویزات اسکین کریں", "امسح مستنداتي"])}</span>
            <span className="text-sm font-semibold text-[var(--dim)]">{t(["Degree, transcript, passport, IELTS…", "Degree, transcript, passport, IELTS…", "ڈگری، مارکس شیٹ، پاسپورٹ، IELTS…", "شهادة، كشف درجات، جواز، IELTS…"])}</span>
          </button>
        </div>
        <button type="button" disabled={!!busy} onClick={() => setManualDetails(true)} aria-expanded={manualDetails}
          className="mt-3 flex min-h-[52px] w-full items-center justify-center rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-base font-extrabold disabled:opacity-50">
          {t(["I have no CV or documents — type my details myself", "Mere paas CV ya documents nahi — details khud likhunga/likhungi", "میرے پاس CV یا دستاویزات نہیں — تفصیلات خود لکھوں گا/گی", "ليس لدي سيرة ذاتية أو مستندات — سأكتب بياناتي بنفسي"])}
        </button>
        <p className="mt-2 text-center text-sm text-[var(--dim)]">
          {t([
            "PDFs and photos (JPG/PNG). Nothing is read until you give permission below. Files stay inside your browser — they are not uploaded anywhere.",
            "PDF aur photos (JPG/PNG). Neeche permission dene se pehle kuch nahi parha jata. Files browser ke andar rehti hain — kahin upload nahi hotin.",
            "PDF اور تصاویر (JPG/PNG)۔ نیچے اجازت دینے سے پہلے کچھ نہیں پڑھا جاتا۔ فائلیں براؤزر کے اندر رہتی ہیں — کہیں اپلوڈ نہیں ہوتیں۔",
            "ملفات PDF وصور (JPG/PNG). لا يُقرأ شيء قبل منح الإذن أدناه. تبقى الملفات داخل متصفحك — لا تُرفع إلى أي مكان.",
          ])}
        </p>
        {pending.length > 0 && (
          <div className="mt-4 rounded-3xl border-2 border-[#a67c1f] bg-[#a67c1f]/10 p-4 sm:p-5" role="group" aria-label="Scan permission">
            <h4 className="flex items-center gap-2 text-lg font-extrabold">
              <ScanSearch className="text-[var(--gold)]" aria-hidden />
              {t([
                `Permission to scan ${pending.length} document${pending.length === 1 ? "" : "s"} on your phone?`,
                `${pending.length} document${pending.length === 1 ? "" : "s"} aap ke phone par scan karne ki permission?`,
                `${pending.length} دستاویزات آپ کے فون پر اسکین کرنے کی اجازت؟`,
                `إذن بمسح ${pending.length} مستند على هاتفك؟`,
              ])}
            </h4>
            <ul className="mt-2 max-h-32 space-y-1 overflow-auto text-sm font-semibold">
              {pending.map((f) => <li key={`${f.name}-${f.size}-${f.lastModified}`} className="break-all">• {f.name} ({formatBytes(f.size)})</li>)}
            </ul>
            <p className="mt-3 text-sm leading-relaxed">
              {t([
                "If you allow, your phone browser will read these documents here on your device to detect the type, fill your name and details, and warn about mistakes. Your documents are not sent to our server, stored with us, or shown to anyone else. After scanning, research starts automatically on official websites using only your field, education, trade and country words — never your name, document or any number. Passport, national ID (CNIC in Pakistan) and bank numbers are only shown masked and are never saved. You will check and confirm every detail. You can also add the documents without scanning.",
                "Agar aap permission dein, to aap ke phone ka browser yeh documents yahin aap ke device par parhega — type pehchanne, naam aur details bharne, aur ghaltiyon ki warning dene ke liye. Aap ke documents hamaray server par nahi jayenge, hamaray paas store nahi honge, aur kisi aur ko nahi dikhenge. Scan ke baad research khud start hogi official websites par, sirf aap ki field, taleem, hunar aur mulk ke alfaz se — naam, document ya koi number kabhi nahi. Passport, national ID (Pakistan mein CNIC) aur bank numbers sirf masked dikhenge aur kabhi save nahi honge. Har detail aap check karke confirm karein ge. Aap baghair scan ke bhi documents add kar sakte hain.",
                "اگر آپ اجازت دیں، تو آپ کے فون کا براؤزر یہ دستاویزات یہیں آپ کے ڈیوائس پر پڑھے گا — قسم پہچاننے، نام اور تفصیلات بھرنے، اور غلطیوں کی وارننگ دینے کے لیے۔ آپ کی دستاویزات ہمارے سرور پر نہیں جائیں گی، ہمارے پاس محفوظ نہیں ہوں گی، اور کسی اور کو نہیں دکھیں گی۔ اسکین کے بعد سرکاری ویب سائٹس پر تحقیق خود شروع ہوگی، صرف آپ کی فیلڈ، تعلیم، ہنر اور ملک کے الفاظ سے — نام، دستاویز یا کوئی نمبر کبھی نہیں۔ پاسپورٹ، شناختی کارڈ اور بینک نمبر صرف چھپے ہوئے دکھیں گے اور کبھی محفوظ نہیں ہوں گے۔ ہر تفصیل آپ چیک کرکے تصدیق کریں گے۔ آپ بغیر اسکین کے بھی دستاویزات شامل کر سکتے ہیں۔",
                "إذا سمحت، سيقرأ متصفح هاتفك هذه المستندات هنا على جهازك للتعرّف على النوع وملء اسمك وبياناتك والتحذير من الأخطاء. لا تُرسل مستنداتك إلى خادمنا، ولا تُحفظ لدينا، ولا تُعرض لأي شخص آخر. بعد المسح يبدأ البحث تلقائياً في المواقع الرسمية بكلمات مجالك وتعليمك ومهنتك وبلدك فقط — أبداً اسمك أو مستندك أو أي رقم. أرقام الجواز والهوية والبنك تُعرض مخفية فقط ولا تُحفظ أبداً. ستتحقق من كل تفصيل وتؤكده. يمكنك أيضاً إضافة المستندات دون مسح.",
              ])}
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <button type="button" disabled={!!busy} onClick={() => void addPending(true)}
                className="flex min-h-[60px] items-center justify-center gap-2 rounded-2xl bg-[#15803d] px-5 py-3.5 text-lg font-extrabold text-white disabled:opacity-50">
                <ScanSearch size={21} aria-hidden />
                {t(["Yes, scan on my phone", "Haan, mere phone par scan karein", "ہاں، میرے فون پر اسکین کریں", "نعم، امسح على هاتفي"])}
              </button>
              <button type="button" disabled={!!busy} onClick={() => void addPending(false)}
                className={`${btnGhost} min-h-[60px] text-base`}>
                {t(["Add without scanning", "Baghair scan add karein", "بغیر اسکین شامل کریں", "أضف دون مسح"])}
              </button>
            </div>
            <button type="button" className="mt-2 w-full py-2 text-sm font-bold text-[var(--dim)]" onClick={() => setPending([])}>
              {t(["Cancel — do not add these documents", "Cancel — yeh documents add na karein", "منسوخ — یہ دستاویزات شامل نہ کریں", "إلغاء — لا تضف هذه المستندات"])}
            </button>
          </div>
        )}
        {warnings.map((w) => (
          <p key={w} role="alert" className="mt-3 flex items-start gap-2 rounded-2xl bg-[#b3261e]/10 p-3 text-sm font-semibold text-[var(--red)]">
            <TriangleAlert size={17} className="mt-0.5 shrink-0" aria-hidden /><span>{w}</span>
          </p>
        ))}
        {busy && (
          <div className="mt-4 rounded-2xl bg-[var(--surface2)] p-4" role="status">
            <p className="font-bold">{busy}</p>
            {progress > 0 && (
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-[var(--border)]">
                <div className="h-full bg-[#15803d] transition-all" style={{ width: `${progress}%` }} />
              </div>
            )}
            <button type="button" className={`${btnGhost} mt-3`} onClick={() => { cancelRef.current = true; }}>
              {L("Cancel", "Cancel karein")}
            </button>
          </div>
        )}
        {doneMsg && (
          <p role="status" className="mt-4 flex items-start gap-2 rounded-2xl bg-[#15803d]/10 p-4 font-semibold text-[var(--teal)]">
            <CheckCircle2 size={20} className="mt-0.5 shrink-0" aria-hidden /><span>{doneMsg}</span>
          </p>
        )}
      </section>

      </>)}
      {(files.length > 0 || manualDetails) && (
        <ScanOpportunities
          key={`${profileKey}-${route}`}
          lang={lang}
          initial={{
            fields: mergedFields,
            passportExpiry: expiryFor("passport"),
            cnicExpiry: expiryFor("cnic"),
            languageExpiry: expiryFor("ielts"),
          }}
          readyTypes={readyTypes}
          nameMismatch={nameMismatches(scannedFiles.map((f) => f.scan!.fields.name))}
          data={props.data}
          invalidate={props.invalidate}
          initialGoal={route === "study" || route === "work" || route === "visit" || route === "hajj" ? route : undefined}
          globalCtx={props.globalCtx}
          onOpenReport={props.onOpenReport}
          onOpenPrivacy={props.onOpenPrivacy}
          view={guideView ? "guide" : "details"}
          onBackToDetails={() => {
            setGuideView(false);
            window.setTimeout(() => document.getElementById("scan-details")?.scrollIntoView({ behavior: "auto", block: "start" }), 0);
          }}
          onConfirmed={() => {
            setDetailsConfirmed(true);
            setGuideView(true);
            window.setTimeout(() => window.scrollTo({ top: 0, behavior: "auto" }), 0);
          }}
        />
      )}

      {!guideView && (<>
      {files.length > 0 && (
      <section className={card}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-bold">{t(["Your documents — order, names and file check (for Step 5 file)", "Aap ke documents — tartib, naam aur file check (Step 5 file ke liye)", "آپ کی دستاویزات — ترتیب، نام اور فائل چیک (قدم 5 فائل کے لیے)", "مستنداتك — الترتيب والأسماء وفحص الملف (لملف الخطوة 5)"])} ({files.length} {L("files", "files")} · {formatBytes(totalBytes)})</h4>
              <label className="flex items-center gap-2 text-sm font-semibold">
                {L("Portal limit (per file)", "Portal limit (per file)")}
                <select aria-label="Portal size limit" value={limitMb} onChange={(e) => setLimitMb(Number(e.target.value))}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2.5 font-bold">
                  {[1, 2, 5, 10, 25].map((m) => <option key={m} value={m}>{m} MB</option>)}
                </select>
              </label>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <button type="button" onClick={() => inputRef.current?.click()} disabled={!!busy}
                className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3 font-extrabold disabled:opacity-50">
                <Plus size={19} aria-hidden /> {t(["Add more documents", "Mazeed documents add karein", "مزید دستاویزات شامل کریں", "أضف المزيد من المستندات"])}
              </button>
              {!confirmClear ? (
                <button type="button" onClick={() => setConfirmClear(true)} disabled={!!busy}
                  className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border-2 border-[#b3261e]/50 bg-[#b3261e]/5 px-4 py-3 font-extrabold text-[var(--red)] disabled:opacity-50">
                  <Trash2 size={19} aria-hidden /> {t(["Delete all scan data on this page", "Is page ka saara scan data delete karein", "اس صفحے کا سارا اسکین ڈیٹا حذف کریں", "احذف كل بيانات المسح في هذه الصفحة"])}
                </button>
              ) : (
                <div className="rounded-2xl border-2 border-[#b3261e]/60 bg-[#b3261e]/5 p-3" role="group" aria-label="Confirm delete all scan data">
                  <p className="text-sm font-bold">{t(["Delete all documents and scan details from this page? You can Undo after.", "Is page se saaray documents aur scan details delete karein? Baad mein Undo kar sakte hain.", "اس صفحے سے ساری دستاویزات اور اسکین تفصیلات حذف کریں؟ بعد میں واپس لا سکتے ہیں۔", "احذف كل المستندات وبيانات المسح من هذه الصفحة؟ يمكنك التراجع بعدها."])}</p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <button type="button" onClick={clearAllLocal} className="min-h-[48px] rounded-xl bg-[#b3261e] px-3 py-2.5 font-extrabold text-white">
                      {t(["Yes, delete", "Haan, delete karein", "ہاں، حذف کریں", "نعم، احذف"])}
                    </button>
                    <button type="button" onClick={() => setConfirmClear(false)} className="min-h-[48px] rounded-xl border-2 border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 font-extrabold">
                      {t(["Keep", "Rehne dein", "رہنے دیں", "احتفظ"])}
                    </button>
                  </div>
                </div>
              )}
            </div>
            <input ref={replaceRef} type="file" accept="application/pdf,image/*" className="sr-only" aria-label="Replace document"
              onChange={(e) => void replaceFile(e.target.files)} />
            <button type="button" onClick={sortCorrectOrder} disabled={!!busy}
              className="mt-3 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#15803d] bg-[#15803d]/10 px-4 py-3 font-extrabold text-[var(--teal)] disabled:opacity-50">
              <ListOrdered size={19} aria-hidden />
              {t(["Put in correct order + auto-rename", "Sahi tartib mein lagayein + naam khud banayein", "درست ترتیب میں لگائیں + نام خود بنائیں", "رتّب بالترتيب الصحيح + سمِّ تلقائياً"])}
            </button>
            <ul className="mt-3 space-y-3">
              {files.map((f, i) => {
                const overLimit = f.blob.size > limitMb * 1024 * 1024;
                const expiryDays = f.expiry ? Math.ceil((new Date(`${f.expiry}T00:00:00`).getTime() - Date.now()) / 86400000) : null;
                return (
                  <li key={f.id} draggable onDragStart={() => setDragId(f.id)} onDragOver={(e) => e.preventDefault()} onDrop={() => dropOn(f.id)}
                    className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
                    <div className="flex items-start gap-3">
                      <GripVertical size={18} className="mt-2 shrink-0 cursor-grab text-[var(--dim)]" aria-hidden />
                      {f.thumb
                        ? <img src={f.thumb} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                        : <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#b3261e]/10 text-[var(--red)]"><FileText size={26} aria-hidden /></span>}
                      <div className="min-w-0 flex-1">
                        <p className="break-all font-extrabold">{newName(f, i)}</p>
                        <p className="break-all text-xs text-[var(--dim)]">{f.originalName} · {formatBytes(f.blob.size)}{f.pages ? ` · ${f.pages} ${L("pages", "pages")}` : ""}</p>
                        {dupSigs.has(f.scan?.hash || f.signature) && <p className="mt-1 text-xs font-bold text-[var(--amber)]">{L("⚠ This file looks like a duplicate. The same document was added twice.", "⚠ Yeh file duplicate lagti hai — ek hi document do baar add ho gaya hai.")}</p>}
                        {overLimit && <p className="mt-1 text-xs font-bold text-[var(--red)]">{L(`⚠ This file is over the ${limitMb} MB limit. Please compress it, or the portal may reject it.`, `⚠ Size ${limitMb} MB limit se zyada hai — compress karein, warna portal reject kar sakta hai.`)}</p>}
                        {expiryDays !== null && expiryDays < 180 && (
                          <p className="mt-1 text-xs font-bold text-[var(--red)]">
                            {expiryDays < 0 ? L("⚠ This document has EXPIRED. Please renew it and add the new one.", "⚠ Yeh document EXPIRE ho chuka hai — renew karke naya add karein.")
                              : L(`⚠ This document will expire in ${expiryDays} days. It is better to renew it now.`, `⚠ Yeh document ${expiryDays} din mein expire hoga — renew karna behtar hai.`)}
                          </p>
                        )}
                        {f.note && <p className="mt-1 text-xs font-semibold text-[var(--dim)]">{f.note}</p>}
                      </div>
                      <div className="flex shrink-0 flex-col gap-1">
                        <button type="button" aria-label={`Move ${f.originalName} up`} onClick={() => move(f.id, -1)} disabled={i === 0}
                          className="rounded-lg border border-[var(--border)] p-2 disabled:opacity-40"><ArrowUp size={16} aria-hidden /></button>
                        <button type="button" aria-label={`Move ${f.originalName} down`} onClick={() => move(f.id, 1)} disabled={i === files.length - 1}
                          className="rounded-lg border border-[var(--border)] p-2 disabled:opacity-40"><ArrowDown size={16} aria-hidden /></button>
                      </div>
                    </div>
                    {f.scan ? (
                      <div className={`mt-3 rounded-2xl border p-3.5 ${f.scanConfirmed ? "border-[#15803d]/50 bg-[#15803d]/5" : "border-[#a67c1f]/60 bg-[#a67c1f]/10"}`}>
                        <p className="flex flex-wrap items-center gap-2 font-extrabold">
                          <ScanSearch size={18} className="text-[var(--gold)]" aria-hidden />
                          {t(["Scan result: ", "Scan result: ", "اسکین نتیجہ: ", "نتيجة المسح: "])}{t(DOC_TYPE_LABELS[f.scan.type])}
                          <span className="rounded-full bg-[var(--surface)] px-2.5 py-1 text-xs font-extrabold">
                            {f.scan.confidence === "high"
                              ? t(["Looks clear", "Saaf lagta hai", "واضح لگتا ہے", "يبدو واضحاً"])
                              : f.scan.confidence === "medium"
                                ? t(["Probably — please check", "Shayad — check kar lein", "شاید — چیک کر لیں", "ربما — تحقق"])
                                : t(["Not sure — please choose", "Pakka nahi — aap choose karein", "یقین نہیں — آپ منتخب کریں", "غير متأكد — اختر بنفسك"])}
                          </span>
                          {f.scanConfirmed && <span className="rounded-full bg-[#15803d] px-2.5 py-1 text-xs font-extrabold text-white">{t(["Confirmed by you ✓", "Aap ne confirm kiya ✓", "آپ نے تصدیق کی ✓", "أكّدته أنت ✓"])}</span>}
                        </p>
                        {(f.scan.fields.name || f.scan.fields.expiryDate || f.scan.fields.maskedId || f.scan.fields.marksPercent || f.scan.fields.cgpa || f.scan.fields.languageScore) && (
                          <p className="mt-1.5 text-sm leading-relaxed">
                            {[
                              f.scan.fields.name ? `${t(["Name", "Naam", "نام", "الاسم"])}: ${f.scan.fields.name}` : "",
                              f.scan.fields.expiryDate ? `${t(["Expiry", "Expiry", "ختم تاریخ", "الانتهاء"])}: ${f.scan.fields.expiryDate}` : "",
                              f.scan.fields.maskedId ? `${t(["Number (masked)", "Number (masked)", "نمبر (چھپا ہوا)", "الرقم (مخفي)"])}: ${f.scan.fields.maskedId}` : "",
                              f.scan.fields.marksPercent ? `${t(["Marks", "Marks", "نمبر", "الدرجات"])}: ${f.scan.fields.marksPercent}%` : "",
                              f.scan.fields.cgpa ? `CGPA: ${f.scan.fields.cgpa}` : "",
                              f.scan.fields.languageScore ? `${f.scan.fields.languageTest}: ${f.scan.fields.languageScore}` : "",
                            ].filter(Boolean).join(" · ")}
                          </p>
                        )}
                        {f.scan.warnings.length > 0 && (
                          <ul className="mt-2 space-y-1.5">
                            {f.scan.warnings.map((w) => (
                              <li key={w} className="flex items-start gap-1.5 text-sm font-semibold text-[var(--amber)]">
                                <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden /><span>{t(SCAN_WARNING_TEXT[w])}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                        {!f.scanConfirmed && (
                          <button type="button" className={`${btnGold} mt-3 w-full sm:w-auto`}
                            onClick={() => patch(f.id, { scanConfirmed: true })}>
                            {t(["This is correct ✓", "Yeh theek hai ✓", "یہ درست ہے ✓", "هذا صحيح ✓"])}
                          </button>
                        )}
                        <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
                          {t([
                            "Wrong type? Change it below — the file name will update. Scan cannot prove this document is genuine.",
                            "Type ghalat hai? Neeche badal dein — file ka naam update ho jayega. Scan document ke asli honay ka saboot nahi de sakta.",
                            "قسم غلط ہے؟ نیچے بدل دیں — فائل کا نام اپڈیٹ ہو جائے گا۔ اسکین دستاویز کے اصل ہونے کا ثبوت نہیں دے سکتا۔",
                            "النوع خاطئ؟ غيّره أدناه — سيتحدث اسم الملف. لا يستطيع المسح إثبات أصالة هذا المستند.",
                          ])}
                        </p>
                      </div>
                    ) : (
                      <div className="mt-3 rounded-2xl border border-dashed border-[var(--border)] p-3.5">
                        <p className="text-sm font-semibold text-[var(--dim)]">
                          {t([
                            "Not scanned. Scanning reads this document only on your phone, fills details automatically, and warns about mistakes.",
                            "Scan nahi hua. Scan is document ko sirf aap ke phone par parhta hai, details khud bharta hai, aur ghaltiyon ki warning deta hai.",
                            "اسکین نہیں ہوا۔ اسکین اس دستاویز کو صرف آپ کے فون پر پڑھتا ہے، تفصیلات خود بھرتا ہے، اور غلطیوں کی وارننگ دیتا ہے۔",
                            "لم يُمسح. المسح يقرأ هذا المستند على هاتفك فقط، ويملأ البيانات تلقائياً، ويحذّر من الأخطاء.",
                          ])}
                        </p>
                        <button type="button" disabled={!!busy} onClick={() => void scanOne(f)}
                          aria-label={`${t(["Scan this document on my phone", "Yeh document mere phone par scan karein", "یہ دستاویز میرے فون پر اسکین کریں", "امسح هذا المستند على هاتفي"])}: ${f.originalName}`}
                          className="mt-2 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#15803d] px-4 py-3 font-extrabold text-white disabled:opacity-50 sm:w-auto">
                          <ScanSearch size={19} aria-hidden />
                          {t(["Scan this document on my phone", "Yeh document mere phone par scan karein", "یہ دستاویز میرے فون پر اسکین کریں", "امسح هذا المستند على هاتفي"])}
                        </button>
                      </div>
                    )}
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <label className="block">
                        <span className="mb-1 block text-xs font-bold">{L("Which document is this?", "Yeh konsa document hai?")}</span>
                        <select aria-label={`Document type for ${f.originalName}`} value={f.checklistId}
                          onChange={(e) => patch(f.id, { checklistId: e.target.value, scanConfirmed: false })} className={inputCls}>
                          <option value="">{L("— Choose one (the name is made for you) —", "— Choose karein (naam auto banega) —")}</option>
                          {routeDef.items.map((it) => <option key={it.id} value={it.id}>{L(it.en, it.ur)}</option>)}
                        </select>
                      </label>
                      <label className="block">
                        <span className="mb-1 block text-xs font-bold">{L("Expiry date (if it has one)", "Expiry date (agar hai)")}</span>
                        <input aria-label={`Expiry date for ${f.originalName}`} type="date" value={f.expiry}
                          onChange={(e) => patch(f.id, { expiry: e.target.value })} className={inputCls} />
                      </label>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" className={`${btnGhost} min-h-[52px]`} disabled={!!busy}
                        aria-label={`${t(["Replace", "Badlein", "بدلیں", "استبدل"])} ${f.originalName}`}
                        onClick={() => { replaceIdRef.current = f.id; replaceRef.current?.click(); }}>
                        <span className="flex items-center gap-1.5"><Replace size={17} aria-hidden /> {t(["Replace", "Badlein", "بدلیں", "استبدل"])}</span>
                      </button>
                      {confirmRemoveId === f.id ? (
                        <span className="flex flex-wrap items-center gap-2 rounded-2xl border-2 border-[#b3261e]/60 bg-[#b3261e]/5 p-2" role="group" aria-label={`Confirm remove ${f.originalName}`}>
                          <span className="px-1 text-sm font-bold">{t(["Remove this document? You can Undo after.", "Yeh document hatayein? Baad mein Undo kar sakte hain.", "یہ دستاویز ہٹائیں؟ بعد میں واپس لا سکتے ہیں۔", "إزالة هذا المستند؟ يمكنك التراجع بعدها."])}</span>
                          <button type="button" className="min-h-[48px] rounded-xl bg-[#b3261e] px-4 py-2.5 font-extrabold text-white" onClick={() => removeFile(f)}>
                            {t(["Yes, remove", "Haan, hatayein", "ہاں، ہٹائیں", "نعم، أزل"])}
                          </button>
                          <button type="button" className="min-h-[48px] rounded-xl border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 font-extrabold" onClick={() => setConfirmRemoveId(null)}>
                            {t(["Keep", "Rehne dein", "رہنے دیں", "احتفظ"])}
                          </button>
                        </span>
                      ) : (
                        <button type="button" aria-label={`${t(["Remove", "Hatayein", "ہٹائیں", "أزل"])} ${f.originalName}`} className={`${btnGhost} min-h-[52px] text-[var(--red)]`} onClick={() => setConfirmRemoveId(f.id)}>
                          <span className="flex items-center gap-1.5"><Trash2 size={17} aria-hidden /> {t(["Remove", "Hatayein", "ہٹائیں", "أزل"])}</span>
                        </button>
                      )}
                    </div>
                    <details className="mt-2">
                      <summary className="flex min-h-[48px] cursor-pointer items-center rounded-2xl px-2 py-2 text-base font-extrabold text-[var(--dim)]">
                        {t(["See more options — compress, rotate, photo size", "Mazeed options — compress, rotate, photo size", "مزید آپشنز — کمپریس، گھمائیں، تصویر سائز", "المزيد — ضغط، تدوير، حجم الصورة"])}
                      </summary>
                      <div className="flex flex-wrap gap-2 pb-1">
                        <button type="button" className={`${btnGhost} min-h-[52px]`} disabled={!!busy} onClick={() => void compress(f)}>
                          <span className="flex items-center gap-1.5"><Minimize2 size={16} aria-hidden /> {L("Compress", "Compress")}</span>
                        </button>
                        <button type="button" className={`${btnGhost} min-h-[52px]`} disabled={!!busy} onClick={() => void rotate(f)}>
                          <span className="flex items-center gap-1.5"><RotateCw size={16} aria-hidden /> {L("Rotate 90°", "Rotate 90°")}</span>
                        </button>
                        {f.kind === "image" && (
                          <button type="button" className={`${btnGhost} min-h-[52px]`} onClick={() => setPhotoId(f.id)}>
                            <span className="flex items-center gap-1.5"><Camera size={16} aria-hidden /> {L("Passport photo size", "Passport photo size")}</span>
                          </button>
                        )}
                      </div>
                    </details>
                  </li>
                );
              })}
            </ul>
      </section>
      )}

      <section className={card}>
        <h3 className="text-lg font-bold">{t(["Step 5 of 6 — Build your file. Step 6 — Apply yourself on the official website", "Step 5 of 6 — File banayein. Step 6 — Official website par khud apply karein", "قدم 5 از 6 — فائل بنائیں۔ قدم 6 — سرکاری ویب سائٹ پر خود اپلائی کریں", "الخطوة 5 من 6 — ابنِ ملفك. الخطوة 6 — قدّم بنفسك في الموقع الرسمي"])}</h3>
        <label className="mt-3 flex cursor-pointer items-center gap-3 rounded-2xl border border-[var(--border)] p-3.5">
          <input type="checkbox" checked={cover} onChange={(e) => setCover(e.target.checked)} className="h-5 w-5 accent-[#15803d]" aria-label="Add cover page" />
          <span className="font-semibold">{L("Add a professional cover page and contents list", "Professional cover page + contents list shamil karein")}</span>
        </label>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <button type="button" className={btnGold} disabled={!files.length || !!busy} onClick={() => void downloadMerged()}>
            <span className="flex items-center justify-center gap-2"><Download size={18} aria-hidden /> {L("Download one PDF", "Ek PDF download")}</span>
          </button>
          <button type="button" className={btnGhost} disabled={!files.length || !!busy} onClick={() => void downloadZip()}>
            <span className="flex items-center justify-center gap-2"><FileArchive size={18} aria-hidden /> {L("Download renamed ZIP", "Renamed ZIP download")}</span>
          </button>
          <button type="button" className={btnGhost} disabled={!!busy} onClick={() => void downloadChecklist()}>
            <span className="flex items-center justify-center gap-2"><FileImage size={18} aria-hidden /> {L("Checklist PDF", "Checklist PDF")}</span>
          </button>
        </div>
        {built && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#15803d]/10 p-3.5" role="status">
            <p className="font-semibold text-[var(--teal)]">{t(["Your file is built. Wrong file? Build again — nothing was submitted.", "File ban gayi hai. Ghalat file hai? Dobara banayein — kuch submit nahi hua.", "فائل بن گئی ہے۔ غلط فائل ہے؟ دوبارہ بنائیں — کچھ جمع نہیں ہوا۔", "تم بناء ملفك. ملف خاطئ؟ ابنِ مجدداً — لم يُقدَّم شيء."])}</p>
            <button type="button" className={`${btnGhost} min-h-[48px]`} onClick={() => { setBuilt(false); setDoneMsg(""); }}>
              <span className="flex items-center gap-1.5"><Pencil size={16} aria-hidden /> {t(["Edit and build again", "Edit karke dobara banayein", "ترمیم کرکے دوبارہ بنائیں", "عدّل وابنِ مجدداً"])}</span>
            </button>
          </div>
        )}
        {!files.length && <p className="mt-2 text-sm text-[var(--dim)]">{L("Please add your documents above first. Then the download buttons will open.", "Pehle oopar documents add karein, phir download buttons khulenge.")}</p>}
        <div className="mt-4 rounded-2xl bg-[#1d4ed8] p-4 text-white">
          <p className="font-extrabold">{L("Last step — always remember", "Aakhri step — hamesha yaad rakhein")}</p>
          <p className="mt-1 text-sm leading-relaxed text-white/85">
            {L("Upload the downloaded file yourself, only on the official government or university portal. Pay the fees there yourself too. We submit nothing for you. We have no link with any embassy, university, employer or agent. Your documents never came to us.", "Download ki hui file sirf official government/university portal par khud upload karein, aur fees bhi wahin khud dein. Hum aap ki taraf se kuch submit nahi karte, kisi embassy/university/employer/agent se hamara koi link nahi hai, aur aap ke documents kabhi hamaray paas aye hi nahi.")}
          </p>
        </div>
      </section>

      </>)}
      {photoFile && <PhotoTool file={photoFile} L={L} onClose={() => setPhotoId(null)} />}
    </div>
  );
}

const PHOTO_SIZES = [
  { id: "35x45", label: "35×45 mm (Schengen / UK / zyada tar)", w: 413, h: 531 },
  { id: "2x2", label: "2×2 inch (USA)", w: 600, h: 600 },
  { id: "35x35", label: "35×35 mm", w: 413, h: 413 },
  { id: "45x45", label: "45×45 mm", w: 531, h: 531 },
];
function PhotoTool(props: { file: LocalFile; L: LFn; onClose: () => void }) {
  const { L, file } = props;
  const [sizeId, setSizeId] = useState("35x45");
  const [zoom, setZoom] = useState(1);
  const [offX, setOffX] = useState(0);
  const [offY, setOffY] = useState(0);
  const [msg, setMsg] = useState("");
  const size = PHOTO_SIZES.find((s) => s.id === sizeId) ?? PHOTO_SIZES[0]!;

  async function download() {
    try {
      const bmp = await createImageBitmap(file.blob);
      const targetRatio = size.w / size.h;
      let cropW = bmp.width / zoom;
      let cropH = cropW / targetRatio;
      if (cropH > bmp.height / zoom) { cropH = bmp.height / zoom; cropW = cropH * targetRatio; }
      const maxX = bmp.width - cropW;
      const maxY = bmp.height - cropH;
      const x = Math.min(maxX, Math.max(0, maxX / 2 + (offX / 100) * maxX));
      const y = Math.min(maxY, Math.max(0, maxY / 2 + (offY / 100) * maxY));
      const canvas = document.createElement("canvas");
      canvas.width = size.w; canvas.height = size.h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("canvas");
      ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, size.w, size.h);
      ctx.drawImage(bmp, x, y, cropW, cropH, 0, 0, size.w, size.h);
      bmp.close();
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.92));
      if (!blob) throw new Error("photo");
      downloadBlob(blob, `Passport-Photo-${size.id}.jpg`);
      setMsg(L(`Your photo is ready (${size.w}×${size.h}px, ${formatBytes(blob.size)}). It has downloaded ✓`, `Photo tayyar hai (${size.w}×${size.h}px, ${formatBytes(blob.size)}) — download ho gayi ✓`));
    } catch {
      setMsg(L("The photo could not be made. Please try a different photo.", "Photo nahi bani — doosri photo try karein."));
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label="Passport photo tool">
      <div className="max-h-[92vh] w-full max-w-md overflow-auto rounded-3xl bg-[var(--surface)] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <h3 className="flex items-center gap-2 text-lg font-extrabold"><Camera className="text-[var(--gold)]" aria-hidden /> {L("Passport photo size", "Passport photo size")}</h3>
          <button type="button" aria-label="Close photo tool" onClick={props.onClose} className="rounded-xl border border-[var(--border)] p-2"><X size={18} aria-hidden /></button>
        </div>
        {file.thumb && (
          <div className="mx-auto mt-4 overflow-hidden rounded-2xl border border-[var(--border)]" style={{ width: 180, aspectRatio: `${size.w}/${size.h}` }}>
            <img src={file.thumb} alt="" className="h-full w-full object-cover"
              style={{ transform: `scale(${zoom}) translate(${-offX / 4}%, ${-offY / 4}%)` }} />
          </div>
        )}
        <label className="mt-4 block">
          <span className="mb-1.5 block text-sm font-bold">{L("Choose a size", "Size choose karein")}</span>
          <select aria-label="Photo size" className={inputCls} value={sizeId} onChange={(e) => setSizeId(e.target.value)}>
            {PHOTO_SIZES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>
        {([
          [L("Zoom", "Zoom"), zoom, setZoom, 1, 2.5, 0.05],
          [L("Left / Right", "Left / Right"), offX, setOffX, -50, 50, 1],
          [L("Up / Down", "Upar / Neeche"), offY, setOffY, -50, 50, 1],
        ] as const).map(([label, value, setter, min, max, step]) => (
          <label key={label} className="mt-3 block">
            <span className="mb-1 block text-sm font-bold">{label}</span>
            <input aria-label={label} type="range" min={min} max={max} step={step} value={value}
              onChange={(e) => (setter as (n: number) => void)(Number(e.target.value))} className="w-full accent-[#a67c1f]" />
          </label>
        ))}
        <p className="mt-3 text-sm text-[var(--dim)]">
          {L("Keep your face in the middle of the frame, with a white background. Please confirm the exact size on the official portal.", "Chehra frame ke darmiyan rakhein, white background ho. Asli size requirement official portal par confirm karein.")}
        </p>
        {msg && <p role="status" className="mt-3 rounded-2xl bg-[#15803d]/10 p-3 font-semibold text-[var(--teal)]">{msg}</p>}
        <button type="button" className={`${btnGold} mt-4 w-full`} onClick={() => void download()}>
          <span className="flex items-center justify-center gap-2"><Plus size={17} aria-hidden /> {L("Download photo", "Photo download karein")}</span>
        </button>
      </div>
    </div>
  );
}
