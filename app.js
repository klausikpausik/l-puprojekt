(() => {
  "use strict";
  const BASE = "https://raw.githubusercontent.com/mhellevang/longdarkmap/main/data/";
  const WORLD_IMAGE = "2899955301_preview_GREAT_BEAR_ISLAND_MAP_v12.jpg";
  // Normalized bounds of the printed icon key on each source atlas.
  const LEGEND_CROPS = {
    mystery_lake: [.33,.025,.64,.12], coastal_highway: [.02,.78,.62,.20],
    pleasant_valley: [.02,.87,.56,.11], desolation_point: [.01,.76,.98,.22],
    timberwolf_mountain: [.03,.78,.72,.20], forlorn_muskeg: [.03,.025,.73,.16],
    broken_railroad: [.035,.68,.94,.29], bleak_inlet: [.03,.025,.80,.14],
    blackrock: [.01,.78,.72,.19], ash_canyon: [.015,.79,.80,.19],
    mountain_town: [.03,.82,.79,.16], hushed_river_valley: [.16,.82,.61,.16],
    forsaken_airfield: [.11,.86,.54,.11], sundered_pass: [.12,.87,.57,.11],
    zone_of_contamination: [.16,.84,.68,.15], transfer_pass: [.23,.71,.46,.25],
    winding_river_and_carter_hydro_dam: [.22,.045,.27,.25],
    ravine: [.21,.045,.49,.39], keepers_pass: [.24,.76,.73,.22],
    far_range_branch_line: [.16,.59,.36,.33], crumbling_highway: [.25,.06,.39,.27],
    transition_cave: [.07,.85,.23,.08], langston_mine: [.50,.45,.10,.045],
    connections: [.10,.52,.78,.22]
  };
  const $ = id => document.getElementById(id);
  const el = {
    image: $("map-image"), stage: $("map-stage"), viewport: $("map-viewport"), frame: $("map-frame"), markers: $("map-markers"), ring: $("focus-ring"),
    list: $("sidebar-list"), regionNav: $("region-nav"), search: $("search"), searchResults: $("search-results"), title: $("map-title"),
    count: $("item-count"), countLabel: $("count-label"), crumb: $("crumb-current"), separator: $("crumb-separator"),
    back: $("back-button"), footer: $("map-footer-left"), legend: $("map-legend"), legendPreview: $("map-legend-preview"), legendDialog: $("legend-dialog"), legendLarge: $("map-legend-large"), legendTitle: $("legend-title"), loading: $("loading"), sidebar: $("sidebar"), status: $("data-status"),
    dialog: $("photo-dialog"), photoTitle: $("photo-title"), photoRegion: $("photo-region"), photoImage: $("photo-image"), photoNote: $("photo-note"), photoSource: $("photo-source"), photoKicker: $("photo-kicker"), photoPreview: $("photo-map-preview"), photoMapImage: $("photo-map-image"),
    mapPhoto: $("map-photo-card"), mapPhotoImage: $("map-photo-image"), mapPhotoTitle: $("map-photo-title"), mapPhotoRegion: $("map-photo-region"), mapPhotoSource: $("map-photo-source")
  };
  const state = {
    regions: window.ATLAS_DATA.regions, places: window.ATLAS_DATA.places, boxes: window.ATLAS_DATA.boxes, images: window.ATLAS_DATA.images,
    region: null, place: null, x: 0, y: 0, scale: 1, fit: 1, width: 0, height: 0, dragging: null, imageToken: 0, navigationToken: 0, photoRevealToken: 0
  };
  const regionById = id => state.regions.find(region => region.id === id);
  const placesFor = id => state.places.filter(place => place.region === id);
  const isBunker = place => /^(prepper cache|prepper's abandoned cache|bunker )/i.test(place.name);
  const imageFor = (name, region) => state.images.find(image => image.name === name && (!image.region || image.region === region));
  const isMain = id => !["crumbling_highway", "far_range", "ravine", "winding_river", "keepers_pass", "langston_mine", "transition_cave", "connections"].includes(id);
  const isFar = id => ["forsaken_airfield", "sundered_pass", "zone_of_contamination", "transfer_pass"].includes(id);
  const clean = text => String(text).toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  function renderRegionNav() {
    el.regionNav.replaceChildren();
    const groups = [
      { title: "Suur Karu saar", regions: state.regions.filter(region => isMain(region.id) && !isFar(region.id)) },
      { title: "Kauge territoorium", regions: state.regions.filter(region => isFar(region.id)) },
      { title: "Üleminekualad", regions: state.regions.filter(region => !isMain(region.id) && region.id !== "connections") }
    ];
    groups.forEach(group => {
      const wrapper = document.createElement("div");
      wrapper.className = "region-category";
      const button = document.createElement("button");
      button.type = "button";
      button.className = "region-category-button" + (group.regions.some(region => region.id === state.region?.id) ? " active" : "");
      button.textContent = group.title;
      button.setAttribute("aria-haspopup", "true");
      button.setAttribute("aria-expanded", "false");
      const menu = document.createElement("div");
      menu.className = "region-subnav";
      menu.setAttribute("role", "menu");
      group.regions.forEach(region => {
        const option = document.createElement("button");
        option.type = "button";
        option.className = "region-option" + (state.region?.id === region.id ? " active" : "");
        option.textContent = region.name;
        option.setAttribute("role", "menuitem");
        option.setAttribute("aria-current", state.region?.id === region.id ? "page" : "false");
        option.addEventListener("click", () => {
          if (!state.region) navigateRegion(region.id); else openRegion(region.id);
          closeRegionMenus();
        });
        menu.append(option);
      });
      button.addEventListener("click", () => {
        const opening = !wrapper.classList.contains("is-open");
        closeRegionMenus();
        if (opening) {
          wrapper.classList.add("is-open");
          button.setAttribute("aria-expanded", "true");
        }
      });
      wrapper.append(button, menu);
      el.regionNav.append(wrapper);
    });
  }
  function closeRegionMenus() {
    el.regionNav.querySelectorAll(".region-category.is-open").forEach(item => item.classList.remove("is-open"));
    el.regionNav.querySelectorAll(".region-category-button").forEach(item => item.setAttribute("aria-expanded", "false"));
  }
  function renderSearchResults() {
    const query = clean(el.search.value.trim());
    el.searchResults.replaceChildren();
    el.searchResults.hidden = !query;
    if (!query) return;
    const regions = state.regions.filter(region => clean(region.name).includes(query));
    const places = state.places.filter(place => clean(place.name).includes(query));
    const addResults = (title, items, type) => {
      if (!items.length) return;
      const heading = document.createElement("div");
      heading.className = "search-result-heading";
      heading.textContent = title;
      el.searchResults.append(heading);
      items.forEach(item => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "search-result";
        button.setAttribute("role", "option");
        button.textContent = type === "place" ? `${item.name} · ${regionById(item.region)?.name || "Piirkond"}` : item.name;
        button.addEventListener("click", () => {
          if (type === "place") openPlace(item);
          else if (!state.region) navigateRegion(item.id);
          else openRegion(item.id);
          el.search.value = "";
          el.searchResults.hidden = true;
          renderList();
        });
        el.searchResults.append(button);
      });
    };
    addResults("PIIRKONNAD", regions, "region");
    addResults("KOHAD", places, "place");
    if (!regions.length && !places.length) {
      const empty = document.createElement("div");
      empty.className = "search-result-empty";
      empty.textContent = "Sobivaid piirkondi ega kohti ei leitud.";
      el.searchResults.append(empty);
    }
  }
  const addGroup = (title, items, type) => {
    if (!items.length) return;
    const header = document.createElement("div");
    header.className = "group-label";
    header.innerHTML = `<span>${title}</span><span>${items.length}</span>`;
    el.list.append(header);
    const orderedItems = type === "place" ? [...items].sort((a, b) => {
      const aHasPhoto = imageFor(a.name, a.region)?.kind !== "map" && !!imageFor(a.name, a.region);
      const bHasPhoto = imageFor(b.name, b.region)?.kind !== "map" && !!imageFor(b.name, b.region);
      return Number(aHasPhoto) - Number(bHasPhoto) || a.name.localeCompare(b.name, "et");
    }) : items;
    orderedItems.forEach(item => {
      const row = document.createElement("button");
      row.className = type === "place" ? "place-row" : "region-row";
      if (type === "region" && state.region?.id === item.id || type === "place" && state.place === item.name && state.region?.id === item.region) row.classList.add("active");
      const dot = document.createElement("span"); dot.className = "row-dot";
      const name = document.createElement("span"); name.textContent = item.name;
      row.append(dot, name);
      if (type === "region") { const count = document.createElement("small"); count.textContent = placesFor(item.id).length || ""; row.append(count); }
      if (type === "place") {
        const badge = document.createElement("small");
        badge.className = "photo-badge";
        const image = imageFor(item.name, item.region);
        const icon = document.createElement("img");
        icon.src = image && image.kind !== "map" ? "place-images/image-plus-icon.svg" : "place-images/map-icon.svg";
        icon.alt = "";
        badge.setAttribute("aria-label", image && image.kind !== "map" ? "Kohast on pilt" : "Kohal on kaardiikoon");
        badge.append(icon);
        row.append(badge);
      }
      row.addEventListener("click", () => { if (type === "place") openPlace(item); else if (!state.region) navigateRegion(item.id); else openRegion(item.id); closeMenu(); });
      el.list.append(row);
    });
  };
  function renderList() {
    el.list.replaceChildren();
    const q = clean(el.search.value.trim());
    if (q) {
      const regions = state.regions.filter(r => clean(r.name).includes(q));
      const places = state.places.filter(p => clean(p.name).includes(q));
      addGroup("PIIRKONNAD", regions, "region");
      addGroup("PUNKRID", places.filter(isBunker), "place");
      addGroup("KOHAD", places.filter(p => !isBunker(p)), "place");
      if (!regions.length && !places.length) { const empty = document.createElement("div"); empty.className = "empty-results"; empty.textContent = "Selle nimega piirkonda või kohta ei leitud."; el.list.append(empty); }
      return;
    }
    if (state.region && state.region.id !== "connections") {
      const localPlaces = placesFor(state.region.id);
      addGroup("PUNKRID", localPlaces.filter(isBunker), "place");
      addGroup("SELLE PIIRKONNA KOHAD", localPlaces.filter(p => !isBunker(p)), "place");
      const back = document.createElement("button"); back.className = "region-row"; back.textContent = "← Kõik piirkonnad"; back.addEventListener("click", () => openWorld()); el.list.prepend(back);
      return;
    }
    addGroup("ÜLEMINEKUALAD", state.regions.filter(r => !isMain(r.id) && r.id !== "connections"), "region");
    addGroup("PUNKRID", state.places.filter(isBunker), "place");
    addGroup("LISAVAATED", state.regions.filter(r => r.id === "connections"), "region");
  }
  function renderMarkers() {
    el.markers.replaceChildren();
    if (state.region) {
      const boxes = state.boxes[state.region.id] || {};
      placesFor(state.region.id).forEach(place => {
        const box = boxes[place.name];
        if (!box) return;
        const pin = document.createElement("button");
        pin.className = "place-marker" + (isBunker(place) ? " bunker-marker" : "");
        pin.style.left = `${(box[0] + box[2]) * 50}%`;
        pin.style.top = `${(box[1] + box[3]) * 50}%`;
        pin.title = place.name;
        pin.setAttribute("aria-label", `Suurenda kohta ${place.name}`);
        pin.addEventListener("click", event => { event.stopPropagation(); selectPlace(place.name); });
        el.markers.append(pin);
      });
      updateMarkerScale();
      return;
    }
    state.regions.filter(r => Array.isArray(r.pos) && r.id !== "connections").forEach(region => {
      const button = document.createElement("button");
      button.className = "marker" + (isMain(region.id) ? "" : " minor");
      button.style.left = `${region.pos[0]}%`;
      button.style.top = `${region.pos[1]}%`;
      button.dataset.region = region.id;
      button.textContent = region.name;
      button.title = `${region.name} – ava detailkaart`;
      button.setAttribute("aria-label", `Ava ${region.name} detailkaart`);
      button.addEventListener("click", event => { event.stopPropagation(); navigateRegion(region.id); });
      el.markers.append(button);
    });
    updateMarkerScale();
  }
  function updateMarkerScale() { el.markers.style.setProperty("--inv-scale", String(1 / state.scale)); }
  function dimensions() { return { w: el.viewport.clientWidth, h: el.viewport.clientHeight }; }
  function positionMapPhoto() {
    if (el.mapPhoto.hidden || !state.region || !state.place) return;
    const box = state.boxes[state.region.id]?.[state.place];
    if (!box) return;
    const {w,h} = dimensions();
    const px = state.x + (box[0] + box[2]) / 2 * state.width * state.scale;
    const py = state.y + (box[1] + box[3]) / 2 * state.height * state.scale;
    el.mapPhoto.style.visibility = px < 0 || px > w || py < 0 || py > h ? "hidden" : "visible";
    const cardWidth = el.mapPhoto.offsetWidth, cardHeight = el.mapPhoto.offsetHeight;
    const gap = 18;
    const left = px + gap + cardWidth <= w - 8 ? px + gap : Math.max(8, px - gap - cardWidth);
    el.mapPhoto.style.left = `${Math.max(8, Math.min(w - cardWidth - 8, left))}px`;
    el.mapPhoto.style.top = `${Math.max(8, Math.min(h - cardHeight - 8, py - cardHeight / 2))}px`;
  }
  function hideMapPhoto() { ++state.photoRevealToken; el.mapPhoto.hidden = true; }
  function afterFocusAnimation(callback) {
    const token = ++state.photoRevealToken;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { callback(); return; }
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      el.stage.removeEventListener("transitionend", onTransitionEnd);
      clearTimeout(fallback);
      if (token === state.photoRevealToken) callback();
    };
    const onTransitionEnd = event => {
      if (event.target === el.stage && event.propertyName === "transform") finish();
    };
    el.stage.addEventListener("transitionend", onTransitionEnd);
    const fallback = setTimeout(finish, 650);
  }
  function showMapPhoto(name) {
    const photo = imageFor(name, state.region.id);
    el.mapPhotoTitle.textContent = name;
    el.mapPhotoRegion.textContent = photo?.kind === "map" ? "Koha kaart" : photo ? state.region.name : `${state.region.name} · piirkonnakaart`;
    el.mapPhotoImage.src = photo?.path || "place-images/summit.jpg";
    el.mapPhotoImage.alt = photo ? `${name} – pilt mängust The Long Dark` : `${name} asukoha piirkonnakaart`;
    el.mapPhotoSource.href = photo?.source || "https://thelongdark.fandom.com/wiki/Summit";
    el.mapPhoto.hidden = false;
    positionMapPhoto();
    el.mapPhotoImage.onload = positionMapPhoto;
  }
  function clampView() {
    const {w,h} = dimensions();
    const sw = state.width * state.scale, sh = state.height * state.scale;
    const panX = Math.min(90, w * .12), panY = Math.min(90, h * .12);
    const centerX = (w - sw) / 2, centerY = (h - sh) / 2;
    state.x = sw <= w ? Math.max(centerX - panX, Math.min(centerX + panX, state.x)) : Math.max(w - sw, Math.min(0, state.x));
    state.y = sh <= h ? Math.max(centerY - panY, Math.min(centerY + panY, state.y)) : Math.max(h - sh, Math.min(0, state.y));
  }
  function applyView(animated = false) {
    clampView();
    el.stage.style.transition = animated && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "transform 560ms cubic-bezier(.22,.75,.22,1), opacity 240ms ease" : "opacity 240ms ease";
    el.stage.style.transform = `translate(${state.x}px, ${state.y}px) scale(${state.scale})`;
    updateMarkerScale();
    positionMapPhoto();
  }
  function fit() {
    if (!state.width || !state.height) return;
    const {w,h} = dimensions();
    state.fit = Math.min(w / state.width, h / state.height);
    state.scale = state.fit;
    state.x = (w - state.width * state.scale) / 2;
    state.y = (h - state.height * state.scale) / 2;
    applyView();
  }
  function zoom(factor, clientX, clientY) {
    if (el.mapPhoto.hidden) ++state.photoRevealToken;
    const rect = el.viewport.getBoundingClientRect();
    const px = clientX - rect.left, py = clientY - rect.top;
    const beforeX = (px - state.x) / state.scale, beforeY = (py - state.y) / state.scale;
    state.scale = Math.max(state.fit, Math.min(state.fit * 9, state.scale * factor));
    state.x = px - beforeX * state.scale; state.y = py - beforeY * state.scale;
    applyView();
  }
  function focusBox(box) {
    if (!box || !state.width) { fit(); return; }
    const [x1,y1,x2,y2] = box;
    const cx = (x1 + x2) / 2 * state.width, cy = (y1 + y2) / 2 * state.height;
    const {w,h} = dimensions();
    state.scale = Math.min(state.fit * 7, Math.max(state.fit * 3.5, Math.min(w / (state.width * Math.max(.18,x2-x1)), h / (state.height * Math.max(.18,y2-y1)))));
    state.x = w / 2 - cx * state.scale; state.y = h / 2 - cy * state.scale;
    const pad = 12;
    el.ring.hidden = false;
    el.ring.style.left = `${x1 * state.width - pad}px`; el.ring.style.top = `${y1 * state.height - pad}px`;
    el.ring.style.width = `${(x2-x1) * state.width + pad*2}px`; el.ring.style.height = `${(y2-y1) * state.height + pad*2}px`;
    applyView(true);
  }
  function setImage(src, alt, afterLoad) {
    const token = ++state.imageToken;
    let handled = false;
    el.legend.hidden = true;
    if (el.legendDialog.open) el.legendDialog.close();
    el.loading.textContent = "Laadin kaarti…";
    el.loading.hidden = false;
    el.ring.hidden = true;
    el.image.onload = () => {
      if (token !== state.imageToken || handled) return;
      handled = true;
      state.width = el.image.naturalWidth; state.height = el.image.naturalHeight;
      el.stage.style.width = `${state.width}px`; el.stage.style.height = `${state.height}px`;
      el.loading.hidden = true;
      renderLegend(src, alt);
      fit(); renderMarkers();
      afterLoad?.();
    };
    el.image.onerror = () => {
      if (token !== state.imageToken || handled) return;
      el.loading.textContent = "Kaardipilti ei õnnestunud laadida.";
      el.loading.hidden = false;
      el.frame.classList.remove("is-transitioning");
      el.stage.style.opacity = "1";
    };
    el.image.alt = alt;
    el.image.src = src;
    if (el.image.complete && el.image.naturalWidth) el.image.onload();
  }
  function renderLegend(src, alt) {
    const key = src.split("/").pop().replace(/\.[^.]+$/, "");
    const crop = state.region && LEGEND_CROPS[key];
    if (!crop) { el.legend.hidden = true; return; }
    const [x,y,w,h] = crop;
    const sx = Math.round(x * state.width), sy = Math.round(y * state.height);
    const sw = Math.round(w * state.width), sh = Math.round(h * state.height);
    for (const svg of [el.legendPreview, el.legendLarge]) {
      svg.setAttribute("viewBox", `${sx} ${sy} ${sw} ${sh}`);
      svg.style.aspectRatio = `${sw} / ${sh}`;
      const image = svg.querySelector("image");
      image.setAttribute("href", src);
      image.setAttribute("width", state.width);
      image.setAttribute("height", state.height);
    }
    el.legend.setAttribute("aria-label", `Ava ${alt} ikoonide selgitused suurelt`);
    el.legendTitle.textContent = `${state.region.name} · ikoonide selgitused`;
    el.legend.hidden = false;
  }
  function syncHash() {
    const route = state.region ? `#${state.region.id}${state.place ? "/" + encodeURIComponent(state.place) : ""}` : "#world";
    if (location.hash !== route) history.replaceState(null, "", route);
  }
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  async function navigateRegion(id) {
    const region = regionById(id);
    if (!region) return;
    if (state.region || !Array.isArray(region.pos) || !state.width || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      openRegion(id);
      return;
    }
    const token = ++state.navigationToken;
    const preloaded = new Promise(resolve => {
      const image = new Image();
      image.onload = resolve;
      image.onerror = resolve;
      image.src = region.maps[0];
      if (image.complete) resolve();
    });
    el.frame.classList.add("is-transitioning");
    el.markers.querySelector(`[data-region="${id}"]`)?.classList.add("is-entering");
    const {w,h} = dimensions();
    state.scale = Math.min(state.fit * 9, Math.max(state.scale * 1.65, state.fit * 2.8));
    state.x = w / 2 - region.pos[0] / 100 * state.width * state.scale;
    state.y = h / 2 - region.pos[1] / 100 * state.height * state.scale;
    applyView(true);
    await Promise.all([pause(560), Promise.race([preloaded, pause(2000)])]);
    if (token !== state.navigationToken) return;
    el.stage.style.opacity = "0";
    await pause(240);
    if (token !== state.navigationToken) return;
    openRegion(id, null, true, () => {
      requestAnimationFrame(() => { el.stage.style.opacity = "1"; });
      setTimeout(() => el.frame.classList.remove("is-transitioning"), 280);
    });
  }
  function openWorld(writeHash = true) {
    ++state.navigationToken;
    hideMapPhoto();
    el.frame.classList.remove("is-transitioning");
    el.stage.style.opacity = "1";
    state.region = null; state.place = null; el.search.value = "";
    el.title.textContent = "Maailmakaart parandatud proportsioonidega";
    el.count.textContent = state.regions.filter(r => r.id !== "connections").length; el.countLabel.textContent = "PIIRKONDA";
    el.crumb.textContent = ""; el.separator.hidden = true; el.back.hidden = true;
    el.footer.textContent = "Vali piirkond kaardilt või vasakult nimekirjast.";
    renderRegionNav(); renderList(); renderSearchResults(); setImage(WORLD_IMAGE, "The Long Darki maailmakaart");
    if (writeHash) syncHash();
  }
  function openRegion(id, selectedPlace = null, writeHash = true, onReady = null) {
    const region = regionById(id); if (!region) return openWorld(writeHash);
    ++state.navigationToken;
    hideMapPhoto();
    if (!onReady) { el.frame.classList.remove("is-transitioning"); el.stage.style.opacity = "1"; }
    state.region = region; state.place = selectedPlace;
    const count = placesFor(id).length;
    el.search.value = "";
    el.title.textContent = region.name;
    el.count.textContent = count; el.countLabel.textContent = "KOHTA";
    el.crumb.textContent = region.name.toLocaleUpperCase(); el.separator.hidden = false; el.back.hidden = false;
    el.footer.textContent = count ? `${count} kohta selles piirkonnas · loendi nimed avavad täpse asukoha.` : "Selle vaate kohta pole veel kohanimekirja.";
    renderRegionNav(); renderList(); renderSearchResults();
    setImage(region.maps[0], `${region.name} detailkaart`, () => {
      if (selectedPlace) {
        const box = state.boxes[id]?.[selectedPlace];
        if (box) focusBox(box);
        else el.footer.textContent = `Koha „${selectedPlace}” täpne asukoht ei ole andmestikus märgitud.`;
        if (box) afterFocusAnimation(() => showPhoto(selectedPlace));
        else showPhoto(selectedPlace);
      }
      onReady?.();
    });
    if (writeHash) syncHash();
  }
  function selectPlace(name, inlinePhoto = false) {
    if (!state.region) return;
    hideMapPhoto();
    state.place = name;
    const box = state.boxes[state.region.id]?.[name];
    if (box) focusBox(box);
    else { el.ring.hidden = true; fit(); el.footer.textContent = `Koha „${name}” täpne asukoht ei ole andmestikus märgitud.`; }
    renderList(); syncHash();
    const revealPhoto = () => inlinePhoto ? showMapPhoto(name) : showPhoto(name);
    if (box) afterFocusAnimation(revealPhoto);
    else revealPhoto();
  }
  function showPhoto(name) {
    const photo = imageFor(name, state.region?.id);
    el.photoTitle.textContent = name;
    el.photoRegion.textContent = state.region?.name || "The Long Dark";
    el.photoImage.hidden = false;
    el.photoPreview.hidden = true;
    if (photo) {
      el.photoImage.src = photo.path;
      el.photoImage.alt = `${name} – pilt mängust The Long Dark`;
      el.photoKicker.textContent = photo.kind === "map" ? "KOHA ERIKAART" : photo.generic ? "PUNKRI TÜÜPPILT" : "ASUKOHA PILT";
      el.photoNote.textContent = photo.kind === "map" ? "Selle koha eraldi fotot ei leitud. Näidatud on koha erikaart." : photo.generic ? "See on Prepper Cache’i üldpilt. Selle piirkonna punkri eraldi fotot allikas ei avalda." : "Pilt näitab valitud kohta mängus.";
      el.photoSource.href = photo.source;
      el.photoSource.textContent = "Vaata pildi allikat ↗";
    } else {
      el.photoImage.src = "place-images/summit.jpg";
      el.photoImage.alt = "The Long Darki maastikuvaade";
      el.photoKicker.textContent = "PIIRKONNA PILT";
      el.photoNote.textContent = "Selle koha eraldi fotot ei leitud. Näidatud on The Long Darki maastikuvaade.";
      el.photoSource.href = "https://thelongdark.fandom.com/wiki/Summit";
      el.photoSource.textContent = "Vaata pildi allikat ↗";
    }
    if (!el.dialog.open) el.dialog.showModal();
  }
  function positionMapPreview(box) {
    const img = el.photoMapImage;
    const width = el.photoPreview.clientWidth, height = el.photoPreview.clientHeight;
    if (!width || !height || !img.naturalWidth) return;
    const imageWidth = img.naturalWidth, imageHeight = img.naturalHeight;
    const fitScale = Math.min(width / imageWidth, height / imageHeight);
    const scale = fitScale * (box ? 3.8 : 1);
    const cx = box ? (box[0] + box[2]) / 2 * imageWidth : imageWidth / 2;
    const cy = box ? (box[1] + box[3]) / 2 * imageHeight : imageHeight / 2;
    let x = width / 2 - cx * scale, y = height / 2 - cy * scale;
    const scaledWidth = imageWidth * scale, scaledHeight = imageHeight * scale;
    x = scaledWidth <= width ? (width - scaledWidth) / 2 : Math.max(width - scaledWidth, Math.min(0, x));
    y = scaledHeight <= height ? (height - scaledHeight) / 2 : Math.max(height - scaledHeight, Math.min(0, y));
    img.style.width = `${imageWidth}px`;
    img.style.height = `${imageHeight}px`;
    img.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    if (box) {
      el.photoPreview.style.setProperty("--target-x", `${x + cx * scale}px`);
      el.photoPreview.style.setProperty("--target-y", `${y + cy * scale}px`);
      el.photoPreview.classList.add("has-target");
    }
  }
  function openPlace(place) { if (state.region?.id === place.region && state.width) selectPlace(place.name); else openRegion(place.region, place.name); }
  function closeMenu() { el.sidebar.classList.remove("open"); }
  function routeFromHash() {
    const route = decodeURIComponent(location.hash.slice(1));
    if (!route || route === "world") return openWorld(false);
    const slash = route.indexOf("/");
    const id = slash < 0 ? route : route.slice(0, slash);
    const place = slash < 0 ? null : route.slice(slash + 1);
    openRegion(id, place, false);
  }
  async function refreshFromApi() {
    try {
      const files = ["regions.json", "places_index.json", "place_boxes.json"];
      const responses = await Promise.all(files.map(name => fetch(BASE + name, {cache:"no-store"})));
      if (responses.some(response => !response.ok)) return;
      const [regions,places,boxes] = await Promise.all(responses.map(response => response.json()));
      if (!Array.isArray(regions) || !Array.isArray(places) || !boxes) return;
      state.regions = regions; state.places = places; state.boxes = boxes;
      el.status.textContent = "Andmed uuendatud API kaudu";
      const current = state.region?.id;
      if (current) state.region = regionById(current) || state.region;
      renderList();
      if (!el.frame.classList.contains("is-transitioning")) renderMarkers();
      el.count.textContent = current ? placesFor(current).length : regions.filter(r => isMain(r.id)).length;
    } catch { el.status.textContent = "Kohalikud kaardiandmed"; }
  }
  el.search.addEventListener("input", () => { renderList(); renderSearchResults(); });
  el.search.addEventListener("focus", renderSearchResults);
  el.search.addEventListener("keydown", event => { if (event.key === "Enter") el.searchResults.querySelector(".search-result")?.click(); if (event.key === "Escape") el.searchResults.hidden = true; });
  document.addEventListener("pointerdown", event => { if (!el.regionNav.contains(event.target)) { closeRegionMenus(); if (el.regionNav.contains(document.activeElement)) document.activeElement.blur(); } });
  document.addEventListener("keydown", event => {
    if (el.dialog.open) return;
    if (event.key === "/" && document.activeElement !== el.search) { event.preventDefault(); el.search.focus(); }
    if (event.key === "Escape") { if (el.regionNav.querySelector(".region-category.is-open")) { closeRegionMenus(); if (el.regionNav.contains(document.activeElement)) document.activeElement.blur(); return; } closeMenu(); if (!el.mapPhoto.hidden) hideMapPhoto(); else if (document.activeElement === el.search) { el.search.value = ""; el.search.blur(); renderList(); } else if (state.region) openWorld(); }
  });
  $("home-link").addEventListener("click", () => openWorld());
  el.back.addEventListener("click", () => openWorld());
  $("menu-button").addEventListener("click", () => el.sidebar.classList.add("open"));
  $("mobile-close").addEventListener("click", closeMenu);
  $("photo-close").addEventListener("click", () => el.dialog.close());
  el.legend.addEventListener("click", () => el.legendDialog.showModal());
  $("legend-close").addEventListener("click", () => el.legendDialog.close());
  el.legendDialog.addEventListener("click", event => { if (event.target === el.legendDialog) el.legendDialog.close(); });
  $("map-photo-close").addEventListener("click", hideMapPhoto);
  el.dialog.addEventListener("click", event => { if (event.target === el.dialog) el.dialog.close(); });
  $("zoom-fit").addEventListener("click", () => { hideMapPhoto(); el.ring.hidden = true; state.place = null; if (state.region) { renderList(); syncHash(); } fit(); });
  $("zoom-in").addEventListener("click", () => { const r = el.viewport.getBoundingClientRect(); zoom(1.4, r.left+r.width/2, r.top+r.height/2); });
  $("zoom-out").addEventListener("click", () => { const r = el.viewport.getBoundingClientRect(); zoom(1/1.4, r.left+r.width/2, r.top+r.height/2); });
  el.viewport.addEventListener("wheel", event => { event.preventDefault(); zoom(event.deltaY < 0 ? 1.18 : 1/1.18, event.clientX, event.clientY); }, {passive:false});
  el.viewport.addEventListener("click", event => { if (!event.target.closest(".place-marker")) hideMapPhoto(); });
  el.viewport.addEventListener("pointerdown", event => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (state.dragging || event.target.closest(".marker,.place-marker")) return;
    event.preventDefault();
    if (el.mapPhoto.hidden) ++state.photoRevealToken;
    state.dragging = {pointerId:event.pointerId,x:event.clientX,y:event.clientY,startX:state.x,startY:state.y};
    el.viewport.setPointerCapture(event.pointerId);
    el.viewport.classList.add("dragging");
  });
  el.viewport.addEventListener("pointermove", event => {
    if (!state.dragging || state.dragging.pointerId !== event.pointerId) return;
    if (event.pointerType === "mouse" && !(event.buttons & 1)) { endDrag(event); return; }
    state.x = state.dragging.startX + event.clientX - state.dragging.x;
    state.y = state.dragging.startY + event.clientY - state.dragging.y;
    applyView();
  });
  const endDrag = event => {
    if (!state.dragging || state.dragging.pointerId !== event.pointerId) return;
    state.dragging = null;
    el.viewport.classList.remove("dragging");
    if (el.viewport.hasPointerCapture(event.pointerId)) el.viewport.releasePointerCapture(event.pointerId);
  };
  el.viewport.addEventListener("pointerup", endDrag);
  el.viewport.addEventListener("pointercancel", endDrag);
  el.viewport.addEventListener("lostpointercapture", endDrag);
  window.addEventListener("resize", () => {
    if (state.place && state.boxes[state.region?.id]?.[state.place]) focusBox(state.boxes[state.region.id][state.place]); else fit();
    if (el.dialog.open && !el.photoPreview.hidden) positionMapPreview(state.boxes[state.region?.id]?.[state.place]);
  });
  window.addEventListener("hashchange", routeFromHash);
  routeFromHash(); refreshFromApi();
})();
