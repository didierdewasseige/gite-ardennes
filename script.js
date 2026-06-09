// ===== ANIMATION AU SCROLL =====
// On sélectionne toutes les sections
const sections = document.querySelectorAll('section');

// On ajoute la classe 'apparition' à chaque section
sections.forEach(section => {
  section.classList.add('apparition');
});

// On crée un "observateur" qui surveille quand les sections entrent dans l'écran
const observateur = new IntersectionObserver((entrees) => {
  entrees.forEach(entree => {
    if (entree.isIntersecting) {
      entree.target.classList.add('visible');
    }
  });
}, { threshold: 0.1 });

// On dit à l'observateur de surveiller chaque section
sections.forEach(section => {
  observateur.observe(section);
});


// ===== CONFIRMATION FORMULAIRE =====
const formulaire = document.querySelector('form');

formulaire.addEventListener('submit', function(evenement) {
  // On empêche le rechargement de la page
  evenement.preventDefault();

  // On remplace le formulaire par un message de confirmation
  formulaire.innerHTML = `
    <div class="confirmation">
      <p>✅ Merci pour votre demande !</p>
      <p>Nous vous répondrons dans les 24h.</p>
    </div>
  `;
});
// ===== CARTE LEAFLET =====

// Coordonnées du gîte (ici : Bouillon, Ardennes belges)
const latitude = 49.7950;
const longitude = 5.0685;

// Initialiser la carte centrée sur ces coordonnées
const carte = L.map('carte').setView([latitude, longitude], 13);

// Ajouter le fond de carte (tuiles OpenStreetMap — gratuit)
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '© OpenStreetMap contributors'
}).addTo(carte);

// Ajouter un marqueur
const marqueur = L.marker([latitude, longitude]).addTo(carte);

// Ajouter une popup sur le marqueur
marqueur.bindPopup(`
  <strong>Gîte Les Ardennes</strong><br>
  Bouillon, Belgique<br>
  <a href="https://maps.google.com/?q=${latitude},${longitude}" target="_blank">
    Ouvrir dans Google Maps
  </a>
`).openPopup();
// Marqueurs pour les points d'intérêt proches
L.marker([49.800, 5.060]).bindPopup("Château de Bouillon — 1km").addTo(carte);
L.marker([49.790, 5.080]).bindPopup("Sentier de randonnée").addTo(carte);
// ===== POI ALENTOURS =====

// Coordonnées du gîte
const GITE_LAT = 49.7950;
const GITE_LON = 5.0685;
const RAYON    = 25000; // 25km en mètres

// Correspondance type → tag OpenStreetMap
const TYPES = {
  restaurant: 'amenity=restaurant',
  bakery:     'shop=bakery',
  attraction: 'tourism=attraction'
};

// Calcul de distance entre deux points GPS (formule Haversine)
function calculerDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) ** 2 +
            Math.cos(lat1 * Math.PI / 180) *
            Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)));
}

async function chargerPOI(type) {
  const tag = TYPES[type];
  const liste = document.getElementById('liste-poi');
  liste.innerHTML = '<p>Chargement...</p>';

  // La requête Overpass — c'est le "langage" de cette API
  const requete = `
    [out:json];
    node[${tag}](around:${RAYON},${GITE_LAT},${GITE_LON});
    out 8;
  `;

  try {
    const reponse = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      body: requete
    });

    const donnees = await reponse.json();
    const elements = donnees.elements;

    if (elements.length === 0) {
      liste.innerHTML = '<p>Aucun résultat dans ce rayon.</p>';
      return;
    }

    // On construit une carte HTML pour chaque résultat
    liste.innerHTML = elements.map(poi => {
      const nom      = poi.tags.name || 'Sans nom';
      const distance = calculerDistance(
        GITE_LAT, GITE_LON, poi.lat, poi.lon
      );
      return `
        <div class="poi-carte">
          <div class="poi-nom">${nom}</div>
          <div class="poi-distance">${distance} m du gîte</div>
        </div>
      `;
    }).join('');

  } catch (erreur) {
    liste.innerHTML = '<p>Impossible de charger les données.</p>';
  }
}

// Gestion des boutons filtres
document.querySelectorAll('.filtre').forEach(bouton => {
  bouton.addEventListener('click', function() {
    document.querySelectorAll('.filtre').forEach(b => b.classList.remove('actif'));
    this.classList.add('actif');
    chargerPOI(this.dataset.type);
  });
});

// Chargement initial
chargerPOI('restaurant');