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
const gtmId = (process.env.GTM_ID || "").trim();
if (gtmId && !/^GTM-[A-Z0-9]+$/.test(gtmId)) {
  console.error(`GTM_ID inválido: "${gtmId}".`);
  process.exit(1);
}

// Textos provisórios que não podem ir ao ar.
const placeholders = ["GTM-XXXXXXX", "[HH:MM]", "[moeda]", "[plataforma]", "[forma de pagamento"];
const pending = [];
for (const file of htmlFiles) {
  const path = `${output}/${file}`;
  let html = readFileSync(path, "utf8");
  if (gtmId) html = html.replaceAll("GTM-XXXXXXX", gtmId);
  writeFileSync(path, html);
  for (const p of placeholders) if (html.includes(p)) pending.push(`${file}: ${p}`);
}

if (pending.length) {
  const msg = `Há textos provisórios a preencher:\n  ${pending.join("\n  ")}`;
  if (process.env.ALLOW_PLACEHOLDERS === "1") console.warn(`AVISO — ${msg}`);
  else {
    console.error(`${msg}\nPreencha-os (ou rode com ALLOW_PLACEHOLDERS=1 só para teste local).`);
    process.exit(1);
  }
}

console.log(`Static build ready: ${rootFiles.length} root files and assets/img copied to ${output}/.`);
