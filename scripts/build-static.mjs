import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const output = "dist";
const htmlFiles = [
  "index.html",
  "404.html",
  "sobre.html",
  "psicoterapia-em-juiz-de-fora.html",
  "psicoterapia-online.html",
  "psicologa-brasileira-no-exterior.html",
  "abordagem-psicanalitica.html",
  "perguntas-frequentes.html",
  "privacidade.html",
  "termos.html",
];
const rootFiles = [
  ...htmlFiles,
  "elegant.css",
  "content.css",
  "legal.css",
  "cookies.js",
  "motion.js",
  "motion.css",
  "robots.txt",
  "sitemap.xml",
  "llms.txt",
  "_headers",
  "5a824abca2d8b091a69829f767e3acd622a88a0ef705fc8d.txt",
];

rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
for (const file of rootFiles) cpSync(file, `${output}/${file}`);
cpSync("assets/img", `${output}/assets/img`, { recursive: true });

// ID do Google Tag Manager: defina GTM_ID (ex.: GTM-ABC1234) nas variáveis de build
// do Cloudflare, ou troque "GTM-XXXXXXX" diretamente nos HTMLs.
// Se nenhum dos dois estiver definido, o site publica sem o GTM (o banner de cookies continua funcionando).
const gtmId = (process.env.GTM_ID || "").trim();
if (gtmId && !/^GTM-[A-Z0-9]+$/.test(gtmId)) {
  console.error(`GTM_ID inválido: "${gtmId}".`);
  process.exit(1);
}

// Textos provisórios. Enquanto não forem preenchidos, o item da lista ou a pergunta do FAQ
// que os contém sai da página publicada (e do JSON-LD) em vez de aparecer com colchetes.
const placeholders = ["[HH:MM]", "[moeda]", "[plataforma]", "[forma de pagamento"];
const hasPlaceholder = (text) => placeholders.some((p) => text.includes(p));
const warnings = [];
const errors = [];

for (const file of htmlFiles) {
  const path = `${output}/${file}`;
  let html = readFileSync(path, "utf8");

  if (gtmId) {
    html = html.replaceAll("GTM-XXXXXXX", gtmId);
  } else {
    const before = html.length;
    html = html
      .replace(/<!-- Google Tag Manager -->[\s\S]*?<!-- End Google Tag Manager -->/g, (m) => (m.includes("GTM-XXXXXXX") ? "" : m))
      .replace(/<!-- Google Tag Manager \(noscript\) -->[\s\S]*?<!-- End Google Tag Manager \(noscript\) -->/g, (m) => (m.includes("GTM-XXXXXXX") ? "" : m));
    if (html.length !== before) warnings.push(`${file}: publicado sem GTM (defina GTM_ID)`);
  }

  if (hasPlaceholder(html)) {
    html = html.replace(/<li>(?:(?!<\/?li>)[\s\S])*?<\/li>/g, (m) => {
      if (!hasPlaceholder(m)) return m;
      warnings.push(`${file}: item oculto até ser preenchido → ${m.replace(/<[^>]+>/g, "").slice(0, 60)}…`);
      return "";
    });
    html = html.replace(/<details>(?:(?!<\/?details>)[\s\S])*?<\/details>/g, (m) => {
      if (!hasPlaceholder(m)) return m;
      warnings.push(`${file}: pergunta oculta até ser preenchida → ${m.match(/<summary>(.*?)<\/summary>/)?.[1] ?? ""}`);
      return "";
    });
    html = html.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g, (m, open, json, close) => {
      if (!hasPlaceholder(json)) return m;
      const data = JSON.parse(json);
      for (const node of data["@graph"] ?? [data]) {
        if (node["@type"] === "FAQPage") node.mainEntity = node.mainEntity.filter((q) => !hasPlaceholder(JSON.stringify(q)));
      }
      return open + JSON.stringify(data) + close;
    });
  }

  if (html.includes("GTM-XXXXXXX")) errors.push(`${file}: GTM-XXXXXXX fora do bloco do GTM`);
  for (const p of placeholders) if (html.includes(p)) errors.push(`${file}: "${p}" fora de lista ou FAQ`);
  writeFileSync(path, html);
}

if (warnings.length) console.warn(`AVISO — pendências (o site publica sem elas):\n  ${warnings.join("\n  ")}`);
if (errors.length) {
  console.error(`Texto provisório que apareceria na página:\n  ${errors.join("\n  ")}`);
  process.exit(1);
}

console.log(`Static build ready: ${rootFiles.length} root files and assets/img copied to ${output}/.`);
