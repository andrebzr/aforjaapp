// Service worker: guarda os arquivos do app no celular para funcionar sem internet.
// Estratégia: responde na hora com a cópia guardada e, em segundo plano,
// busca a versão nova (que aparece na próxima vez que abrir o app).

const VERSAO = "forja-v15";
const ARQUIVOS = [
  "./",
  "index.html",
  "manifest.json",
  "css/estilo.css",
  "js/app.js",
  "js/telas.js",
  "js/hoje.js",
  "js/dados.js",
  "js/plano.js",
  "js/treino.js",
  "js/timer.js",
  "js/faiscas.js",
  "js/execucao.js",
  "js/corrida.js",
  "js/panturrilha.js",
  "js/tela.js",
  "js/alongamento.js",
  "js/perfil.js",
  "js/avatar.js",
  "js/progresso.js",
  "js/xp.js",
  "js/subida.js",
  "js/conquistas.js",
  "js/recordes.js",
  "js/sequencia.js",
  "icones/logo.svg",
  "fontes/manrope.woff2",
];

self.addEventListener("install", (evento) => {
  evento.waitUntil(caches.open(VERSAO).then((cache) => cache.addAll(ARQUIVOS)));
  self.skipWaiting();
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== VERSAO).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (evento) => {
  const pedido = evento.request;
  if (pedido.method !== "GET" || new URL(pedido.url).origin !== location.origin) return;

  evento.respondWith(
    caches.open(VERSAO).then(async (cache) => {
      const guardado = await cache.match(pedido, { ignoreSearch: true });
      const daRede = fetch(pedido)
        .then((resposta) => {
          if (resposta.ok) cache.put(pedido, resposta.clone());
          return resposta;
        })
        .catch(() => guardado);
      if (guardado) {
        evento.waitUntil(daRede);
        return guardado;
      }
      return daRede;
    })
  );
});
