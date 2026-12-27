# Developer review — Viyora

Assalam-o-Alaikum, ye mera software **Viyora** hai — visa / study /
job / Hajj ke liye self-apply guidance system, agent ke baghair.
User khud official website par apply aur pay karta hai; hum fees ya
documents kabhi nahi lete.

**Live link:** https://shahbazkhan162207-source.github.io/global-visa-application-system/
**Code:** https://github.com/shahbazkhan162207-source/global-visa-application-system

## Is mein kya hai

- 8 categories: Study, Job, Visit, Hajj/Umrah (alag section),
  Business, Family/Spouse, Medical, Transit — har mulk se har mulk.
- Country-first flow: pehle apna mulk, phir purpose, destination,
  eligibility sawal; sirf eligible options, wajah ke saath.
- Login process ke darmiyan aata hai (start par nahi): steps ke
  baad, Guide/result se pehle Google login lazmi hai; login par
  details + interest (masalan `study:germany`) database mein save
  hote hain, jawab login ke baad bhi wahi rehte hain.
- Backend: typed server actions, SQLite/Drizzle database with
  migrations, per-user data partition, owner-only admin panel
  (counts, interest groups, email queue — personal data nahi),
  consent-based email alerts with unsubscribe, official updates
  engine, export/delete my data, rate limits, validation.
- Documents phone par hi scan/build hote hain; passport/bank
  details kabhi store nahi hote.
- 25 languages (main flow), mobile-first, official links/fees/
  deadlines jahan verified hon, warna saaf "check official".

## Honest launch gaps (owner steps)

1. Apna domain + HTTPS production hosting.
2. Google developer app (OAuth client ID) — code tayyar hai,
   client ID lagte hi Google login live ho jayega. Tab tak static
   copy par login screen saaf kehti hai ke Google login launch par
   shuru hoga; fake login kabhi nahi dikhaya jata.
3. Email provider + sending domain verification (SPF/DKIM/DMARC) —
   tab tak alert emails queue mein `pending_provider` rehte hain,
   bheje nahi jate.

Exact steps: `LAUNCH-CHECKLIST.md`. Architecture: `BACKEND.md`.

## Aap se mashwara chahiye

1. Design aur asani kaisi hai? Aam banda samajh sakta hai?
2. Code mein kya kami hai? (structure, security, database, login)
3. Launch ke liye kya kya chahiye: domain, Google login, email,
   hosting, backups — aur har cheez ka kharcha?
4. Aap isay aage barhane mein kya kar sakte hain aur kitna kharcha
   ayega?
