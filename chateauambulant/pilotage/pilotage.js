"use strict";

/* Poste de pilotage du Château Ambulant.
 * Toutes les actions passent par le plan de contrôle du serveur, authentifié
 * par le jeton de ~/chateau/controle.token. Aucune commande n'est construite
 * côté navigateur : seules les actions de la liste blanche sont demandées.
 */

const etat = {
  authentifie: false,
  methode: "",
  donnees: null,
  chargement: false,
  filtre: "",
};

const $ = (selecteur) => document.querySelector(selecteur);

function el(tag, attrs = {}, enfants = []) {
  const noeud = document.createElement(tag);
  for (const [cle, valeur] of Object.entries(attrs)) {
    if (valeur === null || valeur === undefined) continue;
    if (cle === "class") noeud.className = valeur;
    else if (cle === "text") noeud.textContent = valeur;
    else if (cle.startsWith("on") && typeof valeur === "function") {
      noeud.addEventListener(cle.slice(2).toLowerCase(), valeur);
    } else if (cle === "dataset") {
      for (const [sousCle, sousValeur] of Object.entries(valeur)) {
        noeud.dataset[sousCle] = sousValeur;
      }
    } else {
      noeud.setAttribute(cle, valeur);
    }
  }
  const liste = Array.isArray(enfants) ? enfants : [enfants];
  for (const enfant of liste) {
    if (enfant === null || enfant === undefined) continue;
    noeud.append(enfant instanceof Node ? enfant : document.createTextNode(String(enfant)));
  }
  return noeud;
}

function vider(noeud) {
  while (noeud.firstChild) noeud.removeChild(noeud.firstChild);
}

function classeEtat(code) {
  if (code === "UP") return "up";
  if (code === "DEGRADE") return "degrade";
  if (code === "DOWN") return "down";
  return "neutre";
}

function badge(texte, classe) {
  return el("span", { class: `badge ${classe || "neutre"}`, text: texte });
}

function badgeMode(mode) {
  if (mode === "actif") return badge("actif", "actif");
  if (mode === "pause") return badge("pause", "pause");
  if (mode === "priorite") return badge("priorité utilisateur", "actif");
  return badge("arrêté", "neutre");
}

function formatDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("fr-FR", {
      timeZone: "Europe/Paris",
      dateStyle: "short",
      timeStyle: "medium",
    });
  } catch {
    return iso;
  }
}

function resumeValeur(valeur, limite = 220) {
  if (valeur === null || valeur === undefined) return "";
  let texte;
  if (typeof valeur === "string") texte = valeur;
  else {
    try { texte = JSON.stringify(valeur); } catch { texte = String(valeur); }
  }
  return texte.length > limite ? texte.slice(0, limite) + "…" : texte;
}

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */

let minuterieMessage = null;

function notifier(message, type = "info") {
  const zone = $("#messages");
  if (!zone) return;
  vider(zone);
  zone.className = `banniere ${type === "info" ? "" : type}`;
  zone.append(el("span", { text: message }));
  zone.append(el("button", {
    class: "bouton petit",
    text: "Fermer",
    onclick: () => zone.classList.add("cache"),
  }));
  clearTimeout(minuterieMessage);
  if (type === "info") {
    minuterieMessage = setTimeout(() => zone.classList.add("cache"), 8000);
  }
}

/* ------------------------------------------------------------------ */
/* Confirmation                                                        */
/* ------------------------------------------------------------------ */

function confirmer(titre, message, libelle = "Confirmer", danger = false) {
  return new Promise((resolve) => {
    const dialogue = $("#confirmation");
    $("#confirmation-titre").textContent = titre;
    $("#confirmation-message").textContent = message;
    const valider = $("#confirmation-valider");
    valider.textContent = libelle;
    valider.className = `bouton ${danger ? "danger" : "principal"}`;
    const annuler = $("#confirmation-annuler");

    const fermer = (valeur) => {
      valider.removeEventListener("click", oui);
      annuler.removeEventListener("click", non);
      dialogue.close();
      resolve(valeur);
    };
    const oui = () => fermer(true);
    const non = () => fermer(false);
    valider.addEventListener("click", oui);
    annuler.addEventListener("click", non);
    dialogue.showModal();
  });
}

/* ------------------------------------------------------------------ */
/* API                                                                 */
/* ------------------------------------------------------------------ */

async function api(chemin, options = {}) {
  const entetes = { Accept: "application/json", "X-Chateau-Csrf": "1", ...(options.headers || {}) };
  if (options.body !== undefined) entetes["Content-Type"] = "application/json; charset=utf-8";
  const reponse = await fetch(chemin, {
    method: options.method || "GET",
    headers: entetes,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    cache: "no-store",
    credentials: "same-origin",
  });
  let donnees = null;
  try { donnees = await reponse.json(); } catch { donnees = null; }
  return { statut: reponse.status, donnees };
}

async function verifierAuth() {
  try {
    const { donnees } = await api("/api/auth");
    etat.authentifie = Boolean(donnees && donnees.authentifie);
    etat.methode = (donnees && donnees.methode) || "";
  } catch {
    etat.authentifie = false;
  }
  majAuth();
}

function majAuth() {
  const zone = $("#zone-jeton");
  vider(zone);
  if (etat.authentifie) {
    zone.append(badge("pilotage autorisé", "up"));
    zone.append(el("button", {
      class: "bouton petit",
      text: "Verrouiller",
      onclick: async () => {
        await api("/api/auth", { method: "DELETE" });
        etat.authentifie = false;
        majAuth();
        rafraichir();
        notifier("Session de pilotage verrouillée.");
      },
    }));
    return;
  }
  const champ = el("input", {
    type: "password",
    id: "champ-jeton",
    placeholder: "Jeton de contrôle",
    autocomplete: "off",
    "aria-label": "Jeton de contrôle",
  });
  const bouton = el("button", { class: "bouton principal", text: "Déverrouiller" });
  const soumettre = async () => {
    const jeton = champ.value.trim();
    if (!jeton) return;
    const { statut, donnees } = await api("/api/auth", { method: "POST", body: { token: jeton } });
    if (statut === 200 && donnees && donnees.ok) {
      etat.authentifie = true;
      majAuth();
      rafraichir();
      notifier("Pilotage déverrouillé.");
    } else {
      notifier("Jeton invalide.", "erreur");
    }
  };
  bouton.addEventListener("click", soumettre);
  champ.addEventListener("keydown", (evenement) => {
    if (evenement.key === "Enter") soumettre();
  });
  zone.append(champ, bouton, el("span", {
    class: "mono",
    text: "~/chateau/controle.token",
  }));
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

async function executer(action, params = {}, libelle = action, danger = 0) {
  if (!etat.authentifie) {
    notifier("Lecture seule : déverrouillez le pilotage avec le jeton.", "attention");
    $("#champ-jeton")?.focus();
    return;
  }
  if (danger > 0) {
    const messages = {
      1: "Cette action modifie l'état d'un service ou d'une mission.",
      2: "Cette action interrompt un traitement en cours.",
      3: "Cette action arrête des services du Château.",
    };
    const ok = await confirmer(libelle, messages[danger] || "Confirmer cette action ?",
                               "Exécuter", danger >= 2);
    if (!ok) return;
  }
  notifier(`${libelle}…`);
  try {
    const { statut, donnees } = await api("/api/controle", {
      method: "POST",
      body: { action, params },
    });
    if (statut === 401) {
      etat.authentifie = false;
      majAuth();
      notifier("Jeton refusé ou expiré.", "erreur");
      return;
    }
    if (statut !== 202 || !donnees || !donnees.ok) {
      notifier(`Échec : ${(donnees && donnees.erreur) || statut}`, "erreur");
      return;
    }
    const job = donnees.job || {};
    notifier(`${libelle} : job ${job.id} en cours.`);
    await suivreJob(job.id);
    await rafraichir();
  } catch (erreur) {
    notifier(`Erreur réseau : ${erreur.message}`, "erreur");
  }
}

async function suivreJob(identifiant) {
  const fin = Date.now() + 300000;
  let dernier = null;
  while (Date.now() < fin) {
    await new Promise((resolve) => setTimeout(resolve, 800));
    try {
      const { donnees } = await api(`/api/jobs/${identifiant}`);
      if (donnees && donnees.ok && donnees.job) {
        dernier = donnees.job;
        if (dernier.statut === "ok") {
          notifier(`${dernier.label || identifiant} : terminé.`);
          return dernier;
        }
        if (dernier.statut === "erreur") {
          notifier(`${dernier.label || identifiant} : ${dernier.erreur || "erreur"}`, "erreur");
          return dernier;
        }
      }
    } catch {
      /* le tableau de bord peut s'arrêter lui-même */
    }
  }
  notifier(`Suivi du job ${identifiant} interrompu.`, "attention");
  return dernier;
}

/* ------------------------------------------------------------------ */
/* Rendu                                                               */
/* ------------------------------------------------------------------ */

function rendreCartes() {
  const zone = $("#cartes");
  vider(zone);
  const donnees = etat.donnees || {};
  const services = (donnees.services && donnees.services.services) || [];
  const up = services.filter((s) => s.etat === "UP").length;
  const degrade = services.filter((s) => s.etat === "DEGRADE").length;
  const atelier = donnees.atelier || {};
  const metronome = atelier.metronome || {};
  const quota = atelier.quota || {};
  const courante = atelier.mission_courante;
  const prochaine = atelier.prochaine;

  const cartes = [
    ["Services", `${up}/${services.length}`, degrade ? `${degrade} dégradé(s)` : "tous joignables"],
    ["Atelier", atelier.mode || "—", metronome.vivant ? "Métronome vivant" : "Métronome arrêté"],
    ["Mission en cours", courante ? courante.id : "aucune",
      courante ? `${courante.agent} · ${formatDate(courante.debut)}` : "file d'attente prête"],
    ["Quota", `${quota.heure ?? 0}/${quota.max_heure ?? 0} h`,
      `${quota.jour ?? 0}/${quota.max_jour ?? 0} aujourd'hui · ${quota.prochain_creneau || "—"}`],
    ["Priorité", atelier.priorite && atelier.priorite.actif ? "active" : "inactive",
      (atelier.priorite && atelier.priorite.raison) || "aucune activité utilisateur récente"],
    ["Prochaine mission", prochaine ? prochaine.id : "aucune",
      prochaine ? `${prochaine.titre} · ${prochaine.agent}` : "rien à lancer"],
  ];
  for (const [etiquette, valeur, detail] of cartes) {
    zone.append(el("div", { class: "carte" }, [
      el("div", { class: "etiquette", text: etiquette }),
      el("div", { class: "valeur", text: valeur }),
      el("div", { class: "detail", text: detail }),
    ]));
  }
}

function rendreGroupes() {
  const zone = $("#actions-groupes");
  vider(zone);
  const donnees = etat.donnees || {};
  const groupes = (donnees.registre && donnees.registre.groupes) || {};
  for (const nom of Object.keys(groupes)) {
    const info = (donnees.services && donnees.services.groupes && donnees.services.groupes[nom]) || {};
    const bloc = el("div", { class: "barre-actions" }, [
      el("span", { class: "mono", text: `${nom} ${info.up ?? 0}/${info.total ?? 0}` }),
      el("button", {
        class: "bouton petit",
        text: "Démarrer",
        onclick: () => executer("groupe.start", { groupe: nom }, `Démarrer ${nom}`, 0),
      }),
      el("button", {
        class: "bouton petit attention",
        text: "Arrêter",
        onclick: () => executer("groupe.stop", { groupe: nom }, `Arrêter ${nom}`, 1),
      }),
      el("button", {
        class: "bouton petit",
        text: "Redémarrer",
        onclick: () => executer("groupe.restart", { groupe: nom }, `Redémarrer ${nom}`, 1),
      }),
    ]);
    zone.append(bloc);
  }
}

function rendreServices() {
  const corps = $("#corps-services");
  vider(corps);
  const donnees = etat.donnees || {};
  const services = (donnees.services && donnees.services.services) || [];
  const filtre = etat.filtre;
  const visibles = filtre ? services.filter((s) => s.groupe === filtre) : services;
  if (!visibles.length) {
    corps.append(el("tr", {}, [el("td", { colspan: "7", class: "vide", text: "Aucun service." })]));
    return;
  }
  for (const service of visibles) {
    const actions = el("div", { class: "barre-actions" }, [
      el("button", {
        class: "bouton petit",
        text: "Démarrer",
        disabled: service.etat !== "DOWN" ? "" : null,
        onclick: () => executer("service.start", { id: service.id }, `Démarrer ${service.label}`, 0),
      }),
      el("button", {
        class: "bouton petit attention",
        text: "Arrêter",
        onclick: () => executer("service.stop", { id: service.id }, `Arrêter ${service.label}`, 1),
      }),
      el("button", {
        class: "bouton petit",
        text: "Redémarrer",
        onclick: () => executer("service.restart", { id: service.id }, `Redémarrer ${service.label}`, 1),
      }),
      el("button", {
        class: "bouton petit",
        text: "Journal",
        onclick: () => afficherJournal(service),
      }),
    ]);
    corps.append(el("tr", {}, [
      el("td", {}, [badge(service.etat, classeEtat(service.etat))]),
      el("td", {}, [
        el("strong", { text: service.label }),
        el("div", { class: "mono", text: service.id }),
      ]),
      el("td", { class: "mono", text: service.groupe || "—" }),
      el("td", { class: "mono", text: (service.ports_ouverts || []).join(", ") || "—" }),
      el("td", { class: "mono", text: service.pid || "—" }),
      el("td", { class: "mono", text: service.latence_ms !== null && service.latence_ms !== undefined ? `${service.latence_ms} ms` : "—" }),
      el("td", {}, [actions]),
    ]));
  }
}

function rendreAtelier() {
  const zone = $("#atelier-etat");
  vider(zone);
  const atelier = (etat.donnees && etat.donnees.atelier) || {};
  const controle = atelier.controle || {};
  const priorite = atelier.priorite || {};
  const metronome = atelier.metronome || {};
  zone.append(badgeMode(atelier.mode));
  zone.append(badge(`métronome ${metronome.vivant ? "vivant" : "arrêté"}`, metronome.vivant ? "up" : "neutre"));
  zone.append(badge(controle.pause ? "boucle en pause" : "boucle active", controle.pause ? "pause" : "up"));
  zone.append(badge(priorite.actif ? "priorité utilisateur" : "priorité libre", priorite.actif ? "actif" : "neutre"));
  if (controle.raison) {
    zone.append(el("span", { class: "mono", text: controle.raison }));
  }

  const actions = $("#atelier-actions");
  vider(actions);
  const bouton = (action, libelle, danger, classe = "") =>
    el("button", {
      class: `bouton ${classe}`,
      text: libelle,
      onclick: () => executer(action, {}, libelle, danger),
    });
  actions.append(
    bouton("atelier.pause", "Pause de la boucle", 0, "attention"),
    bouton("atelier.resume", "Reprendre la boucle", 0, "principal"),
    bouton("atelier.pause-immediate", "Pause immédiate", 2, "danger"),
    bouton("atelier.run-once", "Lancer une mission", 1),
    bouton("atelier.priorite-on", "Priorité ON", 0),
    bouton("atelier.priorite-off", "Priorité OFF", 0),
  );
  const vivant = Boolean(metronome.vivant);
  actions.append(
    vivant
      ? bouton("metronome.stop", "Arrêter le Métronome", 1, "attention")
      : bouton("metronome.start", "Démarrer le Métronome", 0, "principal"),
  );
}

function rendreMissions() {
  const corps = $("#corps-missions");
  vider(corps);
  const atelier = (etat.donnees && etat.donnees.atelier) || {};
  const missions = atelier.missions || [];
  if (!missions.length) {
    corps.append(el("tr", {}, [el("td", { colspan: "6", class: "vide", text: "Aucune mission." })]));
    return;
  }
  const classes = {
    a_faire: "neutre",
    en_cours: "actif",
    a_valider: "pause",
    validee: "up",
    rejetee: "down",
    erreur: "down",
    ignoree: "neutre",
    interrompue: "down",
  };
  for (const mission of missions) {
    const actions = el("div", { class: "barre-actions" });
    if (mission.statut === "a_valider" || mission.statut === "erreur" || mission.statut === "interrompue") {
      actions.append(el("button", {
        class: "bouton petit principal",
        text: "Valider",
        onclick: () => executer("mission.valider", { id: mission.id }, `Valider ${mission.id}`, 0),
      }));
    }
    if (mission.statut === "a_valider") {
      actions.append(el("button", {
        class: "bouton petit danger",
        text: "Rejeter",
        onclick: () => executer("mission.rejeter", { id: mission.id }, `Rejeter ${mission.id}`, 1),
      }));
    }
    if (["validee", "rejetee", "erreur", "interrompue", "ignoree"].includes(mission.statut)) {
      actions.append(el("button", {
        class: "bouton petit",
        text: "Relancer",
        onclick: () => executer("mission.relancer", { id: mission.id }, `Relancer ${mission.id}`, 1),
      }));
    }
    corps.append(el("tr", {}, [
      el("td", {}, [badge(mission.statut, classes[mission.statut] || "neutre")]),
      el("td", {}, [
        el("strong", { text: mission.titre }),
        el("div", { class: "mono", text: mission.id }),
        mission.erreur ? el("div", { class: "erreur", text: mission.erreur }) : null,
      ]),
      el("td", { class: "mono", text: mission.agent }),
      el("td", { class: "mono", text: mission.priorite }),
      el("td", { class: "mono", text: formatDate(mission.fin || mission.debut) }),
      el("td", {}, [actions]),
    ]));
  }
}

function rendreJobs() {
  const corps = $("#corps-jobs");
  vider(corps);
  const jobs = (etat.donnees && etat.donnees.jobs) || [];
  if (!jobs.length) {
    corps.append(el("tr", {}, [el("td", { colspan: "4", class: "vide", text: "Aucun job récent." })]));
    return;
  }
  for (const job of jobs.slice(0, 12)) {
    corps.append(el("tr", {}, [
      el("td", {}, [el("span", { class: `statut-job ${job.statut}`, text: job.statut })]),
      el("td", {}, [
        el("strong", { text: job.label || job.action }),
        el("div", { class: "mono", text: job.id }),
      ]),
      el("td", { class: "mono", text: formatDate(job.debut) }),
      el("td", { class: "mono", text: resumeValeur(job.resultat || job.erreur || "", 160) }),
    ]));
  }
}

function rendreJournal() {
  const zone = $("#journal-atelier");
  vider(zone);
  const atelier = (etat.donnees && etat.donnees.atelier) || {};
  const journal = atelier.journal || [];
  if (!journal.length) {
    zone.append(el("div", { class: "vide", text: "Journal vide." }));
    return;
  }
  for (const entree of journal.slice().reverse()) {
    const details = Object.entries(entree)
      .filter(([cle]) => cle !== "ts" && cle !== "evenement")
      .map(([cle, valeur]) => `${cle}=${resumeValeur(valeur, 80)}`)
      .join(" ");
    zone.append(el("div", { class: "ligne" }, [
      el("span", { text: `${formatDate(entree.ts)} · ${entree.evenement || "?"}` }),
      details ? el("span", { text: ` · ${details}` }) : null,
    ]));
  }
}

async function afficherJournal(service) {
  if (!etat.authentifie) {
    notifier("Déverrouillez le pilotage pour consulter les journaux.", "attention");
    return;
  }
  const dialogue = $("#journal-dialogue");
  $("#journal-titre").textContent = `Journal — ${service.label}`;
  const zone = $("#journal-service");
  vider(zone);
  zone.textContent = "Chargement…";
  dialogue.showModal();
  try {
    const { donnees } = await api(`/api/logs?service=${encodeURIComponent(service.id)}&n=120`);
    vider(zone);
    if (!donnees || !donnees.ok) {
      zone.textContent = (donnees && donnees.erreur) || "Journal indisponible.";
      return;
    }
    if (donnees.note) zone.append(el("div", { class: "vide", text: donnees.note }));
    zone.textContent = (donnees.lignes || []).join("\n") || "Journal vide.";
  } catch (erreur) {
    vider(zone);
    zone.textContent = `Erreur : ${erreur.message}`;
  }
}

/* ------------------------------------------------------------------ */
/* Chargement                                                          */
/* ------------------------------------------------------------------ */

async function rafraichir() {
  if (etat.chargement) return;
  etat.chargement = true;
  try {
    const { statut, donnees } = await api("/api/etat");
    if (statut === 200 && donnees && donnees.ok) {
      etat.donnees = donnees;
      rendreCartes();
      rendreGroupes();
      rendreServices();
      rendreAtelier();
      rendreMissions();
      rendreJobs();
      rendreJournal();
      const erreur = $("#erreur-etat");
      erreur.classList.add("cache");
    } else {
      const erreur = $("#erreur-etat");
      erreur.textContent = `État indisponible : ${(donnees && donnees.erreur) || statut}`;
      erreur.classList.remove("cache");
    }
  } catch (erreur) {
    const zone = $("#erreur-etat");
    zone.textContent = `Serveur injoignable : ${erreur.message}`;
    zone.classList.remove("cache");
  } finally {
    etat.chargement = false;
  }
}

function initialiserFiltre() {
  const select = $("#filtre-groupe");
  select.addEventListener("change", () => {
    etat.filtre = select.value;
    rendreServices();
  });
}

function initialiserActionsStatiques() {
  for (const bouton of document.querySelectorAll("[data-action]")) {
    bouton.addEventListener("click", () => {
      const danger = Number(bouton.dataset.danger || 0);
      const action = bouton.dataset.action;
      executer(action, {}, bouton.textContent.trim(), danger);
    });
  }
}

function initialiser() {
  initialiserFiltre();
  initialiserActionsStatiques();
  verifierAuth().then(rafraichir);
  setInterval(rafraichir, 3000);
  setInterval(verifierAuth, 30000);
  $("#journal-fermer").addEventListener("click", () => $("#journal-dialogue").close());
}

document.addEventListener("DOMContentLoaded", initialiser);
