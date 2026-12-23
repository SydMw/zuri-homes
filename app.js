(() => {
  "use strict";

  // ---------- helpers ----------
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const toISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const fromISO = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (iso, n) => { const d = fromISO(iso); d.setDate(d.getDate() + n); return toISO(d); };
  const nightsBetween = (a, b) => Math.round((fromISO(b) - fromISO(a)) / 86400000);
  const humanDate = (iso, withYear = true) => { const d = fromISO(iso); return `${d.getDate()} ${MONTHS[d.getMonth()]}${withYear ? " " + d.getFullYear() : ""}`; };
  const humanRange = (a, b) => {
    const sameYear = a.slice(0, 4) === b.slice(0, 4);
    return `${humanDate(a, !sameYear)} to ${humanDate(b)}`;
  };
  const TODAY = toISO(new Date());

  const store = {
    get(key, fallback) { try { return JSON.parse(localStorage.getItem("voistays:" + key)) ?? fallback; } catch { return fallback; } },
    set(key, val) { try { localStorage.setItem("voistays:" + key, JSON.stringify(val)); } catch { /* storage full or blocked */ } },
  };

  const state = {
    checkIn: null,
    checkOut: null,
    guests: 2,
    type: "",
    sort: "recommended",
    savedOnly: false,
    amenities: new Set(),
    currency: store.get("currency", "KES"),
    saved: new Set(store.get("saved", [])),
  };

  const money = (kes) => {
    if (state.currency === "USD") return "$" + Math.round(kes / SITE.usdRate).toLocaleString("en-US");
    return "KES " + Math.round(kes).toLocaleString("en-KE");
  };

  const waLink = (text) => `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`;

  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 3200);
  }

  // ---------- availability ----------
  function nightsFree(listing, from, to) {
    const booked = new Set(listing.booked);
    for (let d = from; d < to; d = addDays(d, 1)) if (booked.has(d)) return false;
    return true;
  }
  function isAvailable(listing, from, to) {
    if (!from || !to) return true;
    return nightsFree(listing, from, to) && nightsBetween(from, to) >= listing.minNights;
  }

  // ---------- illustrations (stand-ins until real photos are added) ----------
  let artSeq = 0;
  function art(listing, variant = 0) {
    const [light, mid, dark] = listing.palette;
    const id = "a" + (artSeq++);
    if (variant === 2) {
      // bedroom interior
      return `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Bedroom illustration">
        <rect width="400" height="260" fill="#f7efe4"/>
        <rect y="190" width="400" height="70" fill="#d9c3a5"/>
        <rect x="250" y="40" width="110" height="90" rx="4" fill="${light}"/>
        <rect x="250" y="95" width="110" height="35" fill="${mid}" opacity=".6"/>
        <line x1="305" y1="40" x2="305" y2="130" stroke="#fff" stroke-width="4"/>
        <rect x="246" y="36" width="118" height="98" rx="6" fill="none" stroke="#fff" stroke-width="6"/>
        <rect x="40" y="120" width="180" height="90" rx="10" fill="#fff"/>
        <rect x="40" y="100" width="180" height="40" rx="10" fill="${dark}"/>
        <rect x="55" y="128" width="60" height="22" rx="8" fill="#f3e6d3"/>
        <rect x="140" y="128" width="60" height="22" rx="8" fill="#f3e6d3"/>
        <rect x="40" y="160" width="180" height="50" rx="8" fill="${mid}"/>
        <rect x="235" y="160" width="40" height="40" rx="4" fill="#b08968"/>
        <circle cx="255" cy="148" r="10" fill="#ffe9a8"/>
      </svg>`;
    }
    const dusk = variant === 1;
    return `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(listing.name)} illustration">
      <defs>
        <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${dusk ? dark : "#bfe3f2"}"/>
          <stop offset="1" stop-color="${dusk ? mid : light}"/>
        </linearGradient>
      </defs>
      <rect width="400" height="260" fill="url(#${id}s)"/>
      <circle cx="${dusk ? 300 : 80}" cy="${dusk ? 150 : 60}" r="${dusk ? 38 : 26}" fill="${dusk ? light : "#fff3c4"}" opacity=".95"/>
      <path d="M0 170 Q60 110 130 150 T260 135 T400 150 V260 H0Z" fill="${dark}" opacity="${dusk ? .75 : .35}"/>
      <path d="M0 200 Q100 175 200 195 T400 190 V260 H0Z" fill="${dusk ? dark : mid}" opacity="${dusk ? 1 : .85}"/>
      <g fill="${dusk ? "#1d120e" : dark}">
        <rect x="318" y="150" width="6" height="52"/>
        <ellipse cx="321" cy="148" rx="48" ry="12"/>
        <ellipse cx="300" cy="140" rx="22" ry="7"/>
      </g>
      <g transform="translate(120 128)">
        <rect x="0" y="34" width="120" height="62" fill="${dusk ? "#2a1a14" : "#fbf4ea"}"/>
        <path d="M-10 38 L60 0 L130 38Z" fill="${dusk ? "#140c09" : "#8b3a1f"}"/>
        <rect x="50" y="58" width="22" height="38" fill="${dusk ? "#ffcf7a" : dark}"/>
        <rect x="14" y="52" width="22" height="18" fill="${dusk ? "#ffcf7a" : light}"/>
        <rect x="86" y="52" width="22" height="18" fill="${dusk ? "#ffcf7a" : light}"/>
      </g>
    </svg>`;
  }

  // real photo if the listing has one, otherwise a drawn stand-in
  const photoCount = (l) => (l.photos && l.photos.length) || 3;
  function media(l, i = 0, eager = false) {
    if (l.photos && l.photos[i]) return `<img src="${esc(l.photos[i])}" alt="${esc(l.name)} in Voi, photo ${i + 1}" ${eager ? "" : 'loading="lazy"'}>`;
    return art(l, i % 3);
  }
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  function roomsLine(l, full = false) {
    const parts = [plural(l.guests, "guest"), l.bedrooms ? plural(l.bedrooms, "bedroom") : "Studio"];
    if (full && l.beds) parts.push(plural(l.beds, "bed"));
    if (l.baths) parts.push(plural(l.baths, "bathroom"));
    return parts.join(" · ");
  }

  // ---------- listings ----------
  function filteredListings() {
    let list = LISTINGS.filter((l) =>
      l.guests >= state.guests &&
      (!state.type || l.type === state.type) &&
      (!state.savedOnly || state.saved.has(l.id)) &&
      [...state.amenities].every((a) => l.amenities.includes(a)) &&
      isAvailable(l, state.checkIn, state.checkOut)
    );
    const sorters = {
      "price-asc": (a, b) => a.price - b.price,
      "price-desc": (a, b) => b.price - a.price,
      rating: (a, b) => b.rating - a.rating || b.reviews - a.reviews,
    };
    if (sorters[state.sort]) list = [...list].sort(sorters[state.sort]);
    return list;
  }

  function renderListings() {
    const list = filteredListings();
    const grid = $("#listingGrid");
    grid.innerHTML = list.map((l) => {
      const saved = state.saved.has(l.id);
      let priceLine = SITE.showPrices ? `<strong>${money(l.price)}</strong> <span class="muted">a night</span>` : `<span class="ask-price">Ask for price</span>`;
      if (SITE.showPrices && state.checkIn && state.checkOut) {
        const q = quote(l, state.checkIn, state.checkOut, state.guests, []);
        priceLine = `<strong>${money(q.total)}</strong> <span class="muted">for ${q.nights} night${q.nights > 1 ? "s" : ""}</span>`;
      }
      return `<article class="card listing" data-id="${l.id}" tabindex="0" aria-label="${esc(l.name)}">
        <div class="listing-img">${media(l, 0)}
          <span class="badge">${esc(l.type)}</span>
          <button class="heart ${saved ? "on" : ""}" data-save="${l.id}" aria-label="${saved ? "Remove from saved" : "Save this apartment"}">${saved ? "&#9829;" : "&#9825;"}</button>
        </div>
        <div class="listing-body">
          <h3>${esc(l.name)}</h3>
          <p class="small">${roomsLine(l)}</p>
          <p class="amen-line">${l.amenities.map(esc).join('<span class="sep">|</span>')}</p>
          <div class="card-foot"><p class="price">${priceLine}</p><span class="view-link">View and book &#8594;</span></div>
        </div>
      </article>`;
    }).join("");
    $("#emptyState").hidden = list.length > 0;

    const note = $("#resultsNote");
    if (state.checkIn && state.checkOut) {
      note.innerHTML = `<strong>${list.length} of ${LISTINGS.length}</strong> apartment types free from ${humanRange(state.checkIn, state.checkOut)} for ${plural(state.guests, "guest")}. <button class="link" id="clearSearch">Clear dates</button>`;
    } else {
      note.textContent = "Studio, one bedroom and two bedroom apartments. Pick your dates to see what is free.";
    }
  }

  function toggleSaved(id) {
    if (state.saved.has(id)) { state.saved.delete(id); toast("Removed from your saved apartments"); }
    else { state.saved.add(id); toast("Saved. Find it again with the heart at the top."); }
    store.set("saved", [...state.saved]);
    $("#savedCount").textContent = state.saved.size;
    renderListings();
    const mh = $("#modal .heart");
    if (mh && mh.dataset.save === id) {
      const on = state.saved.has(id);
      mh.classList.toggle("on", on);
      mh.innerHTML = on ? "&#9829; Saved" : "&#9825; Save";
    }
  }

  // ---------- pricing ----------
  function quote(listing, from, to, guests, extraIds) {
    const nights = nightsBetween(from, to);
    const base = nights * listing.price;
    const discount = nights >= 7 ? Math.round(base * 0.1) : 0;
    const extras = EXTRAS.filter((e) => extraIds.includes(e.id)).map((e) => ({
      name: e.name,
      amount: e.per === "guestNight" ? e.price * guests * nights : e.price,
    }));
    const extrasTotal = extras.reduce((s, e) => s + e.amount, 0);
    const total = base - discount + listing.cleaningFee + extrasTotal;
    const deposit = nights === 1 ? total : Math.round(total * SITE.depositPercent / 100);
    return { nights, base, discount, cleaning: listing.cleaningFee, extras, total, deposit };
  }

  // ---------- modal / booking ----------
  const booking = { listing: null, checkIn: null, checkOut: null, month: null, photo: 0 };

  function openListing(id, pushUrl = true) {
    const l = LISTINGS.find((x) => x.id === id);
    if (!l) return;
    booking.listing = l;
    booking.checkIn = state.checkIn && isAvailable(l, state.checkIn, state.checkOut) ? state.checkIn : null;
    booking.checkOut = booking.checkIn ? state.checkOut : null;
    const start = fromISO(booking.checkIn || TODAY);
    booking.month = new Date(start.getFullYear(), start.getMonth(), 1);
    booking.photo = 0;
    renderModal();
    $("#modal").hidden = false;
    document.body.classList.add("no-scroll");
    if (pushUrl) history.replaceState(null, "", "?stay=" + id + location.hash);
    $(".modal-close").focus();
  }

  function closeModal() {
    $("#modal").hidden = true;
    document.body.classList.remove("no-scroll");
    history.replaceState(null, "", location.pathname + location.hash);
  }

  function renderModal() {
    const l = booking.listing;
    const saved = state.saved.has(l.id);
    $("#modalBody").innerHTML = `
      <div class="gallery">
        <div class="gallery-main" id="galleryMain">${media(l, booking.photo, true)}</div>
        <div class="gallery-thumbs">${Array.from({ length: photoCount(l) }, (_, v) => `<button class="thumb ${v === booking.photo ? "on" : ""}" data-photo="${v}" aria-label="Photo ${v + 1}">${media(l, v)}</button>`).join("")}</div>
      </div>
      <div class="detail-grid">
        <div>
          <p class="eyebrow">${esc(l.type)} · ${esc(SITE.location)}</p>
          <h2 id="mTitle">${esc(l.name)}</h2>
          <p class="small">${roomsLine(l, true)}</p>
          <div class="detail-actions">
            <button class="chip heart ${saved ? "on" : ""}" data-save="${l.id}">${saved ? "&#9829; Saved" : "&#9825; Save"}</button>
            <button class="chip" id="shareBtn">Share</button>
          </div>
          <p>${esc(l.description)}</p>
          <h3>What this place has</h3>
          <ul class="amenities">${l.amenities.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>
          <h3>Good to know</h3>
          <ul class="rules">
            ${SITE.checkInTime && SITE.checkOutTime ? `<li>Check-in from ${SITE.checkInTime}, checkout by ${SITE.checkOutTime}</li>` : ""}
            <li>Minimum stay: ${plural(l.minNights, "night")}</li>
          </ul>
          <h3>Pick your dates</h3>
          <div class="calendar" id="calendar"></div>
          <p class="legend small"><span class="dot free"></span> Free <span class="dot taken"></span> Taken <span class="dot pick"></span> Your stay</p>
        </div>
        <aside class="book-box card" id="bookBox"></aside>
      </div>`;
    renderCalendar();
    renderBookBox();
  }

  function renderCalendar() {
    const l = booking.listing;
    const booked = new Set(l.booked);
    const months = window.innerWidth > 720 ? 2 : 1;
    const thisMonth = new Date(fromISO(TODAY).getFullYear(), fromISO(TODAY).getMonth(), 1);
    let html = `<div class="cal-nav">
      <button class="round" data-cal="-1" ${booking.month <= thisMonth ? "disabled" : ""} aria-label="Previous month">&#8249;</button>
      <button class="round" data-cal="1" aria-label="Next month">&#8250;</button></div><div class="cal-months">`;
    for (let m = 0; m < months; m++) {
      const first = new Date(booking.month.getFullYear(), booking.month.getMonth() + m, 1);
      const daysIn = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      html += `<div class="cal-month"><p class="cal-title">${MONTHS[first.getMonth()]} ${first.getFullYear()}</p><div class="cal-grid">`;
      html += DAYS.map((d) => `<span class="cal-dow">${d.slice(0, 2)}</span>`).join("");
      html += "<span></span>".repeat(first.getDay());
      for (let day = 1; day <= daysIn; day++) {
        const iso = toISO(new Date(first.getFullYear(), first.getMonth(), day));
        const cls = ["cal-day"];
        const past = iso < TODAY;
        if (past) cls.push("past");
        else if (booked.has(iso)) cls.push("taken");
        if (iso === booking.checkIn || iso === booking.checkOut) cls.push("edge");
        else if (booking.checkIn && booking.checkOut && iso > booking.checkIn && iso < booking.checkOut) cls.push("in-range");
        if (iso === TODAY) cls.push("today");
        html += `<button type="button" class="${cls.join(" ")}" data-date="${iso}" ${past ? "disabled" : ""} aria-label="${humanDate(iso)}${booked.has(iso) ? ", taken" : ""}">${day}</button>`;
      }
      html += "</div></div>";
    }
    $("#calendar").innerHTML = html + "</div>";
  }

  function pickDate(iso) {
    const l = booking.listing;
    const taken = l.booked.includes(iso);
    const { checkIn, checkOut } = booking;

    if (checkIn && !checkOut && iso > checkIn && nightsFree(l, checkIn, iso)) {
      if (nightsBetween(checkIn, iso) < l.minNights) {
        toast(`This apartment has a ${l.minNights}-night minimum.`);
        return;
      }
      booking.checkOut = iso; // checkout morning can fall on a taken night
    } else {
      if (checkIn && !checkOut && iso > checkIn) {
        // range crosses a taken night: start again from this date if we can
        toast(taken ? "Some nights in that range are taken. Pick other dates." : "Some nights in between were taken, so we started your stay from this date.");
        if (taken) return;
      }
      if (taken) { toast("That night is taken. Pick a free date to check in."); return; }
      booking.checkIn = iso;
      booking.checkOut = null;
    }
    renderCalendar();
  }

  function selectedExtras() {
    return $$("#bookForm input[name=extra]:checked").map((i) => i.value);
  }

  function renderBookBox(keep = {}) {
    const l = booking.listing;
    const box = $("#bookBox");
    const guestsVal = keep.guests || Math.min(state.guests, l.guests);
    const extras = keep.extras || [];
    let summary;
    if (booking.checkIn && booking.checkOut) {
      const q = quote(l, booking.checkIn, booking.checkOut, guestsVal, extras);
      summary = `<p class="dates-line"><strong>${humanRange(booking.checkIn, booking.checkOut)}</strong><br><span class="muted small">${q.nights} night${q.nights > 1 ? "s" : ""} · <button type="button" class="link" id="resetDates">Change dates</button></span></p>
        ${!SITE.showPrices ? `<p class="small muted">Send your request and we will reply on WhatsApp with the price for these dates.</p>` : `<table class="breakdown">
          <tr><td>${money(l.price)} × ${q.nights} night${q.nights > 1 ? "s" : ""}</td><td>${money(q.base)}</td></tr>
          ${q.discount ? `<tr class="save"><td>Weekly discount (10%)</td><td>−${money(q.discount)}</td></tr>` : ""}
          ${q.cleaning ? `<tr><td>Cleaning</td><td>${money(q.cleaning)}</td></tr>` : ""}
          ${q.extras.map((e) => `<tr><td>${esc(e.name)}</td><td>${money(e.amount)}</td></tr>`).join("")}
          <tr class="total"><td>Total</td><td>${money(q.total)}</td></tr>
          <tr class="deposit"><td>Deposit to hold your dates</td><td>${money(q.deposit)}</td></tr>
        </table>`}`;
    } else if (booking.checkIn) {
      summary = `<p class="dates-line">Check in <strong>${humanDate(booking.checkIn)}</strong>.<br><span class="muted small">Now tap your checkout date on the calendar.</span></p>`;
    } else {
      summary = `<p class="dates-line">${SITE.showPrices ? `<strong>${money(l.price)}</strong> <span class="muted">a night</span>` : "<strong>Check availability</strong>"}<br><span class="muted small">Tap your check-in date on the calendar.</span></p>`;
    }

    const guestOpts = Array.from({ length: l.guests }, (_, i) => i + 1)
      .map((n) => `<option value="${n}" ${n === guestsVal ? "selected" : ""}>${n} guest${n > 1 ? "s" : ""}</option>`).join("");

    box.innerHTML = `${summary}
      <form id="bookForm" class="form" novalidate>
        <label>Guests<select name="guests" id="bGuests">${guestOpts}</select></label>
        ${EXTRAS.length ? `<fieldset class="extras"><legend>Add to your stay</legend>
          ${EXTRAS.map((e) => `<label class="check"><input type="checkbox" name="extra" value="${e.id}" ${extras.includes(e.id) ? "checked" : ""}>
            <span>${esc(e.name)}<em>${money(e.price)} per ${esc(e.unit)}</em></span></label>`).join("")}
        </fieldset>` : ""}
        <label>Full name<input type="text" id="bName" autocomplete="name" value="${esc(keep.name || "")}" required></label>
        <label>Phone number (M-Pesa)<input type="tel" id="bPhone" autocomplete="tel" placeholder="07XX XXX XXX" value="${esc(keep.phone || "")}" required></label>
        <label>Arriving by<select id="bArrive">
          ${["Car", "SGR train", "Bus or matatu", "Not sure yet"].map((o) => `<option ${keep.arrive === o ? "selected" : ""}>${o}</option>`).join("")}
        </select></label>
        <label>Anything we should know?<textarea id="bNotes" rows="3" placeholder="Arrival time, train number, special requests">${esc(keep.notes || "")}</textarea></label>
        <p class="form-error" id="bError" hidden></p>
        <button class="btn btn-primary btn-block" type="submit" ${booking.checkIn && booking.checkOut ? "" : "disabled"}>Request to book</button>
        <p class="muted small center">${SITE.showPrices ? "You will not be charged yet. We confirm on WhatsApp first, then you pay the deposit by M-Pesa." : "You will not be charged yet. We confirm the dates and price on WhatsApp first, then you pay by M-Pesa."}</p>
      </form>`;
  }

  function currentFormValues() {
    return {
      guests: Number($("#bGuests")?.value) || undefined,
      extras: selectedExtras(),
      name: $("#bName")?.value || "",
      phone: $("#bPhone")?.value || "",
      arrive: $("#bArrive")?.value,
      notes: $("#bNotes")?.value || "",
    };
  }

  const normalisePhone = (raw) => {
    const clean = raw.replace(/[\s().-]/g, "").replace(/^00/, "+");
    const digits = clean.replace(/^\+/, "");
    if (/^0[17]\d{8}$/.test(digits)) return "254" + digits.slice(1);
    if (/^254[17]\d{8}$/.test(digits)) return digits;
    // guests from abroad: + and the country code
    if (/^\+(?!254)[1-9]\d{7,14}$/.test(clean)) return digits;
    return null;
  };

  function submitBooking(e) {
    e.preventDefault();
    const l = booking.listing;
    const v = currentFormValues();
    const err = $("#bError");
    const phone = normalisePhone(v.phone);
    let msg = "";
    if (!booking.checkIn || !booking.checkOut) msg = "Pick your check-in and checkout dates first.";
    else if (v.name.trim().length < 3) msg = "Please enter your full name.";
    else if (!phone) msg = "Enter a phone number like 0712 345 678, or start with + and your country code.";
    if (msg) { err.textContent = msg; err.hidden = false; return; }

    const q = quote(l, booking.checkIn, booking.checkOut, v.guests, v.extras);
    const ref = "ZH-" + Date.now().toString(36).slice(-5).toUpperCase();
    const prev = state.currency;
    state.currency = "KES"; // WhatsApp message always in shillings
    const lines = [
      `Hello ${SITE.name}, I would like to book.`,
      ``,
      `Reference: ${ref}`,
      `Apartment: ${l.name}`,
      `Dates: ${humanRange(booking.checkIn, booking.checkOut)} (${q.nights} night${q.nights > 1 ? "s" : ""})`,
      `Guests: ${v.guests}`,
      ...(q.extras.length ? [`Extras: ${q.extras.map((x) => x.name).join(", ")}`] : []),
      `Arriving by: ${v.arrive}`,
      ...(SITE.showPrices ? [`Total: ${money(q.total)}`, `Deposit: ${money(q.deposit)}`] : [`Please send me the price.`]),
      ``,
      `Name: ${v.name.trim()}`,
      `Phone: +${phone}`,
      ...(v.notes.trim() ? [`Notes: ${v.notes.trim()}`] : []),
    ];
    const totalKES = SITE.showPrices ? money(q.total) : "";
    state.currency = prev;

    const requests = store.get("requests", []);
    requests.unshift({ ref, home: l.name, checkIn: booking.checkIn, checkOut: booking.checkOut, total: totalKES, made: new Date().toISOString() });
    store.set("requests", requests.slice(0, 10));
    renderMyRequests();

    window.open(waLink(lines.join("\n")), "_blank", "noopener");

    $("#bookBox").innerHTML = `<div class="done">
      <div class="done-tick">&#10003;</div>
      <h3>Request sent</h3>
      <p>Your reference is <strong>${ref}</strong>.</p>
      <p class="small">${esc(l.name)}<br>${humanRange(booking.checkIn, booking.checkOut)}<br>${plural(v.guests, "guest")}${totalKES ? " · " + totalKES : ""}</p>
      <p class="small muted">WhatsApp should have opened with your details filled in. Press send there. ${SITE.showPrices ? `We will reply with M-Pesa payment details for the ${money(q.deposit)} deposit.` : "We will reply with the price and M-Pesa payment details."}</p>
      <a class="btn btn-primary btn-block" href="${waLink(lines.join("\n"))}" target="_blank" rel="noopener">Open WhatsApp again</a>
    </div>`;
  }

  // Reviews come straight from Google each visit. Google does not allow saving
  // copies of them, so never write them into a file or browser storage.
  function showGoogleReviews(place) {
    const list = place.reviews || [];
    if (!list.length) return;
    const safe = (u) => (/^https:\/\//.test(u || "") ? esc(u) : "");
    const all = safe(place.googleMapsURI) || `https://www.google.com/maps?cid=${SITE.googleCid}`;
    const count = place.userRatingCount || list.length;
    $("#reviewSummary").innerHTML = `&#9733; ${Number(place.rating).toFixed(1)} from ${plural(count, "review")} on <a href="${all}" target="_blank" rel="noopener">Google Maps</a>
      <br><span class="small">Shown in the order Google finds most relevant.</span>`;
    $("#reviewTrack").innerHTML = list.map((r) => {
      const a = r.authorAttribution || {};
      const stars = Math.max(0, Math.min(5, Math.round(r.rating || 0)));
      const name = esc(a.displayName || "Google user");
      return `<figure class="review card">
        <div class="stars" aria-label="${stars} out of 5">${"&#9733;".repeat(stars)}${"&#9734;".repeat(5 - stars)}</div>
        <blockquote>${esc(r.text || "")}</blockquote>
        <figcaption class="review-by">
          ${safe(a.photoURI) ? `<img src="${safe(a.photoURI)}" alt="" width="40" height="40" loading="lazy" referrerpolicy="no-referrer">` : ""}
          <span>${safe(a.uri) ? `<a href="${safe(a.uri)}" target="_blank" rel="noopener">${name}</a>` : `<strong>${name}</strong>`}
          <br><span class="muted small">${esc(r.relativePublishTimeDescription || "")} \u00b7 <a href="${safe(r.googleMapsURI) || all}" target="_blank" rel="noopener">Google Maps</a></span></span>
        </figcaption>
      </figure>`;
    }).join("");
    $("#reviews").hidden = false;
    $("#navReviews").hidden = false;
  }

  async function loadGoogleReviews() {
    try {
      if (!window.google?.maps?.importLibrary) {
        await new Promise((resolve, reject) => {
          window.zuriMapsReady = resolve;
          const s = document.createElement("script");
          s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(SITE.googleReviewsKey)}&v=weekly&loading=async&libraries=places&callback=zuriMapsReady`;
          s.async = true;
          s.onerror = reject;
          document.head.append(s);
        });
      }
      const { Place } = await google.maps.importLibrary("places");
      const place = new Place({ id: SITE.googlePlaceId });
      await place.fetchFields({ fields: ["reviews", "rating", "userRatingCount", "googleMapsURI"] });
      showGoogleReviews(place);
    } catch (err) {
      console.warn("Google reviews could not load", err); // the section just stays hidden
    }
  }

  // Wait until the visitor scrolls near the section, to keep the number of requests low.
  function watchForReviews() {
    if (!SITE.googleReviewsKey || !SITE.googlePlaceId) return;
    const before = $("#reviews").previousElementSibling;
    if (!("IntersectionObserver" in window) || !before) { loadGoogleReviews(); return; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((x) => x.isIntersecting)) { io.disconnect(); loadGoogleReviews(); }
    }, { rootMargin: "200px" });
    io.observe(before);
  }

  function renderMyRequests() {
    const reqs = store.get("requests", []);
    $("#myRequests").hidden = reqs.length === 0;
    $("#myRequestList").innerHTML = reqs.map((r) =>
      `<li><strong>${esc(r.ref)}</strong> · ${esc(r.home)}<br><span class="muted small">${humanRange(r.checkIn, r.checkOut)}${r.total ? " · " + esc(r.total) : ""}</span></li>`).join("");
  }

  // ---------- other sections ----------
  const ICONS = {
    elephant: `<path d="M6 22c0-6 4-10 10-10h4c5 0 8 4 8 9v5h-4v-4h-3v4h-4v-4h-3v4H8v-3c-1 0-2-1-2-1z"/><path d="M28 18c2 0 3 2 3 4v5h-2" fill="none" stroke="currentColor" stroke-width="2"/>`,
    train: `<rect x="8" y="4" width="20" height="22" rx="4"/><rect x="11" y="8" width="14" height="7" rx="1" fill="#fff"/><circle cx="13" cy="20" r="2" fill="#fff"/><circle cx="23" cy="20" r="2" fill="#fff"/><path d="M10 31l4-5M26 31l-4-5" stroke="currentColor" stroke-width="2"/>`,
    water: `<path d="M18 4c5 7 9 12 9 17a9 9 0 0 1-18 0c0-5 4-10 9-17z"/>`,
    mountain: `<path d="M2 30L13 10l6 10 4-6 11 16z"/>`,
    coffee: `<path d="M5 12h20v8a8 8 0 0 1-8 8h-4a8 8 0 0 1-8-8z"/><path d="M25 14h2a4 4 0 0 1 0 8h-2" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M11 4c-1 2 1 3 0 5M16 4c-1 2 1 3 0 5" fill="none" stroke="currentColor" stroke-width="2"/>`,
    fuel: `<rect x="6" y="5" width="15" height="26" rx="2"/><rect x="9" y="8" width="9" height="7" rx="1" fill="#fff"/><path d="M21 12l5 4v11a2 2 0 0 0 4 0V14l-4-4" fill="none" stroke="currentColor" stroke-width="2.5"/>`,
  };

  const FEATURE_ICONS = {
    pin: '<path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/>',
    car: '<path d="M5 11l1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11v7h-2v-2H7v2H5zm2.2-1h9.6l-1-3H8.2zM7.5 14a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6zm9 0a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6z"/>',
    wifi: '<path d="M12 18.5a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6zM6.3 14.6l1.5 1.5a6 6 0 0 1 8.4 0l1.5-1.5a8 8 0 0 0-11.4 0zM2.8 11.1l1.5 1.5a11 11 0 0 1 15.4 0l1.5-1.5a13 13 0 0 0-18.4 0z"/>',
    shield: '<path d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5zm-1 13.2l6-6-1.4-1.4-4.6 4.6-2.1-2.1L7.5 11.7z"/>',
    sofa: '<path d="M4 10a2 2 0 0 1 2 2v2h12v-2a2 2 0 1 1 4 0v6h-2v2h-2v-2H6v2H4v-2H2v-6a2 2 0 0 1 2-2zm2-5h12a2 2 0 0 1 2 2v1.3A3.5 3.5 0 0 0 16.5 12H7.5A3.5 3.5 0 0 0 4 8.3V7a2 2 0 0 1 2-2z"/>',
    chat: '<path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm4 7a1.2 1.2 0 1 0 0-2.4A1.2 1.2 0 0 0 8 11zm4 0a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4zm4 0a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4z"/>',
  };
  const WA_ICON = '<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.8 14.2c-.2.7-1.4 1.3-2 1.4-.5.1-1.1.1-3.6-.9-3-1.2-4.9-4.3-5.1-4.5-.1-.2-1.2-1.6-1.2-3.1s.8-2.2 1-2.5c.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.7-.1l2 .9c.3.2.5.2.6.4 0 .1 0 .8-.1 1.5z"/>';

  // ---------- top-of-page slideshow ----------
  function startHeroSlides() {
    const imgs = SITE.heroImages && SITE.heroImages.length ? SITE.heroImages : [SITE.heroImage].filter(Boolean);
    const bg = $("#heroBg"), dots = $("#heroDots");
    bg.innerHTML = imgs.map((src, i) => `<div class="hero-slide${i === 0 ? " on" : ""}" style="background-image:url('${esc(src)}')"></div>`).join("");
    if (imgs.length < 2) { dots.hidden = true; return; }
    dots.innerHTML = imgs.map((_, i) => `<button type="button" class="${i === 0 ? "on" : ""}" data-slide="${i}" aria-label="Show photo ${i + 1}"></button>`).join("");
    const slides = $$(".hero-slide", bg), dotBtns = $$("button", dots);
    let cur = 0, timer;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const show = (n) => {
      slides[cur].classList.toggle("on", false); dotBtns[cur].classList.toggle("on", false);
      cur = (n + slides.length) % slides.length;
      // restart the slow zoom on the photo coming in
      slides[cur].style.animation = "none"; void slides[cur].offsetWidth; slides[cur].style.animation = "";
      slides[cur].classList.toggle("on", true); dotBtns[cur].classList.toggle("on", true);
    };
    const play = () => { clearInterval(timer); if (!still) timer = setInterval(() => show(cur + 1), (SITE.heroSeconds || 6) * 1000); };
    dots.addEventListener("click", (e) => { const b = e.target.closest("[data-slide]"); if (b) { show(Number(b.dataset.slide)); play(); } });
    document.addEventListener("visibilitychange", () => (document.hidden ? clearInterval(timer) : play()));
    play();
  }

  function renderStatic() {
    startHeroSlides();
    $("#featureGrid").innerHTML = FEATURES.map((f) => `<div class="feature">
      <span class="feature-icon"><svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true">${FEATURE_ICONS[f.icon] || ""}</svg></span>
      <div><h3>${esc(f.title)}</h3><p class="muted">${esc(f.text)}</p></div></div>`).join("");
    $("#footAddress").textContent = SITE.location;
    $("#footPhone").innerHTML = `<a href="${waLink(`Hello ${SITE.name}, I have a question about staying in Voi.`)}" target="_blank" rel="noopener">${esc(SITE.phoneDisplay)}</a>`;
    $("#footEmail").innerHTML = `<button type="button" class="link-plain" data-copy="${esc(SITE.email)}" title="Copy email">${esc(SITE.email)}</button>`;
    $("#attractions").innerHTML = NEARBY.filter((x) => x.photo).map((x, i) => `<article class="attraction ${i % 2 ? "flip" : ""}">
      <img src="${esc(x.photo)}" alt="${esc(x.title)}" loading="lazy">
      <div class="attraction-card">
        <p class="eyebrow">${esc(x.label || "Nearby")}</p>
        <h3>${esc(x.title)}</h3>
        <p class="muted">${esc(x.text)}</p>
      </div>
    </article>`).join("");
    $("#expGrid").innerHTML = NEARBY.filter((x) => !x.photo).map((x) => `<div class="exp card">
      <svg viewBox="0 0 36 36" width="40" height="40" fill="currentColor" aria-hidden="true">${ICONS[x.icon] || ""}</svg>
      <h3>${esc(x.title)}</h3><p class="muted">${esc(x.text)}</p></div>`).join("");
    $("#locationLine").textContent = `We are in ${SITE.location}, close to all of these.`;

    const hasReviews = REVIEWS.length > 0;
    $("#reviews").hidden = !hasReviews;
    $("#navReviews").hidden = !hasReviews;
    if (hasReviews) {
      const avg = REVIEWS.reduce((s, r) => s + r.rating, 0) / REVIEWS.length;
      $("#reviewSummary").innerHTML = `&#9733; ${avg.toFixed(1)} average from ${REVIEWS.length} review${REVIEWS.length > 1 ? "s" : ""}`;
    }
    $("#reviewTrack").innerHTML = REVIEWS.map((r) => `<figure class="review card">
      <div class="stars" aria-label="${r.rating} out of 5">${"&#9733;".repeat(r.rating)}${"&#9734;".repeat(5 - r.rating)}</div>
      <blockquote>${esc(r.text)}</blockquote>
      <figcaption><strong>${esc(r.name)}</strong>, ${esc(r.from)}<br><span class="muted small">Stayed at ${esc(r.stay)}</span></figcaption>
    </figure>`).join("");

    $("#faqList").innerHTML = FAQS.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("");

    // tel: and mailto: links do nothing on most computers, so phones get the
    // native apps and computers get WhatsApp Web and Gmail in a new tab.
    const touch = window.matchMedia("(pointer: coarse)").matches || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    const gmail = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(SITE.email)}&su=${encodeURIComponent("Booking enquiry")}`;
    $("#contactPhone").innerHTML = `<span class="contact-value">${esc(SITE.phoneDisplay)}</span>
      <span class="contact-actions">
        ${touch ? `<a class="mini-btn" href="tel:+${SITE.whatsapp}">Call</a>` : ""}
        <a class="mini-btn" href="${waLink(`Hello ${SITE.name}, I have a question about staying in Voi.`)}" target="_blank" rel="noopener">WhatsApp</a>
        <button type="button" class="mini-btn" data-copy="${esc(SITE.phoneDisplay)}">Copy number</button>
      </span>`;
    if (SITE.phone2) {
      const wa2 = SITE.phone2WhatsApp ? `<a class="mini-btn" href="https://wa.me/${SITE.phone2}?text=${encodeURIComponent(`Hello ${SITE.name}, I have a question about staying in Voi.`)}" target="_blank" rel="noopener">WhatsApp</a>` : "";
      $("#contactPhone2Row").hidden = false;
      $("#contactPhone2Row strong").textContent = SITE.phone2WhatsApp ? "Call or WhatsApp" : "Also call";
      $("#contactPhone2").innerHTML = `<span class="contact-value">${esc(SITE.phone2Display)}</span>
      <span class="contact-actions">
        ${touch ? `<a class="mini-btn" href="tel:+${SITE.phone2}">Call</a>` : ""}
        ${wa2}
        <button type="button" class="mini-btn" data-copy="${esc(SITE.phone2Display)}">Copy number</button>
      </span>`;
      $("#footPhone2").innerHTML = touch
        ? `<a href="tel:+${SITE.phone2}">${esc(SITE.phone2Display)}</a>`
        : SITE.phone2WhatsApp
        ? `<a href="https://wa.me/${SITE.phone2}?text=${encodeURIComponent(`Hello ${SITE.name}, I have a question about staying in Voi.`)}" target="_blank" rel="noopener">${esc(SITE.phone2Display)}</a>`
        : `<button type="button" class="link-plain" data-copy="${esc(SITE.phone2Display)}" title="Copy number">${esc(SITE.phone2Display)}</button>`;
    }
    $("#contactEmail").innerHTML = `<span class="contact-value">${esc(SITE.email)}</span>
      <span class="contact-actions">
        <a class="mini-btn" href="${touch ? `mailto:${esc(SITE.email)}?subject=${encodeURIComponent("Booking enquiry")}` : esc(gmail)}" ${touch ? "" : 'target="_blank" rel="noopener"'}>Send email</a>
        <button type="button" class="mini-btn" data-copy="${esc(SITE.email)}">Copy email</button>
      </span>`;
    const socials = [
      { name: "TikTok", url: SITE.tiktok, tag: "@" + SITE.tiktokHandle, icon: '<path d="M16 3c.3 2.4 1.9 4 4.3 4.2v3.4c-1.6 0-3-.5-4.3-1.3v6.4A6.3 6.3 0 1 1 9.7 9.4v3.5a2.9 2.9 0 1 0 2.8 2.9V3H16z"/>' },
      { name: "Facebook", url: SITE.facebook, tag: SITE.facebookName, icon: '<path d="M14 8h3V4h-3c-2.8 0-5 2.2-5 5v2H6v4h3v9h4v-9h3l1-4h-4V9c0-.6.4-1 1-1z"/>' },
    ].filter((x) => x.url);
    $$(".socials").forEach((el) => {
      el.innerHTML = socials.map((x) => `<a class="social" href="${esc(x.url)}" target="_blank" rel="noopener" aria-label="${x.name}: ${esc(x.tag)}" title="${x.name}: ${esc(x.tag)}">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">${x.icon}</svg>
        <span>${x.name} <b>${esc(x.tag)}</b></span></a>`).join("");
    });
    $("#sideSocial").innerHTML = [
      { name: "WhatsApp", url: waLink(`Hello ${SITE.name}, I have a question about staying in Voi.`), icon: WA_ICON, cls: "wa" },
      ...socials,
    ].map((x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener" class="${x.cls || ""}" aria-label="${x.name}" data-label="${x.name}"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">${x.icon}</svg></a>`).join("");
    $("#contactLocation").textContent = SITE.location;
    if (SITE.mapLat && SITE.mapLng) {
      const pin = `${SITE.mapLat},${SITE.mapLng}`;
      const directions = `https://www.google.com/maps/dir/?api=1&destination=${pin}${SITE.googlePlaceId ? `&destination_place_id=${SITE.googlePlaceId}` : ""}`;
      $("#mapFrame").src = `https://maps.google.com/maps?${SITE.googleCid ? `cid=${SITE.googleCid}` : `q=${pin}`}&z=16&output=embed`;
      $("#mapDirections").href = directions;
      $("#mapAddress").textContent = SITE.location;
      if (SITE.googlePlaceId) {
        $("#mapReview").href = `https://search.google.com/local/writereview?placeid=${SITE.googlePlaceId}`;
        $("#mapReview").hidden = false;
      }
      $("#mapCard").hidden = false;
      $("#contactLocation").innerHTML = `<span class="contact-value">${esc(SITE.location)}</span>
        <span class="contact-actions"><a class="mini-btn" href="${directions}" target="_blank" rel="noopener">Get directions</a><a class="mini-btn" href="#mapCard">See map</a></span>`;
    }
    $("#waFloat").href = waLink(`Hello ${SITE.name}, I have a question about staying in Voi.`);
    $("#year").textContent = new Date().getFullYear();
    $("#savedCount").textContent = state.saved.size;
    $("#currencyBtn").textContent = state.currency;
    $("#currencyBtn").hidden = !SITE.showPrices;
  }

  // ---------- events ----------
  function bindEvents() {
    const inEl = $("#searchIn"), outEl = $("#searchOut");
    inEl.min = TODAY;
    outEl.min = addDays(TODAY, 1);
    inEl.addEventListener("change", () => {
      if (!inEl.value) return;
      outEl.min = addDays(inEl.value, 1);
      if (!outEl.value || outEl.value <= inEl.value) outEl.value = addDays(inEl.value, 2);
    });

    $("#searchForm").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!inEl.value || !outEl.value || outEl.value <= inEl.value) { toast("Checkout must be after check-in."); return; }
      if (inEl.value < TODAY) { toast("Check-in cannot be in the past."); return; }
      state.checkIn = inEl.value;
      state.checkOut = outEl.value;
      state.guests = Number($("#searchGuests").value);
      renderListings();
      $("#stays").scrollIntoView({ behavior: "smooth" });
    });

    $("#filterSort").addEventListener("change", (e) => { state.sort = e.target.value; renderListings(); });
    $("#filterSaved").addEventListener("change", (e) => { state.savedOnly = e.target.checked; renderListings(); });

    $("#savedBtn").addEventListener("click", () => {
      state.savedOnly = true;
      $("#filterSaved").checked = true;
      renderListings();
      $("#stays").scrollIntoView({ behavior: "smooth" });
      if (!state.saved.size) toast("Tap the heart on any apartment to save it.");
    });

    $("#currencyBtn").addEventListener("click", () => {
      state.currency = state.currency === "KES" ? "USD" : "KES";
      store.set("currency", state.currency);
      $("#currencyBtn").textContent = state.currency;
      renderListings();
      if (!$("#modal").hidden && $("#bookForm")) renderBookBox(currentFormValues());
      toast(state.currency === "USD" ? `Showing rough US dollar prices (1 USD = ${SITE.usdRate} KES). You pay in shillings.` : "Showing prices in Kenya shillings");
    });

    $("#menuBtn").addEventListener("click", () => $("#navLinks").classList.toggle("open"));
    $("#navLinks").addEventListener("click", (e) => { if (e.target.tagName === "A") $("#navLinks").classList.remove("open"); });

    document.addEventListener("click", (e) => {
      const copy = e.target.closest("[data-copy]");
      if (copy) {
        const text = copy.dataset.copy;
        const done = () => toast(`Copied ${text}`);
        if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, () => toast(text));
        else toast(text);
        return;
      }
      const save = e.target.closest("[data-save]");
      if (save) { e.stopPropagation(); toggleSaved(save.dataset.save); return; }
      if (e.target.id === "clearSearch") {
        state.checkIn = state.checkOut = null;
        inEl.value = outEl.value = "";
        renderListings();
        return;
      }
      const card = e.target.closest(".listing");
      if (card) openListing(card.dataset.id);
    });
    $("#listingGrid").addEventListener("keydown", (e) => {
      const card = e.target.closest(".listing");
      if (card && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openListing(card.dataset.id); }
    });

    // modal
    const modal = $("#modal");
    modal.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) { closeModal(); return; }
      const photo = e.target.closest("[data-photo]");
      if (photo) {
        booking.photo = Number(photo.dataset.photo);
        $("#galleryMain").innerHTML = media(booking.listing, booking.photo, true);
        $$(".thumb", modal).forEach((t) => t.classList.toggle("on", t === photo));
        return;
      }
      const nav = e.target.closest("[data-cal]");
      if (nav && !nav.disabled) {
        booking.month = new Date(booking.month.getFullYear(), booking.month.getMonth() + Number(nav.dataset.cal), 1);
        renderCalendar();
        return;
      }
      const day = e.target.closest("[data-date]");
      if (day && !day.disabled) { const keep = currentFormValues(); pickDate(day.dataset.date); renderBookBox(keep); return; }
      if (e.target.id === "resetDates") {
        const keep = currentFormValues();
        booking.checkIn = booking.checkOut = null;
        renderCalendar(); renderBookBox(keep);
        return;
      }
      if (e.target.id === "shareBtn") {
        const url = location.origin + location.pathname + "?stay=" + booking.listing.id;
        if (navigator.share) navigator.share({ title: booking.listing.name, url }).catch(() => {});
        else navigator.clipboard?.writeText(url).then(() => toast("Link copied"), () => toast(url));
      }
    });
    modal.addEventListener("change", (e) => {
      if (e.target.closest("#bookForm") && (e.target.name === "extra" || e.target.id === "bGuests")) renderBookBox(currentFormValues());
    });
    modal.addEventListener("submit", (e) => { if (e.target.id === "bookForm") submitBooking(e); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) closeModal(); });

    let lastWide = window.innerWidth > 720;
    window.addEventListener("resize", () => {
      const wide = window.innerWidth > 720;
      if (wide !== lastWide && !modal.hidden) renderCalendar();
      lastWide = wide;
    });

    // reviews carousel
    const track = $("#reviewTrack");
    const step = () => (track.firstElementChild?.offsetWidth || 300) + 20;
    $("#revPrev").addEventListener("click", () => track.scrollBy({ left: -step(), behavior: "smooth" }));
    $("#revNext").addEventListener("click", () => {
      const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 5;
      track.scrollTo({ left: atEnd ? 0 : track.scrollLeft + step(), behavior: "smooth" });
    });

    // contact
    $("#contactForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const phone = normalisePhone($("#cPhone").value);
      if (!phone) { toast("Enter a phone number like 0712 345 678, or start with + and your country code."); return; }
      const text = `Hello ${SITE.name}, my name is ${$("#cName").value.trim()} (+${phone}).\n\n${$("#cMsg").value.trim()}`;
      window.open(waLink(text), "_blank", "noopener");
      e.target.reset();
      toast("Opening WhatsApp. Press send there to reach us.");
    });

    // header shadow
    window.addEventListener("scroll", () => {
      $(".nav").classList.toggle("scrolled", window.scrollY > 10);
      $("#toTop").hidden = window.scrollY < 600;
    }, { passive: true });
    $("#toTop").addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  }

  // ---------- start ----------
  renderStatic();
  renderListings();
  renderMyRequests();
  watchForReviews();
  bindEvents();

  const shared = new URLSearchParams(location.search).get("stay");
  if (shared) openListing(shared, false);
})();
