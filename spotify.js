(() => {
  "use strict";

  const form = document.getElementById("spotifyForm");
  const input = document.getElementById("spotifyUrl");
  const searchForm = document.getElementById("spotifySearchForm");
  const searchInput = document.getElementById("spotifySearch");
  const entriesNode = document.getElementById("spotifyEntries");
  const status = document.getElementById("spotifyStatus");
  const featuredNode = document.getElementById("spotifyFeatured");
  if (!form || !input || !entriesNode || !status || !featuredNode) return;

  const storageKey = "afrovibe-spotify-links";
  const supportedTypes = new Set(["track", "album", "playlist"]);
  const spotifyId = /^[A-Za-z0-9]{22}$/;
  const featuredLinks = [
    { title: "Ghana Highlife Party", creator: "Spotify", url: "https://open.spotify.com/playlist/37i9dQZF1DXc5TIUNEibWO?utm_source=openai&utm_medium=chatgpt&go=1&nap_web=1&request_id=a50e9505-b4aa-4bb1-b4e6-6b6e3b141064" },
    { title: "Ghana Party", creator: "Spotify", url: "https://open.spotify.com/playlist/37i9dQZF1DX7t977T5F4kQ?utm_source=openai&utm_medium=chatgpt&go=1&nap_web=1&request_id=a50e9505-b4aa-4bb1-b4e6-6b6e3b141064" },
    { title: 'Raanjhan (From "Do Patti")', sourceLabel: 'From your Spotify playlist "5" · Sachet-Parampara, Parampara Tandon, Kausar Munir', url: "https://open.spotify.com/track/4vHRQnzGcKEtqsLH70tAms?utm_source=openai&utm_medium=chatgpt&go=1&nap_web=1&request_id=82a93682-9b54-4cc5-bb19-c181e597201b" },
    { title: "Roz Mala Visrun Me", sourceLabel: 'From your Spotify playlist "5" · Bela Shende, Harshavardhan Wavare', url: "https://open.spotify.com/track/0d30F80EiIm4W55EzIIDYa?utm_source=openai&utm_medium=chatgpt&go=1&nap_web=1&request_id=82a93682-9b54-4cc5-bb19-c181e597201b" },
    { title: "I Guess", sourceLabel: 'From your Spotify playlist "My playlist #1" · KR$NA, Kabu Beats', url: "https://open.spotify.com/track/0OxG3hlJNNzXcSrNVXEu8f?utm_source=openai&utm_medium=chatgpt&go=1&nap_web=1&request_id=3b866b84-67ba-4a28-b784-5a0d6cfb3151" },
    { title: "Victory Anthem", sourceLabel: 'From your Spotify playlist "My playlist #1" · Khushi TDT, Lash curry, Audiocrackerr · Explicit', url: "https://open.spotify.com/track/1UEbsf5kGEIcSMiWexOkrZ?utm_source=openai&utm_medium=chatgpt&go=1&nap_web=1&request_id=3b866b84-67ba-4a28-b784-5a0d6cfb3151" }
  ];

  function parseSpotifyLink(value) {
    const text = value.trim();
    const uri = /^spotify:(track|album|playlist):([A-Za-z0-9]{22})$/.exec(text);
    let type;
    let id;
    if (uri) {
      [, type, id] = uri;
    } else {
      try {
        const url = new URL(text);
        if (url.protocol !== "https:" || url.host !== "open.spotify.com" || url.username || url.password) return null;
        const parts = url.pathname.split("/").filter(Boolean);
        if (/^intl-[a-z]{2,3}$/.test(parts[0])) parts.shift();
        if (parts[0] === "embed") parts.shift();
        if (parts.length !== 2) return null;
        [type, id] = parts;
      } catch {
        return null;
      }
    }

    if (!supportedTypes.has(type) || !spotifyId.test(id)) return null;
    return { type, id, url: "https://open.spotify.com/" + type + "/" + id };
  }

  function readEntries() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (!Array.isArray(saved)) return [];
      return saved.map(item => parseSpotifyLink(item?.url || "")).filter(Boolean);
    } catch (_) {
      return [];
    }
  }

  let entries = readEntries();

  function saveEntries(nextEntries) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextEntries));
      entries = nextEntries;
      return true;
    } catch {
      status.textContent = "Spotify links could not be saved in this browser.";
      return false;
    }
  }

  function addToAfroVibe(url, title) {
    window.dispatchEvent(new CustomEvent("afrovibe:spotify-link-added", { detail: { url, title } }));
  }

  function renderFeatured() {
    featuredNode.replaceChildren();
    featuredLinks.forEach(item => {
      const entry = parseSpotifyLink(item.url);
      if (!entry) return;
      const card = document.createElement("article");
      card.className = "spotify-entry";
      card.dataset.spotifyUrl = entry.url;
      const title = document.createElement("h5");
      title.className = "spotify-entry-title";
      title.textContent = item.title;
      const source = document.createElement("span");
      source.className = "spotify-entry-source";
      source.textContent = item.sourceLabel || ("Curated by " + item.creator);
      const frame = document.createElement("iframe");
      frame.src = "https://open.spotify.com/embed/" + entry.type + "/" + entry.id + "?utm_source=generator";
      frame.title = "Spotify " + entry.type + ": " + item.title;
      frame.height = entry.type === "track" ? "152" : "352";
      frame.loading = "lazy";
      frame.setAttribute("allow", "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture");
      frame.setAttribute("allowfullscreen", "");
      frame.setAttribute("frameborder", "0");
      const link = document.createElement("a");
      link.className = "spotify-open";
      link.href = entry.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Open on Spotify";
      const add = document.createElement("button");
      add.type = "button";
      add.className = "btn small";
      add.textContent = "＋ Add to playlist";
      add.addEventListener("click", () => addToAfroVibe(item.url, item.title));
      const actions = document.createElement("div");
      actions.className = "spotify-entry-actions";
      actions.append(add);
      card.append(title, source, frame, link, actions);
      featuredNode.append(card);
    });
  }

  function renderEntries() {
    entriesNode.replaceChildren();
    entries.forEach(entry => {
      const card = document.createElement("article");
      card.className = "spotify-entry";
      card.dataset.spotifyUrl = entry.url;

      const frame = document.createElement("iframe");
      frame.src = "https://open.spotify.com/embed/" + entry.type + "/" + entry.id + "?utm_source=generator";
      frame.title = "Spotify " + entry.type + " player";
      frame.height = entry.type === "track" ? "152" : "352";
      frame.loading = "lazy";
      frame.setAttribute("allow", "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture");
      frame.setAttribute("allowfullscreen", "");
      frame.setAttribute("frameborder", "0");

      const actions = document.createElement("div");
      actions.className = "spotify-entry-actions";
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "btn small";
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", "Remove Spotify " + entry.type + " link");
      remove.addEventListener("click", () => {
        if (saveEntries(entries.filter(item => item.url !== entry.url))) {
          renderEntries();
          status.textContent = "Spotify link removed from this browser.";
        }
      });

      const add = document.createElement("button");
      add.type = "button";
      add.className = "btn small";
      add.textContent = "＋ Add to playlist";
      add.addEventListener("click", () => addToAfroVibe(entry.url, "Spotify " + entry.type));
      actions.append(add, remove);
      const link = document.createElement("a");
      link.className = "spotify-open";
      link.href = entry.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Open on Spotify";
      card.append(frame, link, actions);
      entriesNode.append(card);
    });
  }

  searchForm?.addEventListener("submit", event => {
    event.preventDefault();
    const query = searchInput.value.trim();
    if (query) {
      window.open("https://open.spotify.com/search/" + encodeURIComponent(query), "_blank", "noopener,noreferrer");
    }
  });

  form.addEventListener("submit", event => {
    event.preventDefault();
    const known = new Set(entries.map(entry => entry.url));
    const added = [];
    const invalid = [];
    let duplicateCount = 0;
    for (const value of input.value.trim().split(/\s+/).filter(Boolean)) {
      const entry = parseSpotifyLink(value);
      if (!entry) {
        invalid.push(value);
      } else if (known.has(entry.url)) {
        duplicateCount++;
      } else {
        known.add(entry.url);
        added.push(entry);
      }
    }

    if (!added.length) {
      status.textContent = duplicateCount && !invalid.length
        ? "These Spotify links are already saved in this browser."
        : "Paste a valid Spotify track, album, or playlist link or URI.";
      return;
    }

    if (!saveEntries([...entries, ...added])) return;
    input.value = invalid.join("\n");
    renderEntries();
    const summary = ["Added " + added.length + " Spotify " + (added.length === 1 ? "item." : "items.")];
    if (duplicateCount) summary.push(duplicateCount + " already saved.");
    if (invalid.length) summary.push(invalid.length + " invalid " + (invalid.length === 1 ? "entry remains above." : "entries remain above."));
    status.textContent = summary.join(" ");
  });

  window.addEventListener("afrovibe:spotify-focus", event => {
    const entry = parseSpotifyLink(event.detail?.url || "");
    if (!entry) return;
    const card = [...document.querySelectorAll("[data-spotify-url]")].find(node => node.dataset.spotifyUrl === entry.url);
    card?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  renderFeatured();
  renderEntries();
})();

