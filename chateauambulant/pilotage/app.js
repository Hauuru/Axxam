/* Tableau de bord du Château Ambulant — rendu lecture seule du flux SSE. */

"use strict";

const element = (id) => document.getElementById(id);
const etat = {
  snapshot: null,
  signatureGraphiques: "",
  disponibilite: null,
  evenementsGraphique: null,
  repli: null,
};

function echapper(valeur) {
  return String(valeur ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function heure(horodatage) {
  if (!horodatage) return "-";
  const d = new Date(horodatage);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("fr-FR", {
    timeZone: "Europe/Paris",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function badge(texte, classe) {
  return `<span class="badge ${echapper(classe)}">${echapper(texte)}</span>`;
}

function appliquerModeNuit(actif) {
  document.body.classList.toggle("mode-nuit", actif);
  element("bouton-mode").textContent = actif ? "Mode jour" : "Mode nuit";
  localStorage.setItem("tableau-bord-mode-nuit", String(actif));
}

element("bouton-mode").addEventListener("click", () => {
  appliquerModeNuit(!document.body.classList.contains("mode-nuit"));
});
appliquerModeNuit(localStorage.getItem("tableau-bord-mode-nuit") === "true");

function renduResume(snapshot) {
  const stats = snapshot.stats || {};
  const discord = snapshot.discord || {};
  element("valeur-services").textContent = `${stats.services_up ?? "-"}/${stats.services_total ?? "-"}`;
  element("valeur-evenements").textContent = stats.events_24h ?? "-";
  element("valeur-erreurs").textContent = stats.errors_24h ?? "-";
  element("valeur-maj").textContent = heure(snapshot.ts);

  const indiceDiscord = element("valeur-discord");
  if (!discord.available) {
    indiceDiscord.textContent = "source indisponible";
  } else if (discord.connected) {
    indiceDiscord.textContent = `connecté (${discord.synced ?? 0} commandes)`;
  } else {
    indiceDiscord.textContent = "non connecté";
  }

  const avertissement = element("avertissement");
  if (snapshot.error) {
    avertissement.textContent = `Collecteur en erreur : ${snapshot.error}`;
    avertissement.hidden = false;
  } else if ((stats.services_up ?? 0) < (stats.services_total ?? 0)) {
    const arrets = (snapshot.services || []).filter((service) => service.state === "DOWN");
    avertissement.textContent = `Services arrêtés : ${arrets.map((service) => service.label).join(", ")}`;
    avertissement.hidden = false;
  } else {
    avertissement.hidden = true;
  }
}

function renduServices(snapshot) {
  const services = snapshot.services || [];
  if (!services.length) {
    element("services").innerHTML = '<p class="vide">Aucun service collecté.</p>';
    return;
  }
  element("services").innerHTML = services.map((service) => {
    const actif = service.state === "UP";
    const latence = service.latency_ms === null || service.latency_ms === undefined
      ? "-"
      : `${service.latency_ms} ms`;
    return `
      <article class="service ${actif ? "" : "critique"}">
        <div class="entete">
          <span class="nom">${echapper(service.label)}</span>
          ${badge(actif ? "actif" : "arrêté", actif ? "up" : "down")}
        </div>
        <dl>
          <dt>Port</dt><dd>${echapper(service.port)}</dd>
          <dt>PID</dt><dd>${echapper(service.pid || "-")}</dd>
          <dt>Latence</dt><dd>${echapper(latence)}</dd>
        </dl>
      </article>`;
  }).join("");
}

function messageMasque(evenement) {
  if (String(evenement.agent || "").toLowerCase() === "haku") return "[masqué]";
  return evenement.message;
}

function renduEvenements(snapshot) {
  const evenements = (snapshot.events || []).slice().reverse();
  const source = element("filtre-source").value;
  const recherche = element("filtre-texte").value.trim().toLocaleLowerCase("fr");

  const visibles = evenements.filter((evenement) => {
    if (source && evenement.source !== source) return false;
    if (!recherche) return true;
    const contenu = `${evenement.agent} ${evenement.kind} ${messageMasque(evenement)}`.toLocaleLowerCase("fr");
    return contenu.includes(recherche);
  });

  element("compteur-evenements").textContent = `${visibles.length} / ${evenements.length}`;
  if (!visibles.length) {
    element("evenements").innerHTML = '<p class="vide">Aucun événement correspondant.</p>';
    return;
  }

  const classes = {
    error: "error",
    session: "neutre",
    handoff: "ok",
    log: "warn",
    discord: "ok",
  };
  element("evenements").innerHTML = visibles.map((evenement) => `
    <div class="evenement ${evenement.kind === "error" ? "error" : ""}">
      <span class="horodatage">${echapper(heure(evenement.ts))}</span>
      <span class="source">${badge(evenement.source, classes[evenement.source] || "neutre")}</span>
      <span class="agent">${echapper(evenement.agent)}</span>
      <span class="message">${echapper(messageMasque(evenement))}</span>
    </div>`).join("");
}

function initialiserGraphiques() {
  if (typeof Chart === "undefined") {
    document.querySelectorAll(".graphique canvas").forEach((canvas) => {
      canvas.replaceWith(Object.assign(document.createElement("p"), {
        className: "vide",
        textContent: "Bibliothèque graphique indisponible (vendor/chart.umd.min.js).",
      }));
    });
    return false;
  }
  Chart.defaults.font.family = '"Segoe UI", system-ui, sans-serif';
  Chart.defaults.color = "#8a7655";
  etat.disponibilite = new Chart(element("graphique-disponibilite"), {
    type: "line",
    data: { labels: [], datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      scales: { y: { min: 0, max: 100, ticks: { callback: (v) => `${v}%` } } },
      plugins: { legend: { labels: { boxWidth: 10, font: { size: 10 } } } },
    },
  });
  etat.evenementsGraphique = new Chart(element("graphique-evenements"), {
    type: "bar",
    data: { labels: [], datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
      plugins: { legend: { display: false } },
    },
  });
  return true;
}

function renduGraphiques(snapshot) {
  if (!etat.disponibilite || !etat.evenementsGraphique) return;
  const signature = JSON.stringify([snapshot.uptime, snapshot.events_chart]);
  if (signature === etat.signatureGraphiques) return;
  etat.signatureGraphiques = signature;

  etat.disponibilite.data.labels = snapshot.uptime?.labels || [];
  etat.disponibilite.data.datasets = (snapshot.uptime?.datasets || []).map((jeu) => ({ ...jeu }));
  etat.disponibilite.update();

  etat.evenementsGraphique.data.labels = snapshot.events_chart?.labels || [];
  etat.evenementsGraphique.data.datasets = [{
    label: "événements",
    data: snapshot.events_chart?.counts || [],
    backgroundColor: "#d4af37",
    borderColor: "#b4912b",
    borderWidth: 1,
  }];
  etat.evenementsGraphique.update();
}

function rendu(snapshot) {
  if (!snapshot || typeof snapshot !== "object") return;
  etat.snapshot = snapshot;
  renduResume(snapshot);
  renduServices(snapshot);
  renduEvenements(snapshot);
  renduGraphiques(snapshot);
}

function connexion(active, texte) {
  const indicateur = element("etat-connexion");
  indicateur.textContent = texte;
  indicateur.classList.toggle("actif", active);
  indicateur.classList.toggle("inactif", !active);
}

function demarrerRepli() {
  if (etat.repli) return;
  const lire = async () => {
    try {
      const reponse = await fetch("/api/snapshot", { cache: "no-store" });
      if (reponse.ok) rendu(await reponse.json());
    } catch (_) {
      connexion(false, "repli indisponible");
    }
  };
  lire();
  etat.repli = setInterval(lire, 3000);
}

function arreterRepli() {
  if (!etat.repli) return;
  clearInterval(etat.repli);
  etat.repli = null;
}

initialiserGraphiques();
element("filtre-source").addEventListener("change", () => {
  if (etat.snapshot) renduEvenements(etat.snapshot);
});
element("filtre-texte").addEventListener("input", () => {
  if (etat.snapshot) renduEvenements(etat.snapshot);
});

const flux = new EventSource("/events");
flux.addEventListener("message", (evenement) => {
  try {
    rendu(JSON.parse(evenement.data));
    arreterRepli();
    connexion(true, "flux actif");
  } catch (erreur) {
    connexion(false, "données invalides");
  }
});
flux.addEventListener("error", () => {
  connexion(false, "flux interrompu — repli");
  demarrerRepli();
});
