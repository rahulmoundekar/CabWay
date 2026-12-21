/**
 * CabWay — Interactive Fare Estimator, Validation, Multi-Page Controller & Theme/Logo Studio
 * Serving Pune, Mumbai & Nearby Maharashtra Outstation Routes
 */

(function () {
  "use strict";

  // Enforce HTTPS automatically in production while leaving local dev servers untouched
  if (
    typeof window !== "undefined" &&
    window.location &&
    window.location.protocol === "http:" &&
    window.location.hostname &&
    !/^(localhost|127\.0\.0\.1|\[::1\])$/i.test(window.location.hostname)
  ) {
    window.location.replace(window.location.href.replace(/^http:/i, "https:"));
    return;
  }

  const WHATSAPP_NUMBER = "919527070798";
  const DISPLAY_PHONE = "+91 95270 70798";
  const COOKIE_CONSENT_KEY = "cabway_cookie_consent";
  const ANALYTICS_CONFIG = {
    // Optional third-party measurement IDs; leave blank until activated in Cloudflare/GA4
    cloudflareBeaconToken: "",
    ga4MeasurementId: "",
  };

  /* ------------------------------------------------------------------------
     Consent-Aware Privacy-First Analytics
     ------------------------------------------------------------------------ */
  const CabWayAnalytics = {
    hasConsent() {
      try {
        if (navigator.doNotTrack === "1" || window.doNotTrack === "1") return false;
        return localStorage.getItem(COOKIE_CONSENT_KEY) === "all";
      } catch (_) {
        return false;
      }
    },
    enableExternalAnalytics() {
      if (!this.hasConsent()) return;
      if (ANALYTICS_CONFIG.cloudflareBeaconToken && !document.getElementById("cw-cf-analytics")) {
        const s = document.createElement("script");
        s.id = "cw-cf-analytics";
        s.defer = true;
        s.src = "https://static.cloudflareinsights.com/beacon.min.js";
        s.setAttribute("data-cf-beacon", JSON.stringify({ token: ANALYTICS_CONFIG.cloudflareBeaconToken }));
        document.head.appendChild(s);
      }
      if (ANALYTICS_CONFIG.ga4MeasurementId && !document.getElementById("cw-ga4-analytics")) {
        const s = document.createElement("script");
        s.id = "cw-ga4-analytics";
        s.async = true;
        s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ANALYTICS_CONFIG.ga4MeasurementId)}`;
        document.head.appendChild(s);
        window.dataLayer = window.dataLayer || [];
        window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
        window.gtag("js", new Date());
        window.gtag("config", ANALYTICS_CONFIG.ga4MeasurementId, { anonymize_ip: true });
      }
    },
    track(eventName, meta) {
      if (!this.hasConsent()) return;
      const payload = {
        event: eventName,
        page: window.location.pathname.split("/").pop() || "index.html",
        ts: new Date().toISOString(),
        ...(meta && typeof meta === "object" ? meta : {}),
      };
      try {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push(payload);
        if (typeof window.gtag === "function") {
          window.gtag("event", eventName, meta || {});
        }
        const existing = JSON.parse(sessionStorage.getItem("cabway_analytics_events") || "[]");
        existing.push(payload);
        sessionStorage.setItem("cabway_analytics_events", JSON.stringify(existing.slice(-30)));
      } catch (_) {}
    },
  };

  /* ------------------------------------------------------------------------
     Front-End Anti-Spam Protection (Honeypot, Payload Check & Burst Cooldown)
     ------------------------------------------------------------------------ */
  const SpamGuard = {
    lastSubmittedAt: {},
    isHoneypotTripped(form) {
      const hp = form ? form.querySelector('input[name="website"]') : null;
      return Boolean(hp && hp.value.trim().length > 0);
    },
    containsSpamContent(value) {
      if (!value) return false;
      const str = String(value);
      if (/<\s*script|javascript:|\[url=/i.test(str)) return true;
      const urls = str.match(/https?:\/\/|www\./gi);
      return Boolean(urls && urls.length >= 2);
    },
    isRateLimited(key, cooldownMs) {
      const last = this.lastSubmittedAt[key] || 0;
      return Date.now() - last < cooldownMs;
    },
    markSubmitted(key) {
      this.lastSubmittedAt[key] = Date.now();
    },
  };

  /* ------------------------------------------------------------------------
     Vehicle Rate Card (Matching User's Exact Inventory & Rates)
     ------------------------------------------------------------------------ */
  const CAB_RATES = {
    sedan: {
      id: "sedan",
      name: "Sedan",
      models: "Maruti Dzire / Tour S / Hyundai Aura",
      seats: "4 Passengers",
      bags: "3 Suitcases",
      ac: "Full AC",
      city: { base: 199, includedKm: 4, perKm: 14 },
      airport: { base: 449, includedKm: 10, perKm: 14 },
      oneway: { perKm: 14, minKm: 130, returnBuffer: 250 },
      roundtrip: { perKm: 14, minKmPerDay: 250, driverAllowance: 300 },
      puneMumbaiDrop: 3200,
      puneMumbaiPickup: 3200,
    },
    ertiga: {
      id: "ertiga",
      name: "Ertiga / Rumion",
      models: "Maruti Ertiga / Toyota Rumion",
      seats: "6–7 Passengers",
      bags: "4 Suitcases",
      ac: "Front + Rear AC",
      city: { base: 249, includedKm: 4, perKm: 15 },
      airport: { base: 549, includedKm: 10, perKm: 15 },
      oneway: { perKm: 15, minKm: 130, returnBuffer: 300 },
      roundtrip: { perKm: 15, minKmPerDay: 250, driverAllowance: 350 },
      puneMumbaiDrop: 3500,
      puneMumbaiPickup: 3500,
    },
    innova: {
      id: "innova",
      name: "Toyota Innova",
      models: "Toyota Innova (7-Seater)",
      seats: "7 Passengers",
      bags: "5 Large Bags",
      ac: "Dual-Zone AC",
      city: { base: 299, includedKm: 4, perKm: 18 },
      airport: { base: 649, includedKm: 10, perKm: 18 },
      oneway: { perKm: 18, minKm: 130, returnBuffer: 350 },
      roundtrip: { perKm: 18, minKmPerDay: 250, driverAllowance: 400 },
      puneMumbaiDrop: 4500,
      puneMumbaiPickup: 4500,
    },
    crysta: {
      id: "crysta",
      name: "Innova Crysta",
      models: "Innova Crysta (White & Black)",
      seats: "7 Passengers",
      bags: "5 Large Suitcases",
      ac: "Tri-Zone Climate AC",
      city: { base: 349, includedKm: 4, perKm: 20 },
      airport: { base: 749, includedKm: 10, perKm: 20 },
      oneway: { perKm: 20, minKm: 130, returnBuffer: 400 },
      roundtrip: { perKm: 20, minKmPerDay: 250, driverAllowance: 450 },
      puneMumbaiDrop: 5000,
      puneMumbaiPickup: 5000,
    },
    hycross: {
      id: "hycross",
      name: "Innova Hycross",
      models: "Toyota Innova Hycross (Luxury Hybrid)",
      seats: "7 Passengers",
      bags: "5 Large Suitcases",
      ac: "Ottoman Lounge & Panoramic AC",
      city: { base: 399, includedKm: 4, perKm: 25 },
      airport: { base: 899, includedKm: 10, perKm: 25 },
      oneway: { perKm: 25, minKm: 130, returnBuffer: 500 },
      roundtrip: { perKm: 25, minKmPerDay: 250, driverAllowance: 500 },
      puneMumbaiDrop: 6000,
      puneMumbaiPickup: 6000,
    },
    tempo: {
      id: "tempo",
      name: "Tempo Traveller",
      models: "Force Tempo Traveller (12–17S)",
      seats: "12–17 Passengers",
      bags: "12 Large Bags",
      ac: "Pushback Seats & Roof AC",
      city: { base: 999, includedKm: 15, perKm: 28 },
      airport: { base: 1499, includedKm: 15, perKm: 28 },
      oneway: { perKm: 28, minKm: 250, returnBuffer: 0 },
      roundtrip: { perKm: 28, minKmPerDay: 300, driverAllowance: 600 },
    },
    urbania: {
      id: "urbania",
      name: "Force Urbania",
      models: "Force Urbania Luxury Van (13–17S)",
      seats: "13–17 Passengers",
      bags: "14 Large Bags",
      ac: "Individual AC Louvers & Recliners",
      city: { base: 1199, includedKm: 15, perKm: 36 },
      airport: { base: 1799, includedKm: 15, perKm: 36 },
      oneway: { perKm: 36, minKm: 250, returnBuffer: 0 },
      roundtrip: { perKm: 36, minKmPerDay: 300, driverAllowance: 600 },
    },
    bus: {
      id: "bus",
      name: "32 / 45 Seater Bus",
      models: "32-Seater Starbus & 45-Seater Luxury Coach",
      seats: "32 or 45 Passengers",
      bags: "Full Luggage Bay",
      ac: "High-Capacity Coach AC",
      city: { base: 2499, includedKm: 25, perKm: 45 },
      airport: { base: 3499, includedKm: 25, perKm: 45 },
      oneway: { perKm: 45, minKm: 250, returnBuffer: 0 },
      roundtrip: { perKm: 45, minKmPerDay: 300, driverAllowance: 800 },
    },
  };

  const TRIP_LABELS = {
    city: "City Ride",
    airport: "Airport Transfer",
    oneway: "Outstation One-Way",
    roundtrip: "Outstation Round-Trip",
  };

  const POPULAR_PACKAGES = {
    "pune-mumbai-sedan": {
      id: "pune-mumbai-sedan",
      title: "Pune ↔ Mumbai Special — Sedan (Dzire / Aura)",
      tripType: "oneway",
      pickup: "Pune City (Kothrud / Baner / Viman Nagar)",
      drop: "Mumbai Airport (BOM T2) / Dadar",
      distance: 162,
      cab: "sedan",
      days: 1,
      notes: "Pune-Mumbai Special ₹3,200 All Included (Sedan: Dzire / Aura).",
    },
    "pune-mumbai-ertiga": {
      id: "pune-mumbai-ertiga",
      title: "Pune ↔ Mumbai Special — Ertiga / Rumion",
      tripType: "oneway",
      pickup: "Hinjewadi / Wakad / Baner, Pune",
      drop: "Mumbai Airport (CSMIA T1/T2) / BKC",
      distance: 155,
      cab: "ertiga",
      days: 1,
      notes: "Pune-Mumbai Special ₹3,500 All Included (Ertiga / Rumion).",
    },
    "pune-mumbai-crysta-drop": {
      id: "pune-mumbai-crysta-drop",
      title: "Pune → Mumbai Drop — Innova Crysta",
      tripType: "airport",
      pickup: "Pune City (Koregaon Park / Kothrud / Kharadi)",
      drop: "Mumbai Airport (CSMIA T2) / South Mumbai",
      distance: 165,
      cab: "crysta",
      days: 1,
      notes: "Innova Crysta Pune-to-Mumbai Drop ₹5,000 All Included.",
    },
    "mumbai-pune-crysta-pickup": {
      id: "mumbai-pune-crysta-pickup",
      title: "Mumbai → Pune Pickup — Innova Crysta",
      tripType: "airport",
      pickup: "Mumbai Airport (CSMIA T2) / Andheri",
      drop: "Pune City (Baner / Shivajinagar / Viman Nagar)",
      distance: 165,
      cab: "crysta",
      days: 1,
      notes: "Innova Crysta Mumbai-to-Pune Pickup ₹5,000 + Parking Extra (Share flight no.).",
    },
    "pune-mumbai-hycross-drop": {
      id: "pune-mumbai-hycross-drop",
      title: "Pune → Mumbai Drop — Innova Hycross",
      tripType: "airport",
      pickup: "Pune City (Koregaon Park / Baner / Viman Nagar)",
      drop: "Mumbai Airport (CSMIA T2) / BKC / South Mumbai",
      distance: 165,
      cab: "hycross",
      days: 1,
      notes: "Innova Hycross Pune-to-Mumbai Drop ₹6,000 All Included.",
    },
    "pune-airport-transfer": {
      id: "pune-airport-transfer",
      title: "Pune Airport (PNQ) Pickup / Drop",
      tripType: "airport",
      pickup: "Hinjewadi Phase 1 / Wakad, Pune",
      drop: "Pune Airport (PNQ), Lohegaon",
      distance: 24,
      cab: "sedan",
      days: 1,
      notes: "On-time Pune Airport transfer with 45 min flight delay buffer.",
    },
    "half-day-pune": {
      id: "half-day-pune",
      title: "Half-Day Local Rental (4 Hrs / 40 Km)",
      tripType: "city",
      pickup: "Pune City Pickup",
      drop: "Local Pune Multi-Stop (4 Hrs / 40 Km)",
      distance: 40,
      cab: "sedan",
      days: 1,
      isLocalRental: true,
      notes: "4 Hours / 40 Km local Pune rental.",
    },
    "pune-lonavala": {
      id: "pune-lonavala",
      title: "Pune ↔ Lonavala & Khandala Weekend",
      tripType: "roundtrip",
      pickup: "Pune City",
      drop: "Lonavala & Bhushi Dam",
      distance: 68,
      cab: "ertiga",
      days: 1,
      notes: "Weekend hill-station getaway.",
    },
    "pune-mahabaleshwar": {
      id: "pune-mahabaleshwar",
      title: "Pune ↔ Mahabaleshwar & Panchgani (2 Days)",
      tripType: "roundtrip",
      pickup: "Pune City",
      drop: "Mahabaleshwar Market / Panchgani",
      distance: 120,
      cab: "crysta",
      days: 2,
      notes: "2-Day family trip in Innova Crysta.",
    },
    "pune-shirdi": {
      id: "pune-shirdi",
      title: "Pune ↔ Shirdi Darshan Express",
      tripType: "roundtrip",
      pickup: "Pune City",
      drop: "Shirdi Sai Baba Temple",
      distance: 185,
      cab: "innova",
      days: 1,
      notes: "Same-day or overnight Shirdi darshan in Toyota Innova.",
    },
    "pune-alibaug": {
      id: "pune-alibaug",
      title: "Pune ↔ Alibaug Coastal Beach Tour",
      tripType: "roundtrip",
      pickup: "Pune City",
      drop: "Alibaug Beach & Kolaba Fort",
      distance: 145,
      cab: "ertiga",
      days: 2,
      notes: "2-Day coastal getaway via Khopoli–Pali route.",
    },
    "pune-nashik": {
      id: "pune-nashik",
      title: "Pune ↔ Nashik & Trimbakeshwar Tour",
      tripType: "roundtrip",
      pickup: "Pune City",
      drop: "Nashik Sula Vineyards & Trimbakeshwar",
      distance: 210,
      cab: "sedan",
      days: 2,
      notes: "2-Day Nashik vineyard & Jyotirlinga darshan tour.",
    },
    "pune-goa": {
      id: "pune-goa",
      title: "Pune ↔ Goa Beach Holiday Tour",
      tripType: "roundtrip",
      pickup: "Pune City",
      drop: "North & South Goa Beaches",
      distance: 450,
      cab: "crysta",
      days: 4,
      notes: "4-Day Pune to Goa trip via Amboli / Chorla Ghat.",
    },
    "pune-gokarna": {
      id: "pune-gokarna",
      title: "Pune ↔ Gokarna Om Beach & Temple Tour",
      tripType: "roundtrip",
      pickup: "Pune City",
      drop: "Gokarna Om Beach & Mahabaleshwar Temple",
      distance: 560,
      cab: "crysta",
      days: 4,
      notes: "4-Day Pune to Gokarna coastal heritage trip.",
    },
    "pune-darshan": {
      id: "pune-darshan",
      title: "Pune City Darshan Tour (8 Hrs / 80 Km)",
      tripType: "city",
      pickup: "Pune City / Hotel / Station",
      drop: "Pune Darshan (Shaniwar Wada, Sinhagad, Aga Khan Palace)",
      distance: 80,
      cab: "sedan",
      days: 1,
      isLocalRental: true,
      notes: "Full-day Pune Darshan sightseeing tour (Shaniwar Wada, Dagdusheth, Aga Khan Palace, Sinhagad, Khadakwasla).",
    },
  };

  const PUNE_HINTS = [
    "pune", "hinjewadi", "baner", "kothrud", "viman nagar",
    "kharadi", "wakad", "koregaon park", "shivajinagar", "magarpatta", "pnq", "lohegaon",
  ];

  const MUMBAI_HINTS = [
    "mumbai", "bom", "csmia", "andheri", "bandra", "bkc",
    "dadar", "colaba", "thane", "vashi", "navi mumbai", "panvel", "borivali",
  ];

  const ROUTE_KEYWORDS = [
    { a: ["pune airport", "pnq", "lohegaon"], b: ["hinjewadi", "wakad", "baner"], km: 24 },
    { a: ["pune airport", "pnq", "lohegaon"], b: ["kothrud", "shivajinagar", "deccan", "pune station"], km: 14 },
    { a: ["pune airport", "pnq", "lohegaon"], b: ["viman nagar", "kharadi", "magarpatta"], km: 10 },
    { a: MUMBAI_HINTS, b: PUNE_HINTS, km: 162 },
    { a: ["pune", "hinjewadi", "baner", "kothrud", "viman nagar"], b: ["lonavala", "khandala"], km: 68 },
    { a: ["mumbai", "dadar", "bandra", "thane", "mumbai airport"], b: ["lonavala", "khandala"], km: 88 },
    { a: ["pune", "kothrud", "baner", "hinjewadi"], b: ["mahabaleshwar", "panchgani"], km: 120 },
    { a: ["mumbai", "thane", "vashi"], b: ["mahabaleshwar", "panchgani"], km: 260 },
    { a: ["pune", "viman nagar", "kharadi", "pune station"], b: ["shirdi"], km: 185 },
    { a: ["mumbai", "thane", "mumbai airport"], b: ["shirdi"], km: 240 },
    { a: ["pune"], b: ["nashik"], km: 210 },
    { a: ["mumbai", "thane"], b: ["nashik"], km: 168 },
    { a: ["pune"], b: ["lavasa"], km: 58 },
    { a: ["pune"], b: ["alibaug"], km: 145 },
    { a: ["mumbai", "vashi"], b: ["alibaug"], km: 96 },
    { a: ["pune"], b: ["kolhapur"], km: 235 },
    { a: ["pune"], b: ["goa", "panaji", "baga", "calangute"], km: 450 },
    { a: ["pune"], b: ["gokarna", "gokharna"], km: 560 },
    { a: ["mumbai airport", "bom", "csmia"], b: ["colaba", "nariman point", "dadar", "bandra", "bkc"], km: 22 },
  ];

  const MAHARASHTRA_PLACES = [
    { label: "Pune Airport (PNQ), Lohegaon", sub: "Airport Terminal • Pune", lat: 18.5822, lon: 73.9197, tag: "Airport", pop: true },
    { label: "Mumbai Airport Terminal 2 (CSMIA T2)", sub: "International & Domestic • Sahar, Mumbai", lat: 19.0896, lon: 72.8656, tag: "Airport", pop: true },
    { label: "Mumbai Airport Terminal 1 (CSMIA T1)", sub: "Domestic • Vile Parle, Mumbai", lat: 19.0928, lon: 72.8535, tag: "Airport" },
    { label: "Hinjewadi Phase 1 IT Park, Pune", sub: "Rajiv Gandhi Infotech Park • Pune", lat: 18.5913, lon: 73.7389, tag: "Pune", pop: true },
    { label: "Hinjewadi Phase 2 & 3, Pune", sub: "Maan / Infotech Park • Pune", lat: 18.5861, lon: 73.6995, tag: "Pune" },
    { label: "Wakad, Pune", sub: "Hinjewadi Flyover / Bhumkar Chowk • Pune", lat: 18.5987, lon: 73.7688, tag: "Pune" },
    { label: "Baner High Street, Pune", sub: "Baner / Balewadi Corridor • Pune", lat: 18.559, lon: 73.7868, tag: "Pune", pop: true },
    { label: "Kothrud, Pune", sub: "Karve Road / Paud Road • Pune", lat: 18.5074, lon: 73.8077, tag: "Pune", pop: true },
    { label: "Karve Nagar, Pune", sub: "Warje / Hingne • Pune", lat: 18.4894, lon: 73.8168, tag: "Pune" },
    { label: "Shivajinagar / FC Road, Pune", sub: "Central Pune Business Hub • 411004", lat: 18.5308, lon: 73.8475, tag: "Pune" },
    { label: "Pune Railway Station", sub: "Agarkar Nagar • Central Pune", lat: 18.5289, lon: 73.8744, tag: "Rail", pop: true },
    { label: "Viman Nagar, Pune", sub: "Phoenix Marketcity / Airport Rd • Pune", lat: 18.5679, lon: 73.9143, tag: "Pune" },
    { label: "Kharadi EON IT Park, Pune", sub: "East Pune IT Hub • 411014", lat: 18.5515, lon: 73.9372, tag: "Pune" },
    { label: "Magarpatta City, Hadapsar, Pune", sub: "Cybercity / Hadapsar • Pune", lat: 18.5158, lon: 73.9272, tag: "Pune" },
    { label: "Koregaon Park, Pune", sub: "North Main Road • Pune", lat: 18.5362, lon: 73.894, tag: "Pune" },
    { label: "Kalyani Nagar, Pune", sub: "East Avenue • Pune", lat: 18.5463, lon: 73.9033, tag: "Pune" },
    { label: "Aundh, Pune", sub: "Parihar Chowk / ITI Road • Pune", lat: 18.558, lon: 73.8075, tag: "Pune" },
    { label: "Swargate, Pune", sub: "Satara Road Bus Hub • Pune", lat: 18.5018, lon: 73.8636, tag: "Pune" },
    { label: "Pimpri-Chinchwad (PCMC), Pune", sub: "Nigdi / Akurdi / Pimpri • PCMC", lat: 18.6298, lon: 73.7997, tag: "Pune" },
    { label: "Katraj, Pune", sub: "South Pune Highway Bypass", lat: 18.4529, lon: 73.8652, tag: "Pune" },
    { label: "Bandra Kurla Complex (BKC), Mumbai", sub: "Financial District • Mumbai", lat: 19.0653, lon: 72.868, tag: "Mumbai" },
    { label: "Andheri East (Sahar), Mumbai", sub: "Near CSMIA / MIDC • Mumbai", lat: 19.1136, lon: 72.8697, tag: "Mumbai" },
    { label: "Dadar East / West, Mumbai", sub: "Central Mumbai Junction", lat: 19.0178, lon: 72.8478, tag: "Mumbai" },
    { label: "South Mumbai (Colaba / Nariman Point)", sub: "Gateway of India / Marine Drive • Mumbai", lat: 18.922, lon: 72.8347, tag: "Mumbai" },
    { label: "Lower Parel / Worli, Mumbai", sub: "High Street Phoenix / Sea Link • Mumbai", lat: 18.9977, lon: 72.827, tag: "Mumbai" },
    { label: "Powai, Mumbai", sub: "Hiranandani Gardens / IITB • Mumbai", lat: 19.1176, lon: 72.906, tag: "Mumbai" },
    { label: "Thane West", sub: "Ghodbunder Road / Viviana Mall • Thane", lat: 19.2183, lon: 72.9781, tag: "Mumbai" },
    { label: "Vashi, Navi Mumbai", sub: "Inorbit / Palm Beach Road", lat: 19.0771, lon: 72.9986, tag: "Mumbai" },
    { label: "Panvel / Kharghar, Navi Mumbai", sub: "Expressway Entry • Navi Mumbai", lat: 18.9894, lon: 73.1175, tag: "Mumbai" },
    { label: "Lonavala & Khandala", sub: "Hill Station • Express Highway", lat: 18.7546, lon: 73.4062, tag: "Outstation" },
    { label: "Mahabaleshwar & Panchgani", sub: "Western Ghats Hill Resort", lat: 17.9237, lon: 73.6586, tag: "Outstation" },
    { label: "Shirdi Sai Baba Temple", sub: "Pilgrimage Destination • Ahmednagar", lat: 19.7645, lon: 74.4762, tag: "Outstation" },
    { label: "Nashik & Trimbakeshwar", sub: "Vineyards & Jyotirlinga", lat: 19.9975, lon: 73.7898, tag: "Outstation" },
    { label: "Alibaug Beach & Kolaba Fort", sub: "Raigad Coast", lat: 18.6414, lon: 72.8722, tag: "Outstation" },
    { label: "Lavasa Lake City", sub: "Mose Valley • Near Pune", lat: 18.4055, lon: 73.5061, tag: "Outstation" },
    { label: "Kolhapur Mahalaxmi Temple", sub: "NH48 Highway City", lat: 16.705, lon: 74.2433, tag: "Outstation" },
    { label: "Goa (Panaji / North Goa)", sub: "Coastal Holiday • Beaches", lat: 15.4909, lon: 73.8278, tag: "Outstation" },
    { label: "Gokarna (Om Beach & Temple)", sub: "Karnataka Coast Tour", lat: 14.5479, lon: 74.3188, tag: "Outstation" },
  ];

  function escapeHtml(str) {
    return String(str || "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[ch]);
  }

  function haversineKm(lat1, lon1, lat2, lon2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function findPlaceCoords(query) {
    const q = (query || "").trim().toLowerCase();
    if (!q) return null;
    const exact = MAHARASHTRA_PLACES.find((p) => p.label.toLowerCase() === q);
    if (exact) return exact;
    return MAHARASHTRA_PLACES.find((p) => q.includes(p.label.split(",")[0].toLowerCase())) || null;
  }

  function findNearestPlace(lat, lon) {
    let best = null;
    let bestDist = Infinity;
    for (const p of MAHARASHTRA_PLACES) {
      const d = haversineKm(lat, lon, p.lat, p.lon);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best && bestDist <= 60 ? best : null;
  }

  function formatINR(value) {
    return "₹" + Math.round(value).toLocaleString("en-IN");
  }

  function toLocalDateTimeInputValue(date) {
    const pad = (n) => String(n).padStart(2, "0");
    return (
      date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) +
      "T" + pad(date.getHours()) + ":" + pad(date.getMinutes())
    );
  }

  function normalizePhone(raw) {
    const cleaned = String(raw || "").replace(/[\s\-().]/g, "");
    if (/^\+91[6-9]\d{9}$/.test(cleaned)) return "+91 " + cleaned.slice(3, 8) + " " + cleaned.slice(8);
    if (/^91[6-9]\d{9}$/.test(cleaned)) return "+91 " + cleaned.slice(2, 7) + " " + cleaned.slice(7);
    if (/^0[6-9]\d{9}$/.test(cleaned)) return "+91 " + cleaned.slice(1, 6) + " " + cleaned.slice(6);
    if (/^[6-9]\d{9}$/.test(cleaned)) return "+91 " + cleaned.slice(0, 5) + " " + cleaned.slice(5);
    return null;
  }

  function detectPuneMumbaiDirection(pickup, drop) {
    const p = (pickup || "").toLowerCase();
    const d = (drop || "").toLowerCase();
    const pIsPune = PUNE_HINTS.some((kw) => p.includes(kw));
    const pIsMumbai = MUMBAI_HINTS.some((kw) => p.includes(kw));
    const dIsPune = PUNE_HINTS.some((kw) => d.includes(kw));
    const dIsMumbai = MUMBAI_HINTS.some((kw) => d.includes(kw));

    if (pIsPune && dIsMumbai) return "pune-to-mumbai";
    if (pIsMumbai && dIsPune) return "mumbai-to-pune";
    return null;
  }

  function inferDistance(pickup, drop, tripType, coords) {
    const p = (pickup || "").toLowerCase();
    const d = (drop || "").toLowerCase();
    if (!p || !d) return null;

    for (const rule of ROUTE_KEYWORDS) {
      const matchForward = rule.a.some((kw) => p.includes(kw)) && rule.b.some((kw) => d.includes(kw));
      const matchReverse = rule.b.some((kw) => p.includes(kw)) && rule.a.some((kw) => d.includes(kw));
      if (matchForward || matchReverse) return rule.km;
    }

    const pCoord = (coords && coords.pickup) || findPlaceCoords(pickup);
    const dCoord = (coords && coords.drop) || findPlaceCoords(drop);
    if (pCoord && dCoord && Number.isFinite(pCoord.lat) && Number.isFinite(dCoord.lat)) {
      const straight = haversineKm(pCoord.lat, pCoord.lon, dCoord.lat, dCoord.lon);
      if (straight >= 1) {
        return Math.max(4, Math.min(2000, Math.round(straight * 1.26)));
      }
    }

    if (tripType === "city") return 15;
    if (tripType === "airport") return 24;
    if (tripType === "oneway") return 150;
    return 120;
  }

  function isNightPickup(dateTimeStr) {
    if (!dateTimeStr) return false;
    const dt = new Date(dateTimeStr);
    if (Number.isNaN(dt.getTime())) return false;
    const hr = dt.getHours();
    return hr >= 23 || hr < 5;
  }

  function calculateFare({ tripType, cabId, distanceKm, days, dateTimeStr, pickup, drop }) {
    const cab = CAB_RATES[cabId] || CAB_RATES.sedan;
    const km = Math.max(2, Number(distanceKm) || 15);
    const numDays = Math.max(1, Number(days) || 1);
    const night = isNightPickup(dateTimeStr);
    const lines = [];
    let total = 0;
    let corridorNote = null;

    const corridor = detectPuneMumbaiDirection(pickup, drop);
    if (
      corridor &&
      (tripType === "oneway" || tripType === "airport") &&
      (cabId === "sedan" || cabId === "ertiga" || cabId === "innova" || cabId === "crysta" || cabId === "hycross")
    ) {
      const fixedFare = corridor === "pune-to-mumbai" ? cab.puneMumbaiDrop : cab.puneMumbaiPickup;
      total = fixedFare;

      if (cabId === "crysta" || cabId === "hycross") {
        const labelRate = fixedFare.toLocaleString("en-IN");
        if (corridor === "pune-to-mumbai") {
          lines.push({ label: `Pune → Mumbai Drop Package (${cab.name})`, amount: fixedFare });
          lines.push({ label: "Expressway Tolls & Driver Allowance", amountText: "Included" });
          corridorNote = `All-included Pune to Mumbai Drop rate for ${cab.name} (₹${labelRate} flat).`;
        } else {
          lines.push({ label: `Mumbai → Pune Pickup Package (${cab.name})`, amount: fixedFare });
          lines.push({ label: "Mumbai Airport / Location Parking", amountText: "Parking Extra (Actuals)" });
          corridorNote = `Mumbai to Pune Pickup (${cab.name}): ₹${labelRate} + Parking extra at actuals.`;
        }
      } else {
        lines.push({ label: `Pune ↔ Mumbai Special (${cab.name})`, amount: fixedFare });
        lines.push({ label: "Tolls, Fuel & Driver Allowance", amountText: "All Included" });
        corridorNote = `Flat Pune ↔ Mumbai package for ${cab.name} — All Included.`;
      }
      return { cab, total, lines, night, corridorNote };
    }

    if (tripType === "city" || tripType === "airport") {
      const cfg = cab[tripType];
      const extraKm = Math.max(0, km - cfg.includedKm);
      const distanceCharge = extraKm * cfg.perKm;
      lines.push({ label: `Base Fare (incl. first ${cfg.includedKm} km)`, amount: cfg.base });
      if (extraKm > 0) {
        lines.push({ label: `Distance Charge (${extraKm} km × ₹${cfg.perKm}/km)`, amount: distanceCharge });
      }
      total = cfg.base + distanceCharge;
      if (night) {
        lines.push({ label: "Night Pickup Allowance (11 PM – 5 AM)", amount: 150 });
        total += 150;
      }
    } else if (tripType === "oneway") {
      const cfg = cab.oneway;
      const billedKm = Math.max(km, cfg.minKm);
      const distanceCharge = billedKm * cfg.perKm;
      lines.push({ label: `One-Way Distance (${billedKm} km billed × ₹${cfg.perKm}/km)`, amount: distanceCharge });
      total = distanceCharge;
      if (km < 150 && cfg.returnBuffer > 0) {
        lines.push({ label: "Short Outstation Return Buffer (< 150 km)", amount: cfg.returnBuffer });
        total += cfg.returnBuffer;
      }
      if (night) {
        lines.push({ label: "Night Pickup Allowance (11 PM – 5 AM)", amount: 250 });
        total += 250;
      }
    } else {
      const cfg = cab.roundtrip;
      const roundTripKm = km * 2;
      const minBilledKm = cfg.minKmPerDay * numDays;
      const billedKm = Math.max(roundTripKm, minBilledKm);
      const distanceCharge = billedKm * cfg.perKm;
      const driverAllowance = cfg.driverAllowance * numDays;

      lines.push({ label: `Round-Trip Distance (${billedKm} km billed × ₹${cfg.perKm}/km)`, amount: distanceCharge });
      lines.push({ label: `Driver Allowance (${numDays} day${numDays > 1 ? "s" : ""} × ₹${cfg.driverAllowance})`, amount: driverAllowance });
      total = distanceCharge + driverAllowance;
      if (night) {
        lines.push({ label: "Night Pickup Allowance (11 PM – 5 AM)", amount: 250 });
        total += 250;
      }
    }

    return { cab, total, lines, night, corridorNote };
  }

  function showToast(message) {
    let toast = document.getElementById("cw-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "cw-toast";
      toast.className = "toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toast._timer);
    toast._timer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 3200);
  }

  /* ------------------------------------------------------------------------
     Shared Navigation & FAQ Accordions
     ------------------------------------------------------------------------ */
  function initNavigation() {
    const toggle = document.getElementById("nav-toggle");
    const drawer = document.getElementById("mobile-drawer");
    if (!toggle || !drawer) return;

    toggle.addEventListener("click", () => {
      const expanded = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!expanded));
      drawer.classList.toggle("is-open", !expanded);
    });

    drawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        toggle.setAttribute("aria-expanded", "false");
        drawer.classList.remove("is-open");
      });
    });
  }

  function initFaqAccordion() {
    document.querySelectorAll(".faq-trigger").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = btn.closest(".faq-item");
        if (!item) return;
        const isOpen = item.classList.contains("is-open");
        const list = item.closest(".faq-list");
        if (list) {
          list.querySelectorAll(".faq-item.is-open").forEach((openItem) => {
            if (openItem !== item) {
              openItem.classList.remove("is-open");
              const t = openItem.querySelector(".faq-trigger");
              if (t) t.setAttribute("aria-expanded", "false");
            }
          });
        }
        item.classList.toggle("is-open", !isOpen);
        btn.setAttribute("aria-expanded", String(!isOpen));
      });
    });
  }

  /* ------------------------------------------------------------------------
     Booking & Fare Estimator Widget
     ------------------------------------------------------------------------ */
  function initBookingWidget() {
    const form = document.getElementById("booking-form");
    if (!form) return;

    const tripTabs = Array.from(document.querySelectorAll(".trip-tab"));
    const tripInput = document.getElementById("trip-type");
    const pickupInput = document.getElementById("pickup-location");
    const dropInput = document.getElementById("drop-location");
    const dateTimeInput = document.getElementById("pickup-datetime");
    const distanceInput = document.getElementById("estimated-distance");
    const daysField = document.getElementById("days-field");
    const daysInput = document.getElementById("trip-days");
    const cabRadios = Array.from(document.querySelectorAll('input[name="cabCategory"]'));
    const nameInput = document.getElementById("customer-name");
    const phoneInput = document.getElementById("customer-phone");
    const notesInput = document.getElementById("booking-notes");

    const fareTotalEl = document.getElementById("fare-total");
    const fareBreakdownEl = document.getElementById("fare-breakdown");
    const fareNoteEl = document.getElementById("fare-note");
    const miniFareTotalEl = document.getElementById("mini-fare-total");
    const miniCabLabelEl = document.getElementById("mini-cab-label");
    const routeRecapEl = document.getElementById("route-recap-text");
    const confirmRecapEl = document.getElementById("confirm-recap-text");
    const wizardStepBtns = Array.from(document.querySelectorAll("[data-wizard-tab]"));
    const wizardPanes = [1, 2, 3].map((n) => document.getElementById(`wizard-step-${n}`));
    const step1NextBtn = document.getElementById("step1-next-btn");
    const step2BackBtn = document.getElementById("step2-back-btn");
    const step2NextBtn = document.getElementById("step2-next-btn");
    const step3BackBtn = document.getElementById("step3-back-btn");
    const editRouteBtn = document.getElementById("edit-route-btn");
    const editCabBtn = document.getElementById("edit-cab-btn");

    const formFieldsWrap = document.getElementById("booking-form-fields");
    const confirmationWrap = document.getElementById("booking-confirmation");
    const summaryListEl = document.getElementById("confirm-summary-list");
    const whatsappConfirmBtn = document.getElementById("confirm-whatsapp-btn");
    const newBookingBtn = document.getElementById("new-booking-btn");
    const bookingRefEl = document.getElementById("booking-ref-id");

    let activeLocalRental = false;
    let manualDistanceEdited = false;
    let currentStep = 1;
    const selectedCoords = { pickup: null, drop: null };
    const useGpsBtn = document.getElementById("use-gps-btn");
    const swapRouteBtn = document.getElementById("swap-route-btn");
    const pickupSugList = document.getElementById("pickup-suggestions");
    const dropSugList = document.getElementById("drop-suggestions");

    function goToStep(stepNum) {
      const target = Math.max(1, Math.min(3, Number(stepNum) || 1));
      currentStep = target;
      wizardPanes.forEach((pane, idx) => {
        if (pane) pane.hidden = idx + 1 !== target;
      });
      wizardStepBtns.forEach((btn) => {
        const s = Number(btn.dataset.wizardTab);
        btn.classList.toggle("is-active", s === target);
        btn.classList.toggle("is-done", s < target);
        btn.setAttribute("aria-selected", String(s === target));
      });
    }

    function syncMinDateTime(setDefaultIfEmpty) {
      const now = new Date();
      now.setSeconds(0, 0);
      dateTimeInput.min = toLocalDateTimeInputValue(now);
      if (setDefaultIfEmpty && !dateTimeInput.value) {
        const defaultDt = new Date(now.getTime() + 2 * 60 * 60 * 1000);
        dateTimeInput.value = toLocalDateTimeInputValue(defaultDt);
      }
    }
    syncMinDateTime(true);

    function getSelectedCab() {
      const checked = cabRadios.find((r) => r.checked);
      return checked ? checked.value : "sedan";
    }

    function setSelectedCab(cabId) {
      cabRadios.forEach((r) => {
        r.checked = r.value === cabId;
      });
    }

    function setTripType(tripType) {
      tripInput.value = tripType;
      tripTabs.forEach((tab) => {
        const active = tab.dataset.trip === tripType;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-pressed", String(active));
      });
      if (daysField) {
        daysField.hidden = tripType !== "roundtrip";
      }
      if (!manualDistanceEdited) {
        const guessed = inferDistance(pickupInput.value, dropInput.value, tripType, selectedCoords);
        if (guessed) distanceInput.value = guessed;
      }
      renderFare();
    }

    function setFieldError(input, message) {
      const field = input.closest(".field");
      const errEl = field ? field.querySelector(".field-error") : null;
      if (message) {
        input.classList.add("is-invalid");
        input.setAttribute("aria-invalid", "true");
        if (errEl) errEl.textContent = message;
      } else {
        input.classList.remove("is-invalid");
        input.removeAttribute("aria-invalid");
        if (errEl) errEl.textContent = "";
      }
    }

    function clearAllErrors() {
      [pickupInput, dropInput, dateTimeInput, distanceInput, daysInput, nameInput, phoneInput].forEach(
        (el) => {
          if (el) setFieldError(el, "");
        }
      );
    }

    function renderFare() {
      const tripType = tripInput.value || "city";
      const cabId = getSelectedCab();
      const distanceKm = Number(distanceInput.value) || 15;
      const days = Number(daysInput ? daysInput.value : 1) || 1;
      const dateTimeStr = dateTimeInput.value;

      const result = calculateFare({
        tripType,
        cabId,
        distanceKm,
        days,
        dateTimeStr,
        pickup: pickupInput.value,
        drop: dropInput.value,
      });

      fareTotalEl.textContent = formatINR(result.total);
      if (miniFareTotalEl) miniFareTotalEl.textContent = formatINR(result.total);
      if (miniCabLabelEl) miniCabLabelEl.textContent = result.cab.name;
      if (routeRecapEl) {
        const pTxt = pickupInput.value.trim() || "Pickup";
        const dTxt = dropInput.value.trim() || "Drop";
        routeRecapEl.innerHTML = `<strong>${TRIP_LABELS[tripType] || tripType}:</strong> ${pTxt} &rarr; ${dTxt} (${distanceKm} km)`;
      }
      if (confirmRecapEl) {
        confirmRecapEl.innerHTML = `<strong>${result.cab.name}</strong> &bull; Est. <strong>${formatINR(result.total)}</strong>`;
      }
      fareBreakdownEl.innerHTML = result.lines
        .map(
          (item) =>
            `<div class="fare-row"><span>${item.label}</span><strong>${
              item.amountText ? item.amountText : formatINR(item.amount)
            }</strong></div>`
        )
        .join("");

      if (fareNoteEl) {
        fareNoteEl.textContent = result.corridorNote
          ? `* ${result.corridorNote} Upfront estimate with zero hidden fees.`
          : "* Upfront estimate based on entered km & rate card. Expressway tolls & parking at actuals unless All Included.";
      }
      return result;
    }

    function applyPackage(pkgId, scrollIntoView = true) {
      const pkg = POPULAR_PACKAGES[pkgId];
      if (!pkg) return;
      activeLocalRental = Boolean(pkg.isLocalRental);
      manualDistanceEdited = false;
      setTripType(pkg.tripType);
      pickupInput.value = pkg.pickup;
      dropInput.value = pkg.drop;
      selectedCoords.pickup = findPlaceCoords(pkg.pickup);
      selectedCoords.drop = findPlaceCoords(pkg.drop);
      distanceInput.value = pkg.distance;
      if (daysInput) daysInput.value = pkg.days || 1;
      setSelectedCab(pkg.cab);
      if (notesInput) notesInput.value = pkg.notes || "";
      clearAllErrors();
      renderFare();
      goToStep(2);

      if (confirmationWrap && !confirmationWrap.hidden) {
        confirmationWrap.hidden = true;
        formFieldsWrap.hidden = false;
      }

      if (scrollIntoView) {
        const widget = document.getElementById("booking-widget");
        if (widget) widget.scrollIntoView({ behavior: "smooth", block: "start" });
        showToast(`Pre-filled: ${pkg.title}`);
      }
    }

    function validateStep1() {
      [pickupInput, dropInput, dateTimeInput, distanceInput, daysInput].forEach((el) => {
        if (el) setFieldError(el, "");
      });
      let firstInvalid = null;
      const markInvalid = (el, msg) => {
        setFieldError(el, msg);
        if (!firstInvalid) firstInvalid = el;
      };

      const pickupVal = pickupInput.value.trim();
      const dropVal = dropInput.value.trim();

      if (pickupVal.length < 3) {
        markInvalid(pickupInput, "Please enter a valid pickup location (min 3 characters).");
      }
      if (dropVal.length < 3) {
        markInvalid(dropInput, "Please enter a valid drop location (min 3 characters).");
      } else if (
        !activeLocalRental &&
        pickupVal.length >= 3 &&
        pickupVal.toLowerCase() === dropVal.toLowerCase()
      ) {
        markInvalid(dropInput, "Drop location must be different from pickup location.");
      }

      const dtVal = dateTimeInput.value;
      if (!dtVal) {
        markInvalid(dateTimeInput, "Please select a pickup date and time.");
      } else {
        const picked = new Date(dtVal);
        const now = new Date();
        now.setSeconds(0, 0);
        if (Number.isNaN(picked.getTime())) {
          markInvalid(dateTimeInput, "Please enter a valid pickup date and time.");
        } else if (picked.getTime() < now.getTime()) {
          markInvalid(dateTimeInput, "Pickup date and time cannot be in the past.");
        }
      }

      const distVal = Number(distanceInput.value);
      if (!Number.isFinite(distVal) || distVal < 2 || distVal > 2000) {
        markInvalid(distanceInput, "Enter an estimated distance between 2 km and 2,000 km.");
      }

      if (tripInput.value === "roundtrip" && daysInput) {
        const dVal = Number(daysInput.value);
        if (!Number.isInteger(dVal) || dVal < 1 || dVal > 30) {
          markInvalid(daysInput, "Round-trip duration must be between 1 and 30 days.");
        }
      }

      if (firstInvalid) {
        goToStep(1);
        firstInvalid.focus();
        return null;
      }

      return {
        tripType: tripInput.value,
        pickup: pickupVal,
        drop: dropVal,
        dateTime: dtVal,
        distance: distVal,
        days: daysInput ? Number(daysInput.value) || 1 : 1,
      };
    }

    function validateForm() {
      const step1 = validateStep1();
      if (!step1) return null;

      [nameInput, phoneInput].forEach((el) => {
        if (el) setFieldError(el, "");
      });
      let firstInvalid = null;
      const markInvalid = (el, msg) => {
        setFieldError(el, msg);
        if (!firstInvalid) firstInvalid = el;
      };

      const nameVal = nameInput.value.trim();
      if (nameVal.length < 2) {
        markInvalid(nameInput, "Please enter your full name.");
      } else if (SpamGuard.containsSpamContent(nameVal)) {
        markInvalid(nameInput, "Please enter a valid passenger name without links or scripts.");
      }

      const normalizedPhone = normalizePhone(phoneInput.value);
      if (!normalizedPhone) {
        markInvalid(
          phoneInput,
          "Enter a valid 10-digit Indian mobile number (e.g. +91 98765 43210)."
        );
      }

      if (notesInput && SpamGuard.containsSpamContent(notesInput.value)) {
        markInvalid(notesInput, "Notes cannot include scripts or multiple URLs.");
      }

      if (firstInvalid) {
        goToStep(3);
        firstInvalid.focus();
        return null;
      }

      return {
        ...step1,
        cabId: getSelectedCab(),
        name: nameVal,
        phone: normalizedPhone,
        notes: notesInput ? notesInput.value.trim() : "",
      };
    }

    tripTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        activeLocalRental = false;
        setTripType(tab.dataset.trip);
      });
    });

    const handleRouteChange = () => {
      activeLocalRental = false;
      if (!manualDistanceEdited) {
        const guessed = inferDistance(pickupInput.value, dropInput.value, tripInput.value, selectedCoords);
        if (guessed) distanceInput.value = guessed;
      }
      renderFare();
    };

    const nominatimCache = new Map();

    function initGeoAutocomplete(inputEl, listEl, roleKey) {
      if (!inputEl || !listEl || !listEl.appendChild) return;

      let currentItems = [];
      let activeIdx = -1;
      let debounceTimer = null;
      let abortCtrl = null;

      const closeList = () => {
        listEl.hidden = true;
        inputEl.setAttribute("aria-expanded", "false");
        activeIdx = -1;
      };

      const renderList = (items) => {
        currentItems = items;
        activeIdx = -1;
        listEl.innerHTML = "";
        if (!items.length) {
          closeList();
          return;
        }
        items.forEach((item, idx) => {
          const li = document.createElement("li");
          li.className = "geo-suggestion-item";
          li.setAttribute("role", "option");
          li.setAttribute("aria-selected", "false");
          li.dataset.idx = String(idx);
          li.innerHTML = `
            <span class="geo-sug-text">
              <span class="geo-sug-main">${escapeHtml(item.label)}</span>
              <span class="geo-sug-sub">${escapeHtml(item.sub)}</span>
            </span>
            <span class="geo-sug-badge">${escapeHtml(item.tag || "Place")}</span>
          `;
          li.addEventListener("mousedown", (e) => {
            e.preventDefault();
            chooseItem(idx);
          });
          listEl.appendChild(li);
        });
        listEl.hidden = false;
        inputEl.setAttribute("aria-expanded", "true");
      };

      const chooseItem = (idx) => {
        const item = currentItems[idx];
        if (!item) return;
        inputEl.value = item.label;
        selectedCoords[roleKey] = { lat: item.lat, lon: item.lon, label: item.label };
        manualDistanceEdited = false;
        setFieldError(inputEl, "");
        closeList();
        handleRouteChange();
      };

      const highlightActive = () => {
        const rows = Array.from(listEl.querySelectorAll(".geo-suggestion-item"));
        rows.forEach((row, idx) => {
          const on = idx === activeIdx;
          row.classList.toggle("is-active", on);
          row.setAttribute("aria-selected", String(on));
          if (on && row.scrollIntoView) row.scrollIntoView({ block: "nearest" });
        });
      };

      const getLocalMatches = (query) => {
        const q = query.trim().toLowerCase();
        if (!q) {
          return MAHARASHTRA_PLACES.filter((p) => p.pop).slice(0, 6);
        }
        const scored = [];
        for (const p of MAHARASHTRA_PLACES) {
          const hay = (p.label + " " + p.sub + " " + p.tag).toLowerCase();
          const idx = hay.indexOf(q);
          if (idx !== -1) {
            scored.push({ p, score: p.label.toLowerCase().startsWith(q) ? 0 : idx + 1 });
          }
        }
        scored.sort((a, b) => a.score - b.score);
        return scored.slice(0, 6).map((s) => s.p);
      };

      const searchNominatim = async (query) => {
        const key = query.trim().toLowerCase();
        if (key.length < 3 || typeof fetch !== "function") return;
        if (nominatimCache.has(key)) {
          const local = getLocalMatches(query);
          const merged = [...local];
          for (const rem of nominatimCache.get(key)) {
            if (!merged.some((m) => m.label.toLowerCase() === rem.label.toLowerCase())) {
              merged.push(rem);
            }
          }
          if (document.activeElement === inputEl) renderList(merged.slice(0, 7));
          return;
        }

        if (abortCtrl) abortCtrl.abort();
        abortCtrl = typeof AbortController === "function" ? new AbortController() : null;
        try {
          const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=in&limit=5&viewbox=72.4,20.6,76.8,14.5&q=${encodeURIComponent(query)}`;
          const res = await fetch(url, {
            signal: abortCtrl ? abortCtrl.signal : undefined,
            headers: { Accept: "application/json" },
          });
          if (!res.ok) return;
          const data = await res.json();
          const mapped = (Array.isArray(data) ? data : [])
            .map((row) => {
              const addr = row.address || {};
              const primary =
                row.name ||
                addr.suburb ||
                addr.neighbourhood ||
                addr.road ||
                (row.display_name || "").split(",")[0];
              const city = addr.city || addr.town || addr.county || addr.state_district || "";
              const label = city && !primary.toLowerCase().includes(city.toLowerCase())
                ? `${primary}, ${city}`
                : primary;
              const subParts = (row.display_name || "").split(",").slice(1, 4).map((s) => s.trim()).filter(Boolean);
              return {
                label: label.trim(),
                sub: subParts.join(", ") || addr.state || "India",
                lat: parseFloat(row.lat),
                lon: parseFloat(row.lon),
                tag: addr.aeroway ? "Airport" : "Live Map",
              };
            })
            .filter((item) => item.label && Number.isFinite(item.lat) && Number.isFinite(item.lon));

          nominatimCache.set(key, mapped);
          const local = getLocalMatches(query);
          const merged = [...local];
          for (const rem of mapped) {
            if (!merged.some((m) => m.label.toLowerCase() === rem.label.toLowerCase())) {
              merged.push(rem);
            }
          }
          if (document.activeElement === inputEl) renderList(merged.slice(0, 7));
        } catch (_) {}
      };

      inputEl.addEventListener("focus", () => {
        renderList(getLocalMatches(inputEl.value));
      });

      inputEl.addEventListener("input", () => {
        setFieldError(inputEl, "");
        selectedCoords[roleKey] = findPlaceCoords(inputEl.value);
        manualDistanceEdited = false;
        handleRouteChange();

        const q = inputEl.value;
        renderList(getLocalMatches(q));
        window.clearTimeout(debounceTimer);
        if (q.trim().length >= 3) {
          debounceTimer = window.setTimeout(() => searchNominatim(q), 320);
        }
      });

      inputEl.addEventListener("keydown", (e) => {
        if (listEl.hidden || !currentItems.length) return;
        if (e.key === "ArrowDown") {
          e.preventDefault();
          activeIdx = (activeIdx + 1) % currentItems.length;
          highlightActive();
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          activeIdx = activeIdx <= 0 ? currentItems.length - 1 : activeIdx - 1;
          highlightActive();
        } else if (e.key === "Enter" && activeIdx >= 0) {
          e.preventDefault();
          chooseItem(activeIdx);
        } else if (e.key === "Escape") {
          closeList();
        }
      });

      inputEl.addEventListener("blur", () => {
        window.setTimeout(closeList, 140);
      });
    }

    if (pickupSugList) {
      initGeoAutocomplete(pickupInput, pickupSugList, "pickup");
    } else {
      pickupInput.addEventListener("input", () => {
        setFieldError(pickupInput, "");
        handleRouteChange();
      });
    }
    if (dropSugList) {
      initGeoAutocomplete(dropInput, dropSugList, "drop");
    } else {
      dropInput.addEventListener("input", () => {
        setFieldError(dropInput, "");
        handleRouteChange();
      });
    }

    if (swapRouteBtn) {
      swapRouteBtn.addEventListener("click", () => {
        const tmpVal = pickupInput.value;
        pickupInput.value = dropInput.value;
        dropInput.value = tmpVal;
        const tmpCoord = selectedCoords.pickup;
        selectedCoords.pickup = selectedCoords.drop;
        selectedCoords.drop = tmpCoord;
        manualDistanceEdited = false;
        setFieldError(pickupInput, "");
        setFieldError(dropInput, "");
        handleRouteChange();
        showToast("Swapped Pickup & Drop locations.");
      });
    }

    if (useGpsBtn) {
      useGpsBtn.addEventListener("click", () => {
        if (typeof navigator === "undefined" || !navigator.geolocation) {
          showToast("GPS is unavailable on this browser. Please type to search.");
          pickupInput.focus();
          return;
        }
        const labelSpan = useGpsBtn.querySelector("span");
        useGpsBtn.disabled = true;
        if (labelSpan) labelSpan.textContent = "Locating...";

        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            const lat = pos.coords.latitude;
            const lon = pos.coords.longitude;
            let resolvedLabel = "";

            if (typeof fetch === "function") {
              try {
                const revUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&addressdetails=1`;
                const res = await fetch(revUrl, { headers: { Accept: "application/json" } });
                if (res.ok) {
                  const data = await res.json();
                  const addr = data.address || {};
                  const area = addr.suburb || addr.neighbourhood || addr.road || addr.town || addr.village;
                  const city = addr.city || addr.state_district || addr.state;
                  if (area && city && area.toLowerCase() !== city.toLowerCase()) {
                    resolvedLabel = `${area}, ${city}`;
                  } else if (data.display_name) {
                    resolvedLabel = data.display_name.split(",").slice(0, 2).map((s) => s.trim()).join(", ");
                  }
                }
              } catch (_) {}
            }

            if (!resolvedLabel) {
              const nearest = findNearestPlace(lat, lon);
              resolvedLabel = nearest ? nearest.label : `Current GPS (${lat.toFixed(4)}, ${lon.toFixed(4)})`;
            }

            pickupInput.value = resolvedLabel;
            selectedCoords.pickup = { lat, lon, label: resolvedLabel };
            manualDistanceEdited = false;
            setFieldError(pickupInput, "");
            handleRouteChange();
            useGpsBtn.disabled = false;
            if (labelSpan) labelSpan.textContent = "Use GPS";
            showToast(`Pickup set via GPS: ${resolvedLabel}`);
          },
          () => {
            useGpsBtn.disabled = false;
            if (labelSpan) labelSpan.textContent = "Use GPS";
            showToast("Location permission denied. Type to select from autocomplete.");
            pickupInput.focus();
          },
          { enableHighAccuracy: false, timeout: 9000, maximumAge: 60000 }
        );
      });
    }

    distanceInput.addEventListener("input", () => {
      manualDistanceEdited = true;
      setFieldError(distanceInput, "");
      renderFare();
    });

    if (daysInput) {
      daysInput.addEventListener("input", () => {
        setFieldError(daysInput, "");
        renderFare();
      });
    }

    dateTimeInput.addEventListener("change", () => {
      setFieldError(dateTimeInput, "");
      renderFare();
    });

    cabRadios.forEach((radio) => {
      radio.addEventListener("change", renderFare);
    });

    nameInput.addEventListener("input", () => setFieldError(nameInput, ""));
    phoneInput.addEventListener("input", () => setFieldError(phoneInput, ""));

    document.querySelectorAll("[data-select-package]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyPackage(btn.dataset.selectPackage, true);
      });
    });

    document.querySelectorAll("[data-select-cab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cabId = btn.dataset.selectCab;
        setSelectedCab(cabId);
        renderFare();
        if (pickupInput.value.trim().length >= 3 && dropInput.value.trim().length >= 3) {
          goToStep(2);
        } else {
          goToStep(1);
        }
        const widget = document.getElementById("booking-widget");
        if (widget) widget.scrollIntoView({ behavior: "smooth", block: "start" });
        showToast(`Selected ${CAB_RATES[cabId]?.name || cabId} for your trip.`);
      });
    });

    if (step1NextBtn) {
      step1NextBtn.addEventListener("click", () => {
        syncMinDateTime(false);
        if (validateStep1()) {
          goToStep(2);
          CabWayAnalytics.track("estimator_step_2", { tripType: tripInput.value });
        }
      });
    }
    if (step2BackBtn) step2BackBtn.addEventListener("click", () => goToStep(1));
    if (step2NextBtn) {
      step2NextBtn.addEventListener("click", () => {
        goToStep(3);
        CabWayAnalytics.track("estimator_step_3", { cabId: getSelectedCab() });
      });
    }
    if (step3BackBtn) step3BackBtn.addEventListener("click", () => goToStep(2));
    if (editRouteBtn) editRouteBtn.addEventListener("click", () => goToStep(1));
    if (editCabBtn) editCabBtn.addEventListener("click", () => goToStep(2));

    wizardStepBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = Number(btn.dataset.wizardTab);
        if (target === 1) return goToStep(1);
        if (target >= 2) {
          syncMinDateTime(false);
          if (validateStep1()) goToStep(target);
        }
      });
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (SpamGuard.isHoneypotTripped(form)) {
        showToast("Unable to process automated submission.");
        return;
      }
      if (SpamGuard.isRateLimited("booking", 3500)) {
        showToast("Please wait a moment before submitting another booking.");
        return;
      }
      syncMinDateTime(false);
      const data = validateForm();
      if (!data) return;

      const fareResult = renderFare();
      const refId = "CW-" + String(Date.now()).slice(-6);
      const formattedDate = new Date(data.dateTime).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      });

      if (bookingRefEl) bookingRefEl.textContent = refId;

      const fareDisplay = fareResult.corridorNote
        ? `${formatINR(fareResult.total)} (${fareResult.corridorNote.includes("Parking") ? "+ Parking Extra" : "All Included"})`
        : `${formatINR(fareResult.total)} (Estimate)`;

      const summaryRows = [
        ["Booking Ref", refId],
        ["Trip Type", TRIP_LABELS[data.tripType] || data.tripType],
        ["Vehicle", `${fareResult.cab.name} (${fareResult.cab.models})`],
        ["Pickup", data.pickup],
        ["Drop", data.drop],
        ["Date & Time", formattedDate],
        [
          "Est. Distance",
          `${data.distance} km${
            data.tripType === "roundtrip"
              ? ` (${data.days} day${data.days > 1 ? "s" : ""})`
              : ""
          }`,
        ],
        ["Passenger", `${data.name} (${data.phone})`],
        ["Estimated Fare", fareDisplay],
      ];
      if (data.notes) summaryRows.push(["Notes", data.notes]);

      summaryListEl.innerHTML = summaryRows
        .map(([k, v]) => `<div class="confirm-summary-row"><span>${k}</span><strong>${v}</strong></div>`)
        .join("");

      const waMessage = [
        `Hello CabWay, I'd like to request this booking:`, 
        `Ref: ${refId}`,
        `Trip: ${TRIP_LABELS[data.tripType]}`,
        `Vehicle: ${fareResult.cab.name}`,
        `Pickup: ${data.pickup}`,
        `Drop: ${data.drop}`,
        `Date/Time: ${formattedDate}`,
        `Est. Distance: ${data.distance} km`,
        `Estimated Fare: ${fareDisplay}`,
        `Name: ${data.name}`,
        `Phone: ${data.phone}`,
        data.notes ? `Notes: ${data.notes}` : null,
      ]
        .filter(Boolean)
        .join("\n");

      if (whatsappConfirmBtn) {
        whatsappConfirmBtn.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waMessage)}`;
      }

      try {
        localStorage.setItem(
          "cabway_last_booking",
          JSON.stringify({ refId, ...data, estimatedFare: fareResult.total })
        );
      } catch (_) {}

      formFieldsWrap.hidden = true;
      confirmationWrap.hidden = false;
      confirmationWrap.focus();
      SpamGuard.markSubmitted("booking");
      CabWayAnalytics.track("booking_request_prepared", {
        tripType: data.tripType,
        cabId: data.cabId,
        distanceKm: data.distance,
      });
      showToast(`Request ${refId} prepared. Send it on WhatsApp to request confirmation.`);
    });

    if (newBookingBtn) {
      newBookingBtn.addEventListener("click", () => {
        confirmationWrap.hidden = true;
        formFieldsWrap.hidden = false;
        syncMinDateTime(true);
        renderFare();
        goToStep(1);
      });
    }

    const params = new URLSearchParams(window.location.search);
    const pkgParam = params.get("package");
    const cabParam = params.get("cab");
    if (pkgParam && POPULAR_PACKAGES[pkgParam]) {
      applyPackage(pkgParam, false);
    } else if (cabParam && CAB_RATES[cabParam]) {
      setSelectedCab(cabParam);
      renderFare();
    } else {
      setTripType(tripInput.value || "city");
    }
  }

  /* ------------------------------------------------------------------------
     Subpage Filters & FAQ Search
     ------------------------------------------------------------------------ */
  function initFilters() {
    document.querySelectorAll("[data-filter-group]").forEach((bar) => {
      const targetSelector = bar.dataset.filterGroup;
      const items = Array.from(document.querySelectorAll(targetSelector));
      const buttons = Array.from(bar.querySelectorAll("[data-filter]"));

      buttons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const val = btn.dataset.filter;
          buttons.forEach((b) => b.classList.toggle("is-active", b === btn));
          items.forEach((item) => {
            const cats = (item.dataset.category || "").split(" ");
            item.hidden = val !== "all" && !cats.includes(val);
          });
        });
      });
    });
  }

  function initFaqSearch() {
    const searchInput = document.getElementById("faq-search");
    if (!searchInput) return;
    const items = Array.from(document.querySelectorAll(".faq-item"));
    const emptyMsg = document.getElementById("faq-empty");

    searchInput.addEventListener("input", () => {
      const q = searchInput.value.trim().toLowerCase();
      let visible = 0;
      items.forEach((item) => {
        const text = item.textContent.toLowerCase();
        const match = !q || text.includes(q);
        item.hidden = !match;
        if (match) visible++;
      });
      if (emptyMsg) emptyMsg.hidden = visible > 0;
    });
  }

  function initContactForm() {
    const form = document.getElementById("contact-form");
    if (!form) return;

    const nameEl = document.getElementById("contact-name");
    const phoneEl = document.getElementById("contact-phone");
    const routeEl = document.getElementById("contact-route");
    const statusEl = document.getElementById("contact-status");

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (SpamGuard.isHoneypotTripped(form)) {
        showToast("Unable to process automated submission.");
        return;
      }
      if (SpamGuard.isRateLimited("contact", 3500)) {
        showToast("Please wait a moment before sending another request.");
        return;
      }
      let valid = true;

      const setErr = (el, msg) => {
        const err = el.closest(".field")?.querySelector(".field-error");
        el.classList.toggle("is-invalid", Boolean(msg));
        if (err) err.textContent = msg || "";
        if (msg) valid = false;
      };

      const nameVal = nameEl.value.trim();
      setErr(
        nameEl,
        nameVal.length < 2
          ? "Please enter your name."
          : SpamGuard.containsSpamContent(nameVal)
            ? "Please enter a valid name without links or scripts."
            : ""
      );
      const normPhone = normalizePhone(phoneEl.value);
      setErr(phoneEl, normPhone ? "" : "Enter a valid 10-digit Indian mobile number (e.g. +91 98765 43210).");
      const routeVal = routeEl.value.trim();
      setErr(
        routeEl,
        routeVal.length < 3
          ? "Please mention your pickup/drop route or query."
          : SpamGuard.containsSpamContent(routeVal)
            ? "Message cannot contain scripts or multiple URLs."
            : ""
      );

      if (!valid) return;

      statusEl.hidden = false;
      statusEl.textContent = `Thank you, ${nameVal}! Our 24/7 dispatch desk will call ${normPhone} within 5 minutes. For urgent pickups, call ${DISPLAY_PHONE}.`;
      form.reset();
      SpamGuard.markSubmitted("contact");
      CabWayAnalytics.track("contact_callback_submitted");
      showToast("Callback request submitted.");
    });
  }

  /* ------------------------------------------------------------------------
     3D Antigravity Interactive Particle Canvas Backdrop (Hero & Page Heroes)
     ------------------------------------------------------------------------ */
  function initGravityBackdrop() {
    if (typeof window.requestAnimationFrame !== "function") return;
    if (typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const heroes = Array.from(document.querySelectorAll(".hero, .page-hero"));
    if (!heroes.length) return;

    const getPrimaryHex = () => {
      try {
        const val = getComputedStyle(document.documentElement).getPropertyValue("--cw-primary").trim();
        return val || "#fd5300";
      } catch (_) {
        return "#fd5300";
      }
    };

    heroes.forEach((hero) => {
      const canvas = document.createElement("canvas");
      canvas.className = "gravity-canvas";
      canvas.setAttribute("aria-hidden", "true");
      hero.insertBefore(canvas, hero.firstChild);

      const ctx = canvas.getContext ? canvas.getContext("2d") : null;
      if (!ctx) return;

      let width = 0;
      let height = 0;
      const pointer = { x: 0, y: 0, active: false };
      const count = hero.classList.contains("hero") ? 58 : 34;
      const particles = [];

      const resize = () => {
        width = hero.clientWidth || 1200;
        height = hero.clientHeight || 480;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      resize();
      window.addEventListener("resize", resize);

      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          z: Math.random() * 0.9 + 0.25,
          vx: (Math.random() - 0.5) * 0.48,
          vy: (Math.random() - 0.5) * 0.42,
          r: Math.random() * 2.3 + 1.2,
          accent: i % 3 === 0,
        });
      }

      hero.addEventListener("mousemove", (e) => {
        const rect = hero.getBoundingClientRect();
        pointer.x = e.clientX - rect.left;
        pointer.y = e.clientY - rect.top;
        pointer.active = true;
      });
      hero.addEventListener("mouseleave", () => {
        pointer.active = false;
      });

      const tick = () => {
        if (!document.hidden) {
          ctx.clearRect(0, 0, width, height);
          const primary = getPrimaryHex();

          for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            p.x += p.vx * p.z;
            p.y += p.vy * p.z;

            if (pointer.active) {
              const dx = pointer.x - p.x;
              const dy = pointer.y - p.y;
              const dist = Math.hypot(dx, dy);
              if (dist > 10 && dist < 170) {
                p.x += (dx / dist) * 0.45 * p.z;
                p.y += (dy / dist) * 0.45 * p.z;
              }
            }

            if (p.x < -20) p.x = width + 20;
            if (p.x > width + 20) p.x = -20;
            if (p.y < -20) p.y = height + 20;
            if (p.y > height + 20) p.y = -20;

            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * p.z, 0, Math.PI * 2);
            ctx.fillStyle = p.accent ? primary : "rgba(255,255,255,0.55)";
            ctx.fill();

            for (let j = i + 1; j < particles.length; j++) {
              const q = particles[j];
              const d = Math.hypot(p.x - q.x, p.y - q.y);
              if (d < 115) {
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
                ctx.lineTo(q.x, q.y);
                ctx.strokeStyle = p.accent || q.accent
                  ? primary + "33"
                  : `rgba(255,255,255,${(1 - d / 115) * 0.16})`;
                ctx.lineWidth = 1;
                ctx.stroke();
              }
            }
          }
        }
        window.requestAnimationFrame(tick);
      };
      window.requestAnimationFrame(tick);
    });
  }

  /* ------------------------------------------------------------------------
     Subtle 3D Tilt Hover on Fleet, Package & Tour Cards
     ------------------------------------------------------------------------ */
  function init3DTiltCards() {
    if (typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches) return;
    document.querySelectorAll(".fleet-card, .package-card, .tour-card").forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -5;
        const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 6;
        card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
      });
      card.addEventListener("mouseleave", () => {
        card.style.transform = "";
      });
    });
  }

  /* ------------------------------------------------------------------------
     Pune Tour (Pune Darshan) Interactive Photo Slider
     ------------------------------------------------------------------------ */
  function initTourSlider() {
    const slider = document.getElementById("pune-tour-slider");
    if (!slider) return;

    const track = slider.querySelector(".slider-track");
    const slides = Array.from(slider.querySelectorAll(".slider-slide"));
    const prevBtn = slider.querySelector(".slider-nav-prev");
    const nextBtn = slider.querySelector(".slider-nav-next");
    const dots = Array.from(slider.querySelectorAll(".slider-dot"));
    if (!track || !slides.length) return;

    let idx = 0;
    let timer = null;

    const goTo = (n) => {
      idx = ((n % slides.length) + slides.length) % slides.length;
      track.style.transform = `translateX(-${idx * 100}%)`;
      dots.forEach((d, i) => d.classList.toggle("is-active", i === idx));
    };

    const startAuto = () => {
      window.clearInterval(timer);
      timer = window.setInterval(() => goTo(idx + 1), 4200);
    };

    if (prevBtn) prevBtn.addEventListener("click", () => { goTo(idx - 1); startAuto(); });
    if (nextBtn) nextBtn.addEventListener("click", () => { goTo(idx + 1); startAuto(); });
    dots.forEach((d, i) => d.addEventListener("click", () => { goTo(i); startAuto(); }));

    slider.addEventListener("mouseenter", () => window.clearInterval(timer));
    slider.addEventListener("mouseleave", startAuto);

    goTo(0);
    startAuto();
  }

  /* ------------------------------------------------------------------------
     Cookie Consent Banner & Outbound Click Analytics
     ------------------------------------------------------------------------ */
  function initCookieConsent() {
    let banner = document.getElementById("cookie-consent-banner");
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "cookie-consent-banner";
      banner.className = "cookie-banner";
      banner.setAttribute("role", "dialog");
      banner.setAttribute("aria-modal", "false");
      banner.setAttribute("aria-live", "polite");
      banner.setAttribute("aria-label", "Cookie consent");
      banner.innerHTML = `
        <div class="cookie-banner-inner">
          <div class="cookie-banner-copy">
            <h2>Cookies &amp; Ride Preferences</h2>
            <p>
              CabWay uses essential browser storage to remember your trip estimator &amp; booking summary, plus optional privacy-safe analytics. Read our <a href="privacy-policy.html">Privacy Policy</a>.
            </p>
          </div>
          <div class="cookie-banner-actions">
            <button type="button" id="cookie-essential-btn" class="btn btn-sm cookie-btn-essential">Essential Only</button>
            <button type="button" id="cookie-accept-btn" class="btn btn-primary btn-sm">Accept All</button>
          </div>
        </div>
      `;
      document.body.appendChild(banner);
    }

    const saveChoice = (choice) => {
      try {
        localStorage.setItem(COOKIE_CONSENT_KEY, choice);
      } catch (_) {}
      banner.hidden = true;
      if (choice === "all") {
        CabWayAnalytics.enableExternalAnalytics();
        CabWayAnalytics.track("page_view");
      }
      showToast(choice === "all" ? "Cookie preferences saved (All enabled)." : "Essential storage only enabled.");
    };

    const acceptBtn = banner.querySelector("#cookie-accept-btn");
    const essentialBtn = banner.querySelector("#cookie-essential-btn");
    if (acceptBtn) acceptBtn.addEventListener("click", () => saveChoice("all"));
    if (essentialBtn) essentialBtn.addEventListener("click", () => saveChoice("essential"));

    let existingChoice = null;
    try {
      existingChoice = localStorage.getItem(COOKIE_CONSENT_KEY);
    } catch (_) {}

    if (existingChoice === "all" || existingChoice === "essential") {
      banner.hidden = true;
      if (existingChoice === "all") {
        CabWayAnalytics.enableExternalAnalytics();
        CabWayAnalytics.track("page_view");
      }
    } else {
      banner.hidden = false;
    }

    document.querySelectorAll("[data-open-cookie-settings]").forEach((btn) => {
      btn.addEventListener("click", () => {
        banner.hidden = false;
        if (acceptBtn) acceptBtn.focus();
      });
    });

    document.addEventListener("click", (e) => {
      const link = e.target.closest ? e.target.closest("a[href]") : null;
      if (!link) return;
      const href = link.getAttribute("href") || "";
      if (href.startsWith("tel:")) {
        CabWayAnalytics.track("phone_call_click");
      } else if (href.includes("wa.me/")) {
        CabWayAnalytics.track("whatsapp_click");
      } else if (href.includes("instagram.com/")) {
        CabWayAnalytics.track("instagram_click");
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initNavigation();
    initFaqAccordion();
    initBookingWidget();
    initFilters();
    initFaqSearch();
    initContactForm();
    initGravityBackdrop();
    init3DTiltCards();
    initTourSlider();
    initCookieConsent();
  });
})();
