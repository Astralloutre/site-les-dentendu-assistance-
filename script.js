/* ==========================================================
   SCRIPT — Page Service Maintenance Les Détendus
   1. Smooth scroll (Lenis)
   2. En-tête + barre de progression
   3. Menu mobile
   4. Révélations au scroll
   5. Effet 3D / parallax du hero
   6. Marquee infini
   7. Google Maps + recherche d'adresse + repère
   8. Message temporaire (toast)
   9. Formulaire en étapes (navigation + vérification des champs)
   10. Étape 1 : scanner de QR code
   11. Étape 2 : géolocalisation → étape 4 : adresse pré-remplie
   12. Envoi par e-mail (FormSubmit)  ← ADRESSE E-MAIL ICI
   ========================================================== */

// Active les animations CSS ".reveal" (si JS absent, tout reste visible)
document.documentElement.classList.add("js");

/* ---------- 1. SMOOTH SCROLL (Lenis) ---------- */
let lenis = null;
if (window.Lenis && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  lenis = new Lenis({ duration: 1.2, smoothWheel: true });
  // Boucle d'animation : Lenis met à jour le scroll à chaque frame
  const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}

// Liens d'ancre (#demande, #etapes...) : défilement doux
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (e) => {
    const href = link.getAttribute("href");
    if (!href || href === "#") return;
    const target = document.getElementById(href.slice(1));
    if (!target) return;
    e.preventDefault();
    closeMenu();
    if (lenis) lenis.scrollTo(target, { offset: -70 });
    else target.scrollIntoView({ behavior: "smooth" });
  });
});

/* ---------- 2. EN-TÊTE + BARRE DE PROGRESSION ---------- */
const header = document.getElementById("header");
const progress = document.getElementById("scrollProgress");

function onScroll() {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  header.classList.toggle("is-scrolled", y > 40);       // fond flouté après 40px
  if (progress) progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
}
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* ---------- 3. MENU MOBILE ---------- */
const burger = document.getElementById("burger");
const nav = document.getElementById("nav");

function closeMenu() {
  nav.classList.remove("is-open");
  burger.classList.remove("is-open");
  burger.setAttribute("aria-expanded", "false");
}
burger.addEventListener("click", () => {
  const open = nav.classList.toggle("is-open");
  burger.classList.toggle("is-open", open);
  burger.setAttribute("aria-expanded", String(open));
});

/* ---------- 4. RÉVÉLATIONS AU SCROLL ---------- */
// Chaque élément ".reveal" apparaît quand 15% de sa hauteur est visible
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("is-visible");
      revealObserver.unobserve(entry.target); // une seule fois
    }
  });
}, { threshold: 0.15 });
document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

/* ---------- 5. EFFET 3D DU HERO ---------- */
// Sur ordinateur : la scène s'incline selon la position de la souris
const heroVisual = document.getElementById("heroVisual");
const heroScene = document.getElementById("heroScene");
if (heroVisual && heroScene && window.matchMedia("(hover: hover)").matches) {
  heroVisual.addEventListener("mousemove", (e) => {
    const r = heroVisual.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;   // -0.5 → 0.5
    const y = (e.clientY - r.top) / r.height - 0.5;
    heroScene.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 14}deg)`;
  });
  heroVisual.addEventListener("mouseleave", () => { heroScene.style.transform = ""; });
}
// Sur tous les écrans : léger parallax vertical du visuel au scroll
window.addEventListener("scroll", () => {
  const y = Math.min(window.scrollY, 800);
  if (heroVisual) heroVisual.style.translate = `0 ${y * 0.12}px`;
}, { passive: true });

/* ---------- 6. MARQUEE INFINI ---------- */
// On duplique le groupe de mots : l'animation CSS translate de -50% boucle sans coupure
const track = document.querySelector(".marquee__track");
const group = track?.querySelector(".marquee__group");
if (track && group) {
 const clone = group.cloneNode(true);
 clone.setAttribute("aria-hidden", "true");
 track.appendChild(clone);
}

/* ---------- 7. GOOGLE MAPS ---------- */
// Clé navigateur : restreindre aux domaines du site dans Google Cloud.
// Activer Maps JavaScript API + Geocoding API et la facturation.
const GOOGLE_MAPS_API_KEY = "AIzaSyDStzYQWdbuVqLFqzwA_FH9SOThLfnJ-38";
const mapElement = document.getElementById("map");
const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const searchResults = document.getElementById("searchResults");
const pinEmpty = document.getElementById("pinEmpty");
const pinData = document.getElementById("pinData");
const pinAddress = document.getElementById("pinAddress");
const pinCoords = document.getElementById("pinCoords");
const googleMapsLink = document.getElementById("googleMapsLink");
let map, geocoder, AdvancedMarkerElement, PinElement;
let marker = null, current = null;
let pinVersion = 0, searchVersion = 0;

function mapMessage(message) {
  mapElement.replaceChildren();
  const p = document.createElement("p");
  p.className = "map-message";
  p.setAttribute("role", "status");
  p.textContent = message;
  mapElement.appendChild(p);
}
function mapReady() {
  if (map && geocoder) return true;
  showToast("Carte indisponible : vérifiez la configuration Google Maps.");
  return false;
}
window.gm_authFailure = () => {
  map = null;
  mapMessage("Google Maps : clé refusée. Vérifiez la clé API, les domaines autorisés et la facturation.");
};
window.initGoogleMap = async () => {
  try {
    const mapsLibrary = await google.maps.importLibrary("maps");
    ({ AdvancedMarkerElement, PinElement } = await google.maps.importLibrary("marker"));
    const { Geocoder } = await google.maps.importLibrary("geocoding");
    geocoder = new Geocoder();
    map = new mapsLibrary.Map(mapElement, {
      center: { lat: 49.1193, lng: 6.1757 }, zoom: 12,
      mapId: "DEMO_MAP_ID", // Remplacer par votre identifiant de carte en production.
      mapTypeControl: true, streetViewControl: true,
      fullscreenControl: true, gestureHandling: "cooperative"
    });
    map.addListener("click", (event) => {
      if (!event.latLng) return;
      if (event.stop) event.stop();
      setPin(event.latLng.lat(), event.latLng.lng());
    });
  } catch (error) {
    console.error("Initialisation Google Maps", error);
    map = null;
    mapMessage("Impossible de charger Google Maps. Vérifiez la configuration du projet Google Cloud.");
  }
};
function updateInfo() {
  pinEmpty.hidden = !!current;
  pinData.hidden = !current;
  if (!current) return;
  pinAddress.textContent = current.address;
  pinCoords.textContent = `${current.lat.toFixed(6)}, ${current.lng.toFixed(6)}`;
  googleMapsLink.href = `https://www.google.com/maps/search/?api=1&query=${current.lat},${current.lng}`;
}
// components = détail de l'adresse renvoyé par Google (n°, rue, code postal, ville)
async function setPin(lat, lng, address, components) {
  const version = ++pinVersion;
  if (marker) marker.map = null;
  const pin = new PinElement({ background: "#d9307d", borderColor: "#ffffff", glyphColor: "#c9d22a" });
  marker = new AdvancedMarkerElement({
    map, position: { lat, lng }, gmpDraggable: true,
    title: "Position de la cabine — déplacer pour ajuster", content: pin.element
  });
  marker.addListener("dragend", (event) => {
    if (event.latLng) setPin(event.latLng.lat(), event.latLng.lng());
  });
  // parts = { number, street, zip, city } : sert à remplir l'étape 4 tout seul
  current = { lat, lng, address: address || "Recherche de l’adresse…", parts: components ? googleParts(components) : null };
  updateInfo();
  if (address) { onPinChange(); return; }
  const found = await findAddress(lat, lng);
  if (version !== pinVersion || !current) return; // le repère a changé entre-temps
  current.address = found.label;
  current.parts = found.parts;
  updateInfo();
  onPinChange();
}

/* ----- Recherche de l'adresse à partir des coordonnées GPS -----
   1er essai : Google (Geocoding API).
   2e essai si Google échoue : Géoplateforme de l'État (adresses officielles
   françaises, gratuite, sans clé). Cela arrive par exemple quand la page est
   ouverte en local (C:/...) : la clé Google limitée au domaine du site refuse. */

// Transforme le détail Google en { number, street, zip, city }
function googleParts(components) {
  const part = (type) => components.find((c) => c.types.includes(type))?.long_name || "";
  return {
    number: part("street_number"),
    street: part("route"),
    zip: part("postal_code"),
    city: part("locality") || part("postal_town")
  };
}

// Abandonne une promesse si elle met trop de temps (Google peut ne jamais répondre si la clé est refusée)
function withTimeout(promise, ms) {
  return Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))]);
}

async function findAddress(lat, lng) {
  // 1. Google
  if (map && geocoder) {
    try {
      const { results } = await withTimeout(geocoder.geocode({ location: { lat, lng } }), 5000);
      const parts = results[0] ? googleParts(results[0].address_components) : null;
      if (parts && parts.street && parts.city) return { label: results[0].formatted_address, parts };
    } catch (error) {
      console.warn("Google n'a pas trouvé l'adresse, on essaie la Géoplateforme", error);
    }
  }
  // 2. Géoplateforme (data.geopf.fr) : uniquement en France
  try {
    const response = await withTimeout(fetch(`https://data.geopf.fr/geocodage/reverse?lon=${lng}&lat=${lat}&limit=1`), 8000);
    const data = await response.json();
    const p = data.features?.[0]?.properties;
    if (p) {
      return {
        label: p.label,
        parts: { number: p.housenumber || "", street: p.street || p.name || "", zip: p.postcode || "", city: p.city || "" }
      };
    }
  } catch (error) {
    console.warn("Géoplateforme indisponible", error);
  }
  return { label: "Adresse introuvable (position GPS conservée)", parts: null };
}
function resultMessage(message) {
  searchResults.replaceChildren();
  const li = document.createElement("li");
  li.className = "is-empty";
  li.textContent = message;
  searchResults.appendChild(li);
  searchResults.classList.add("is-open");
}
searchForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!mapReady()) return;
  const query = searchInput.value.trim();
  if (query.length < 3) return showToast("Saisissez au moins 3 caractères");
  const version = ++searchVersion;
  resultMessage("Recherche en cours…");
  try {
    const { results } = await geocoder.geocode({ address: query, componentRestrictions: { country: "FR" } });
    if (version !== searchVersion) return;
    searchResults.replaceChildren();
    if (!results.length) return resultMessage("Aucune adresse trouvée");
    results.slice(0, 5).forEach((result, index) => {
      const li = document.createElement("li");
      li.textContent = result.formatted_address;
      li.tabIndex = 0;
      li.dataset.testid = `address-result-${index}`;
      const choose = () => {
        ++searchVersion;
        const position = result.geometry.location;
        map.panTo(position);
        map.setZoom(17);
        setPin(position.lat(), position.lng(), result.formatted_address, result.address_components);
        searchInput.value = result.formatted_address;
        searchResults.classList.remove("is-open");
      };
      li.addEventListener("click", choose);
      li.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(); }
      });
      searchResults.appendChild(li);
    });
  } catch (error) {
    if (version !== searchVersion) return;
    resultMessage(String(error.code || error.message || error).includes("ZERO_RESULTS")
        ? "Aucune adresse trouvée" : "Recherche indisponible. Vérifiez que Geocoding API est activée.");
  }
});
document.addEventListener("click", (e) => {
  if (!searchForm.contains(e.target)) { ++searchVersion; searchResults.classList.remove("is-open"); }
});
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { ++searchVersion; searchResults.classList.remove("is-open"); }
});
// Le petit bouton "Ma position" fait la même chose que le gros bouton de l'étape 2
document.getElementById("locateBtn").addEventListener("click", () => locateUser());
document.getElementById("clearBtn").addEventListener("click", () => {
  ++pinVersion;
  if (marker) marker.map = null;
  marker = null;
  current = null;
  updateInfo();
  onPinChange();
});
// Chargement après l'initialisation du reste de la page.
setTimeout(() => {
  if (!GOOGLE_MAPS_API_KEY || GOOGLE_MAPS_API_KEY === "VOTRE_CLE_API_GOOGLE_MAPS") {
    mapMessage("Pour afficher Google Maps, renseignez GOOGLE_MAPS_API_KEY dans script.js.");
    return;
  }
  mapMessage("Chargement de Google Maps…");
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(GOOGLE_MAPS_API_KEY)}&loading=async&callback=initGoogleMap&v=weekly&language=fr&region=FR`;
  script.onerror = () => mapMessage("Google Maps ne se charge pas. Vérifiez votre connexion ou votre bloqueur de contenu.");
  document.head.appendChild(script);
}, 0);

/* ---------- 8. MESSAGE TEMPORAIRE (toast) ---------- */
// Affiche un petit message en bas de l'écran pendant 3,5 secondes
const toast = document.getElementById("toast");
let toastTimer = null;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-show"), 3500);
}

/* ---------- 9. FORMULAIRE EN ÉTAPES ---------- */
const wizard = document.getElementById("wizard");
const steps = [...wizard.querySelectorAll(".step")];               // les 6 écrans (5 étapes + confirmation)
const stepperItems = [...document.querySelectorAll(".stepper__item")];
let currentStep = 1;
let geoAsked = false; // pour ne demander la position automatiquement qu'une seule fois

// Affiche l'étape n et cache les autres
function goToStep(n) {
  currentStep = n;
  steps.forEach((step) => {
    const active = Number(step.dataset.step) === n;
    step.hidden = !active;
    step.classList.toggle("is-active", active);
  });
  // Pastilles : "faite" avant l'étape actuelle, "active" sur l'étape actuelle
  stepperItems.forEach((item, i) => {
    item.classList.toggle("is-done", i + 1 < n);
    item.classList.toggle("is-active", i + 1 === n);
  });
  // Remonte en haut du formulaire (utile sur téléphone)
  if (lenis) lenis.scrollTo(wizard, { offset: -90 });
  else wizard.scrollIntoView({ behavior: "smooth" });

  // Étape 2 : la carte était cachée, on la recentre maintenant qu'elle est visible
  if (n === 2) {
    if (map) map.setCenter(current ? { lat: current.lat, lng: current.lng } : { lat: 49.1193, lng: 6.1757 });
    // On demande la position automatiquement la première fois
    if (!geoAsked && !current) { geoAsked = true; locateUser(); }
  }
  if (n !== 1) stopCamera(); // on coupe la caméra si on quitte l'étape 1
}

// Vérifie les champs obligatoires de l'étape affichée (affiche la bulle d'erreur du navigateur)
function stepIsValid(n) {
  const fields = steps[n - 1].querySelectorAll("input[required], select[required], input[pattern]");
  for (const field of fields) {
    if (!field.reportValidity()) return false;
  }
  return true;
}

// Boutons "Continuer" et "Retour" de toutes les étapes
wizard.querySelectorAll("[data-next]").forEach((btn) => btn.addEventListener("click", () => {
  if (!stepIsValid(currentStep)) return;
  if (currentStep === 2 && !current) showToast("Pas de position : saisissez l’adresse à l’étape suivante.");
  goToStep(currentStep + 1);
}));
wizard.querySelectorAll("[data-prev]").forEach((btn) => btn.addEventListener("click", () => goToStep(currentStep - 1)));

/* ---------- 10. ÉTAPE 1 : SCANNER DE QR CODE ---------- */
const scanStartBtn = document.getElementById("scanStartBtn");
const scanStopBtn = document.getElementById("scanStopBtn");
const scanFileInput = document.getElementById("scanFileInput");
const qrReader = document.getElementById("qrReader");
const productId = document.getElementById("productId");
let qrScanner = null; // objet Html5Qrcode (créé au premier scan)

// Récupère l'identifiant du produit dans le texte du QR code.
// Accepte : "WC-042"  |  {"id":"WC-042"}  |  "id=WC-042;chantier=Metz"  |  un lien "...?id=WC-042"
// Si votre QR code utilise un autre nom que id / produit / cabine, ajoutez-le dans ID_KEYS.
const ID_KEYS = ["id", "produit", "product", "cabine", "ref", "reference"];
function extractProductId(text) {
  text = text.trim();
  try { // format JSON
    const obj = JSON.parse(text);
    if (obj && typeof obj === "object") {
      const key = Object.keys(obj).find((k) => ID_KEYS.includes(k.toLowerCase()));
      if (key) return String(obj[key]);
    }
  } catch { /* pas du JSON */ }
  try { // format lien avec paramètre ?id=...
    const url = new URL(text);
    for (const key of ID_KEYS) if (url.searchParams.get(key)) return url.searchParams.get(key);
  } catch { /* pas un lien */ }
  // format clé=valeur ou clé: valeur
  for (const part of text.split(/[;\n&,]/)) {
    const match = part.match(/^\s*([^=:]+?)\s*[=:]\s*(.+?)\s*$/);
    if (match && ID_KEYS.includes(match[1].toLowerCase())) return match[2];
  }
  return text; // sinon : tout le texte du QR code est l'identifiant
}

// Appelé quand un QR code a été lu (caméra ou photo)
function onQrRead(text) {
  stopCamera();
  productId.value = extractProductId(text);
  addrNumber.value = productId.value; // l'identifiant du QR code va aussi dans le champ "N°" de l'étape 4
  showToast(`Produit ${productId.value} enregistré`);
  setTimeout(() => goToStep(2), 800); // passe tout seul à l'étape 2
}

async function startCamera() {
  if (!window.Html5Qrcode) return showToast("Le scanner ne s'est pas chargé. Vérifiez votre connexion.");
  if (!qrScanner) qrScanner = new Html5Qrcode("qrReader");
  qrReader.hidden = false;
  scanStartBtn.hidden = true;
  scanStopBtn.hidden = false;
  try {
    await qrScanner.start(
      { facingMode: "environment" },                  // caméra arrière
      { fps: 10, qrbox: { width: 240, height: 240 } }, // carré de visée
      (decodedText) => onQrRead(decodedText),
      () => {}                                         // rien trouvé sur cette image : on ignore
    );
  } catch (error) {
    console.error("Caméra", error);
    showToast("Caméra inaccessible : autorisez-la ou importez une photo du QR code.");
    stopCamera();
  }
}

async function stopCamera() {
  if (qrScanner && qrScanner.isScanning) {
    try { await qrScanner.stop(); } catch { /* déjà arrêtée */ }
  }
  qrReader.hidden = true;
  scanStartBtn.hidden = false;
  scanStopBtn.hidden = true;
}

scanStartBtn.addEventListener("click", startCamera);
scanStopBtn.addEventListener("click", stopCamera);

// Lecture du QR code depuis une photo
// ⚠ Le champ "Importer une photo" (id="scanFileInput") n'est plus dans le HTML.
// Avant, scanFileInput valait null → "addEventListener" plantait ici et TOUT le reste
// du script (géolocalisation, envoi du formulaire...) ne se lançait jamais.
// Le "if" protège le script : ce code ne s'exécute que si le champ existe.
if (scanFileInput) {
  scanFileInput.addEventListener("change", async () => {
    const file = scanFileInput.files[0];
    if (!file) return;
    if (!window.Html5Qrcode) return showToast("Le scanner ne s'est pas chargé. Vérifiez votre connexion.");
    await stopCamera();
    if (!qrScanner) qrScanner = new Html5Qrcode("qrReader");
    try {
      onQrRead(await qrScanner.scanFile(file, false));
    } catch {
      showToast("Aucun QR code trouvé sur cette image.");
    }
    scanFileInput.value = ""; // permet de réimporter la même photo
  });
}

/* ---------- 11. ÉTAPE 2 : GÉOLOCALISATION → ÉTAPE 4 : ADRESSE ---------- */
const geoStatus = document.getElementById("geoStatus");
const addrNumber = document.getElementById("addrNumber");
const addrStreet = document.getElementById("addrStreet");
const addrZip = document.getElementById("addrZip");
const addrCity = document.getElementById("addrCity");

// Boutons qui lancent la géolocalisation (étape 2 et étape 4)
const geoButtons = ["geoBtn", "locateBtn", "fillAddrBtn"].map((id) => document.getElementById(id));
let geoRequest = 0;     // numéro de la demande en cours (on ignore les anciennes réponses)
let geoWatchdog = null; // minuteur de secours si le navigateur ne répond jamais

// Affiche le message dans l'étape 2 ET en toast (visible même si on est à l'étape 4)
function geoMessage(message, toastToo = false) {
  geoStatus.textContent = message;
  if (toastToo) showToast(message);
}

// Active / désactive les boutons pendant la recherche
function setGeoBusy(busy) {
  geoButtons.forEach((btn) => { if (btn) btn.disabled = busy; });
}

// Fin d'une demande (réussie ou non)
function endGeo() {
  clearTimeout(geoWatchdog);
  setGeoBusy(false);
}

// Vrai si la page est affichée dans une iframe (ex : intégrée dans le site Solocal)
function inIframe() {
  try { return window.self !== window.top; } catch { return true; }
}

// Message d'erreur adapté à chaque cas
function geoErrorMessage(error) {
  if (error.code === 1) { // PERMISSION_DENIED
    if (inIframe()) return "Localisation bloquée : la page est intégrée dans un autre site. Il faut ajouter allow=\"geolocation\" sur l'iframe.";
    return "Localisation refusée : cliquez sur le cadenas à gauche de l’adresse du site, autorisez « Position », puis réessayez.";
  }
  if (error.code === 2) return "Position introuvable : activez la localisation de l’appareil (Windows : Paramètres › Confidentialité › Localisation).";
  return "Position trop longue à trouver. Réessayez, recherchez l’adresse ou cliquez sur la carte.";
}

// Position reçue : on pose le repère et on cherche l'adresse
function applyPosition(lat, lng) {
  geoMessage("Position trouvée, recherche de l’adresse…");
  if (map && geocoder && AdvancedMarkerElement && PinElement) {
    try {
      // Carte chargée : setPin() cherche l'adresse puis appelle onPinChange()
      map.panTo({ lat, lng });
      map.setZoom(17);
      setPin(lat, lng);
      return;
    } catch (error) {
      console.error("Repère impossible à poser, on continue sans la carte", error);
    }
  }
  // Carte indisponible : on garde les coordonnées GPS et on cherche quand même l'adresse
  current = { lat, lng, address: "Recherche de l’adresse…", parts: null };
  updateInfo();
  findAddress(lat, lng).then((found) => {
    if (!current || current.lat !== lat) return;
    current.address = found.label;
    current.parts = found.parts;
    updateInfo();
    onPinChange();
  });
}

// Demande la position à l'appareil
function locateUser() {
  // 1. La géolocalisation n'existe pas du tout
  if (!navigator.geolocation) {
    return geoMessage("Géolocalisation non disponible sur cet appareil.", true);
  }
  // 2. Les navigateurs refusent la position si la page n'est pas en https://
  //    (ex : page ouverte en http:// ou depuis un fichier C:/...)
  if (!window.isSecureContext) {
    return geoMessage("La position ne marche qu’en https:// : ouvrez la page depuis le site en ligne (GitHub Pages), pas depuis le fichier.", true);
  }
  // 3. Pas de réseau : la recherche d'adresse ne marchera pas
  if (!navigator.onLine) {
    return geoMessage("Pas de réseau : recherchez l’adresse ou continuez, vous pourrez la saisir à l’étape 4.", true);
  }

  // Chaque clic lance une NOUVELLE demande (l'ancienne est ignorée si elle répond plus tard).
  // Avant, si la 1re demande automatique restait bloquée, les clics suivants ne faisaient rien.
  const request = ++geoRequest;
  setGeoBusy(true);
  geoMessage("Recherche de votre position… Autorisez la localisation si le navigateur vous le demande.");

  // Minuteur de secours : si le navigateur ne répond jamais (fenêtre d'autorisation ignorée,
  // demande bloquée en silence...), on débloque les boutons au bout de 25 s
  clearTimeout(geoWatchdog);
  geoWatchdog = setTimeout(() => {
    if (request !== geoRequest) return;
    ++geoRequest; // les réponses tardives seront ignorées
    endGeo();
    geoMessage("Pas de réponse du navigateur : vérifiez que la position est autorisée pour ce site, puis réessayez.", true);
  }, 25000);

  // highAccuracy = true : GPS du téléphone. Sur un PC sans GPS, on réessaie en précision normale.
  const ask = (highAccuracy) => {
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (request !== geoRequest) return; // une demande plus récente a été lancée
      endGeo();
      applyPosition(coords.latitude, coords.longitude);
    }, (error) => {
      if (request !== geoRequest) return;
      console.warn("Géolocalisation", error.code, error.message);
      // Délai dépassé ou position introuvable en haute précision → 2e essai en précision normale
      if (highAccuracy && error.code !== 1) return ask(false);
      endGeo();
      geoMessage(geoErrorMessage(error), true);
    }, { enableHighAccuracy: highAccuracy, timeout: highAccuracy ? 10000 : 12000, maximumAge: 60000 });
  };
  ask(true);
}
document.getElementById("geoBtn").addEventListener("click", locateUser);

// Appelé à chaque fois que le repère change (GPS, clic carte, recherche, effacer)
// → met à jour le message de l'étape 2 et pré-remplit les champs de l'étape 4
function onPinChange() {
  if (!current) {
    geoStatus.textContent = "Aucune position enregistrée.";
    return;
  }
  geoStatus.textContent = `Position enregistrée : ${current.address}`;
  const parts = current.parts;
  if (!parts) return; // adresse pas encore trouvée
  // Remplissage automatique de l'étape 4 : le client n'a rien à taper
  // Le champ "N°" est réservé à l'identifiant du QR code :
  // le numéro de rue est donc mis au début du champ "Rue" (ex : "18 Place d'Armes")
  addrStreet.value = `${parts.number} ${parts.street}`.trim();
  addrZip.value = parts.zip;
  addrCity.value = parts.city;
  if (parts.street && parts.city) showToast("Adresse enregistrée automatiquement");
}

// Le champ "N°" (étape 4) et l'identifiant du produit (étape 1) restent toujours identiques :
// si le client corrige l'un, l'autre est mis à jour
productId.addEventListener("input", () => { addrNumber.value = productId.value; });
addrNumber.addEventListener("input", () => { productId.value = addrNumber.value; });

// Bouton de l'étape 4 : relance la position si les champs sont vides
document.getElementById("fillAddrBtn").addEventListener("click", locateUser);

/* ---------- 12. ENVOI PAR E-MAIL (FormSubmit) ---------- */
/* ===================================================================
   ➜ ICI : L'ADRESSE QUI REÇOIT LES DEMANDES
   Un site GitHub Pages ne peut pas envoyer d'e-mail tout seul : on passe
   par FormSubmit (gratuit, sans compte). À la toute première demande,
   FormSubmit envoie un e-mail "Activate Form" à cette adresse :
   il faut cliquer sur le bouton d'activation, sinon rien n'arrive.
   =================================================================== */
const EMAIL_DESTINATAIRE = "commercial@lesdetendus-loc.fr";

const sendBtn = document.getElementById("sendBtn");

sendBtn.addEventListener("click", async () => {
  if (!stepIsValid(5)) return;
  if (document.getElementById("honey").value) return; // robot détecté : on n'envoie rien
  if (!navigator.onLine) return showToast("Pas de réseau : réessayez une fois connecté.");

  const value = (id) => document.getElementById(id).value.trim();
  // L'adresse ne reprend pas "N°" (c'est l'identifiant du QR code) : le numéro de rue est déjà dans "Rue"
  const fullAddress = `${value("addrStreet")}, ${value("addrZip")} ${value("addrCity")}`;

  // Contenu de l'e-mail : chaque ligne devient une ligne du tableau reçu
  const data = {
    _subject: `Demande d'intervention — produit ${value("productId")}`,
    _template: "table",           // e-mail présenté en tableau
    _captcha: "false",
    "Identifiant produit": value("productId"),
    "Vous êtes": value("clientType"),
    "Adresse": fullAddress,
    "Coordonnées GPS": current ? `${current.lat.toFixed(6)}, ${current.lng.toFixed(6)}` : "Non partagées",
    "Lien Google Maps": current ? `https://www.google.com/maps/search/?api=1&query=${current.lat},${current.lng}` : "—",
    "Nom": value("lastName"),
    "Prénom": value("firstName"),
    "Téléphone": value("phone"),
    email: value("email"),         // "email" : le commercial pourra répondre directement au client
    _replyto: value("email")
  };

  sendBtn.disabled = true;
  sendBtn.querySelector("span").textContent = "Envoi en cours…";
  try {
    const response = await fetch(`https://formsubmit.co/ajax/${EMAIL_DESTINATAIRE}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(data)
    });
    const result = await response.json();
    console.log("Réponse FormSubmit", result); // visible avec F12 > Console
    if (String(result.success) !== "true") throw new Error(result.message || "Envoi refusé");
    goToStep(6); // écran de confirmation
  } catch (error) {
    console.error("Envoi", error);
    // 1er envoi : FormSubmit attend que l'adresse soit activée (mail "Activate Form" reçu par le commercial)
    if (/activat/i.test(error.message)) {
      showToast("Formulaire pas encore activé : cliquez sur « Activate Form » dans le mail reçu par " + EMAIL_DESTINATAIRE + ".");
    } else {
      showToast("Envoi impossible pour le moment. Appelez-nous au 03 87 38 44 89.");
    }
  } finally {
    sendBtn.disabled = false;
    sendBtn.querySelector("span").textContent = "Envoyer ma demande";
  }
});

// "Faire une autre demande" : on vide tout et on revient à l'étape 1
document.getElementById("restartBtn").addEventListener("click", () => {
  wizard.querySelectorAll("input, select").forEach((field) => { field.value = ""; });
  document.getElementById("clearBtn").click(); // efface le repère de la carte
  geoAsked = false;
  goToStep(1);
});
