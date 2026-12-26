"use client";
import { useLanguage } from "@/features/i18n/language";
const copy = {
  back: ["Back to Ornami", "Bumalik sa Ornami"],
  title: ["Privacy and terms", "Pagkapribado at mga tuntunin"],
  visibility: ["Who can see your tree", "Sino ang makakakita ng puno"],
  invite: [
    "Anyone with an active invite can see the tree name, decorations, gift counts and available space. They can forward the link. Social apps can store the public name and preview. Use a tree name you’re comfortable making public.",
    "Ang sinumang may aktibong imbitasyon ay makakakita ng pangalan ng puno, mga palamuti, bilang ng regalo at mga bakanteng puwesto. Maaari nilang ipasa ang link. Maaaring itago ng mga social app ang pangalan at larawan ng puno. Pumili ng pangalang puwedeng makita ng lahat.",
  ],
  message: [
    "The owner sees your optional sender name and contribution time right away. The message is stored with the decoration and becomes readable by the owner at midnight on December 25 in Manila for that tree’s season. A greeting sent after that time can be read immediately. Messages are access-controlled, not end-to-end encrypted.",
    "Makikita agad ng may-ari ang pangalan mo kung naglagay ka nito, pati ang oras ng pagpapadala. Nakaimbak ang pagbati kasama ng palamuti. Mababasa ito ng may-ari pagsapit ng hatinggabi ng Disyembre 25 sa Maynila para sa Paskong iyon. Agad mababasa ang mga susunod na pagbati. May kontrol sa access sa mga mensahe pero walang end-to-end encryption.",
  ],
  cards: [
    "We store your sharing choice with your greeting. Only if you opt in can the owner make a shareable image of your opened greeting, including your optional display name. Sharing is off by default. Downloaded copies may remain after deletion. Cards and gift GIFs are made on your device. Gift GIFs hide sender names. Shareable GIFs show your greeting only with your permission. Owners may save a private GIF of opened messages for personal use only. These files are marked private, but recipients can still copy them. Ordinary tree cards exclude messages. They include public tree details and the invite link or code. Disabling an invite stops new visits through that link. We can’t recall copies or screenshots.",
    "Itinatago ang pahintulot mo kasama ng pagbati. Kung papayag ka lang makagagawa ang may-ari ng larawang maibabahagi na may binuksang pagbati at pangalan mo kung inilagay mo ito. Walang pahintulot bilang default. Maaaring manatili ang mga na-download na kopya kahit matapos ang pagbura. Sa device mo ginagawa ang mga card at GIF ng mga regalo. Nakatago ang pangalan ng nagpadala sa GIF. Kailangan ng pahintulot mo para maisama ang pagbati mo sa GIF na maibabahagi. Puwedeng magtabi ang may-ari ng pribadong GIF ng mga nabuksang mensahe para sa sarili lamang. May markang pribado ang file pero maaari pa rin itong kopyahin. Walang mensahe sa karaniwang larawan ng puno. Kasama ang pampublikong detalye ng puno at link o code ng imbitasyon. Kapag pinatay ang imbitasyon, hindi na magagamit ang link sa pagbisita. Hindi na mababawi ang mga kopya o screenshot.",
  ],
  storage: ["What we store and why", "Ano ang iniimbak at bakit"],
  cookies: [
    "We use essential cookies for owner access and to limit repeat guest submissions. Access and guest cookies last up to 30 days. An optional language cookie remembers your selection for one year. We store hashes of access credentials, recovery links and tree-specific guest identifiers. Anyone with your private recovery code can take control of your tree. Keep it separate from the public invite.",
    "Gumagamit kami ng cookies para sa access ng may-ari at para limitahan ang paulit-ulit na pagpapadala. Hanggang 30 araw ang bisa nito. Isang taon namang tinatandaan ng opsiyonal na cookie ang pinili mong wika. Hash ang iniimbak para sa mga kredensiyal, link sa pagbawi at pagkakakilanlan ng bisita sa bawat puno. Makokontrol ng sinumang may pribadong code ang puno mo. Ihiwalay ito sa pampublikong imbitasyon.",
  ],
  email: [
    "If you request email recovery, we store your address and use Resend to deliver private links. Links expire after 15 minutes. Pending addresses and expired token hashes can remain until replaced, cleared or deleted with the tree.",
    "Kapag humiling ka ng pagbawi gamit ang email, itatago namin ang adres mo at gagamitin ang Resend para ipadala ang pribadong link. May bisa ito nang 15 minuto. Maaaring manatili ang hindi pa kumpirmadong adres at mga hash ng lumipas na token hanggang mapalitan, maalis o mabura kasama ng puno.",
  ],
  services: [
    "Cloudflare handles traffic and abuse checks, including network and browser signals. We use hashed rate-limit keys with 15-minute windows and periodic cleanup. Neon hosts the database. Providers may process data outside your country and retain operational records under their own policies.",
    "Pinangangasiwaan ng Cloudflare ang trapiko at pagsusuri laban sa pang-aabuso, kabilang ang mga senyas ng network at browser. Gumagamit kami ng mga naka-hash na susi para sa mga limitasyon kada 15 minuto at pana-panahong naglilinis. Nasa Neon ang database. Maaaring iproseso ng mga tagapagbigay ang datos sa ibang bansa at magtago ng tala ayon sa kanilang patakaran.",
  ],
  analytics: ["How we measure activity", "Paano namin sinusukat ang paggamit"],
  counts: [
    "We count trees created, trees receiving greetings, ornaments, gifts and first openings to understand how people use Ornami. We calculate daily and overall totals from existing records. Only dates and counts appear in the report. It excludes names, message text, email addresses, invite codes and identifiers.",
    "Binibilang namin ang mga punong ginawa, mga punong nakatanggap ng pagbati, mga palamuti, regalo at unang pagbukas upang maunawaan ang paggamit ng Ornami. Kinukuha ang pang-araw-araw at kabuuang bilang mula sa mga tala na mayroon na kami. Petsa at bilang lang ang nasa ulat. Walang pangalan, nilalaman ng pagbati, email, code ng imbitasyon o pagkakakilanlan.",
  ],
  preferences: [
    "We do not use analytics cookies, record your screen or send these reports to a tracking service. Your sound preference stays in your browser until you change it or clear site data. You can mute sounds with the speaker button.",
    "Hindi kami gumagamit ng cookies para sa estadistika, nagre-record ng screen o nagpapadala ng mga ulat sa serbisyo ng pagsubaybay. Sa browser lang naka-save ang pinili mong tunog hanggang palitan mo ito o burahin ang datos ng site. Pindutin ang speaker para patayin ang tunog.",
  ],
  participation: [
    "Owners decorate their trees. Only guests may leave gifts with greetings. Use invitations respectfully. Do not try to identify anyone from aggregate statistics.",
    "Ang may-ari ang nagpapalamuti ng puno. Mga bisita lang ang puwedeng mag-iwan ng regalong may pagbati. Igalang ang imbitasyon. Huwag subukang kilalanin ang sinuman mula sa mga pinagsama-samang bilang.",
  ],
  removal: ["Removal and retention", "Pagbura at pagtatago"],
  retention: [
    "On January 4, 2027 (Philippine time), we will delete all Christmas 2026 trees, decorations, gifts, greetings and owner records from the live database. Save a copy of anything you want to keep before then. Owners can remove ordinary hanging greetings or delete the whole tree earlier in Tree settings. Owners cannot remove received gifts individually. We keep issued public invite codes without links to trees to prevent reuse. Backups may remain until the provider’s recovery window ends.",
    "Sa Enero 4, 2027 (oras sa Pilipinas), buburahin namin sa aktibong database ang lahat ng puno, palamuti, regalo, pagbati at tala ng mga may-ari para sa Pasko 2026. Magtabi ng kopya ng mga gusto mong itago bago ang araw na iyon. Bago pa man ang takdang petsa, maaaring alisin ng may-ari ang mga nakasabit na pagbati o burahin ang buong puno sa mga setting nito. Hindi maaaring alisin nang paisa-isa ang mga natanggap na regalo. Itatago namin ang mga naibigay na pampublikong invite code nang walang kaugnayan sa anumang puno para hindi na magamit muli. Maaaring manatili ang mga backup hanggang sa matapos ang panahong itinakda ng provider para sa pagbawi ng data.",
  ],
  terms: ["Using Ornami", "Paggamit ng Ornami"],
  usage: [
    "Only post content you have permission to share. Don’t send threats, harassment, spam, sensitive personal information or unlawful material. Don’t impersonate others, bypass access controls or automate contributions. You retain your content and allow Ornami to store and display it as described here. Save anything important separately. Service and recovery may be interrupted.",
    "Ibahagi lang ang pinahihintulutan kang ibahagi. Huwag magpadala ng banta, panliligalig, spam, sensitibong personal na impormasyon o bawal na nilalaman. Huwag magpanggap, lumampas sa mga kontrol sa access o gumamit ng awtomatikong pagpapadala. Iyo pa rin ang nilalaman at pinapayagan mo ang Ornami na itago at ipakita ito ayon sa nakasaad dito. Magtago ng sariling kopya ng mahalagang datos. Maaaring maputol ang serbisyo at pagbawi.",
  ],
  help: [
    "Help, privacy requests and abuse reports",
    "Tulong, mga hiling tungkol sa datos at pagsumbong",
  ],
  contact: ["Email", "Sumulat sa"],
  report: [
    "to ask about your data, request correction or deletion, or report abuse. Include the public invite code if available, approximate time and a short description. Never send private codes, email links, cookies or greeting text. We may need to check your connection to a tree before acting.",
    "para magtanong tungkol sa datos mo, humiling ng pagwawasto o pagbura, o magsumbong. Isama ang pampublikong code kung mayroon, tinatayang oras at maikling paglalarawan. Huwag ipadala ang pribadong code, link sa email, cookies o nilalaman ng pagbati. Maaaring kailanganin naming tiyakin muna ang kaugnayan mo sa puno.",
  ],
};
export function Notice({ name }: { name: keyof typeof copy }) {
  const { locale } = useLanguage();
  return copy[name][locale === "fil" ? 1 : 0];
}
