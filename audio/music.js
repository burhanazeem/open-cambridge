// One player per view. Resolve assets against this script even inside a subdirectory.
(() => {
  const base = new URL(".", document.currentScript.src);
  const titles = {
    brattle: "Brattle Street Stroll",
    pond: "First Light at Fresh Pond",
    central: "Central After Rain",
    porter: "Pedal to Porter",
    trolley: "The 1916 Streetcar",
    river: "Memorial Drive West",
    kendall: "Longfellow to Kendall",
  };
  const mixes = {
    walk: ["brattle", "pond", "porter", "central", "trolley"],
    city: ["central", "porter", "brattle", "pond", "trolley"],
    history: ["trolley", "brattle", "pond", "central"],
    ride: ["porter", "river", "brattle", "kendall"],
    race: ["river", "kendall", "porter"],
    morning: ["pond", "brattle", "porter", "trolley", "central"],
    evening: ["central", "pond", "brattle", "trolley"],
  };
  const settingsKey = "open-cambridge.music.v1";
  const fade = 2.5;

  // Use the audio clock for the playhead. Suspending it also pauses fades and
  // keeps the current position when the tab or an embedded game takes over.
  class Score {
    constructor(change) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 32000 });
      this.master = this.ctx.createGain();
      this.master.gain.value = 0;
      this.master.connect(this.ctx.destination);
      this.change = change;
      this.ctx.onstatechange = change;
    }
    volume(value) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setTargetAtTime(value, this.ctx.currentTime, 0.035);
    }
    play(value) {
      clearTimeout(this.sleep);
      this.volume(value);
      if (this.ctx.state !== "running") this.ctx.resume().catch(this.change);
      if (!this.active) {
        this.active = true;
        this.tick();
      }
    }
    pause(immediate) {
      this.active = false;
      clearTimeout(this.timer);
      clearTimeout(this.sleep);
      this.volume(0);
      const suspend = () => this.ctx.suspend().catch(() => {});
      if (immediate) suspend();
      else this.sleep = setTimeout(suspend, 160);
    }
    position() {
      if (!this.current) return 0;
      return (this.ctx.currentTime - this.current.start) % this.current.source.buffer.duration;
    }
    // Only decode the next piece near the end of this one. A bad file can
    // be skipped, and a stalled connection leaves the current piece looping.
    async load(queue, offset = 0, upcoming = false) {
      this.request?.abort();
      this.next = null;
      this.loading = true;
      this.change();
      for (const id of queue) {
        const request = this.request = new AbortController();
        const timeout = setTimeout(() => request.abort(), 12000);
        try {
          const res = await fetch(new URL(id + ".mp3", base), {signal: request.signal});
          if (!res.ok) throw Error("Track unavailable");
          const buffer = await this.ctx.decodeAudioData(await res.arrayBuffer());
          if (request !== this.request) return;
          this.loading = false;
          this.next = { id, buffer, offset };
          if (!upcoming || !this.current) this.transition(1.1);
          else this.tick();
          return;
        } catch {
          if (request !== this.request) return;
          offset = 0;
        } finally {
          clearTimeout(timeout);
        }
      }
      this.loading = false;
      if (this.current) this.next = {id: this.current.id, buffer: this.current.source.buffer, offset: 0};
      else this.failed = true;
      this.change();
      this.tick();
    }
    transition(seconds) {
      const {id, buffer, offset} = this.next;
      this.next = null;
      const now = this.ctx.currentTime, old = this.current;
      if (old) {
        const level = old.gain.gain;
        const value = level.value;
        level.cancelScheduledValues(now);
        level.setValueAtTime(value, now);
        level.linearRampToValueAtTime(0, now + seconds);
        old.source.stop(now + seconds);
      }
      const source = this.ctx.createBufferSource(), gain = this.ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      source.connect(gain).connect(this.master);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(1, now + seconds);
      const startAt = offset >= 0 && offset < buffer.duration - fade ? offset : 0;
      source.start(now, startAt);
      this.current = {id, source, gain, list: this.list, start: now - startAt};
      this.change();
      this.tick();
    }
    tick() {
      clearTimeout(this.timer);
      if (!this.active || !this.current) return;
      const remaining = this.current.source.buffer.duration - this.position();
      if (remaining <= fade && this.next) {
        this.transition(Math.max(0.05, remaining - 0.04));
        return;
      }
      if (remaining <= 18 && !this.loading && !this.next) {
        this.load(this.after(this.current.id), 0, true);
      }
      const delay = remaining > 18 ? remaining - 18 : Math.max(0.1, remaining - fade);
      this.timer = setTimeout(() => this.tick(), delay * 1000);
    }
    after(id) {
      const n = this.list.indexOf(id) + 1;
      return this.list.slice(n).concat(this.list.slice(0, n));
    }
    select(list, id, offset = 0) {
      this.failed = false;
      this.list = list;
      this.load([id, ...list.filter(item => item !== id)], offset);
    }
  }

  class Music extends HTMLElement {
    static observedAttributes = ["mix", "paused"];
    get mix() { return this.getAttribute("mix"); }
    get list() { return mixes[this.mix] || mixes.walk; }
    get paused() { return document.hidden || this.hasAttribute("paused"); }
    connectedCallback() {
      if (this.shadowRoot) return;
      const ui = this.attachShadow({ mode: "open" });
      ui.innerHTML = `
        <style>
          :host{display:inline-flex;vertical-align:middle;pointer-events:auto;flex:none;line-height:1}
          *{box-sizing:border-box}
          button,input,select{font:inherit;cursor:pointer;touch-action:manipulation;color:inherit}
          button{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:36px;border:0;
            padding:0 12px;font:600 14px system-ui,sans-serif;border-radius:20px;background:#e2ebe5;color:#164d4b}
          button:hover{filter:brightness(.94)}
          button:focus-visible,select:focus-visible,input:focus-visible{outline:3px solid #da8439;outline-offset:2px}
          #note{min-width:36px;background:#fff9ed;color:#184d51;box-shadow:0 2px 9px #0a29352b,inset 0 0 0 1px #12344920}
          :host([dark]) #note{background:#102429dd;color:#fff9ed;box-shadow:inset 0 0 0 1px #fff3}
          :host(:not([label])) #note,#next{width:36px;padding:0}
          :host(:not([label])) #note span,#note:not(.off) .slash{display:none}
          #note.playing{color:#fff9ed;background:#176e70}
          :host([dark]) #note.playing{background:#ffdb78;color:#152e39}
          svg{width:19px;height:19px;flex:none}
          #panel{position:fixed;inset:auto;margin:0;width:min(282px,calc(100vw - 20px));max-height:calc(100dvh - 20px);
            font:500 14px/1.4 system-ui,sans-serif;text-align:left;letter-spacing:normal;text-transform:none;
            background:#fffaf0;color:#193549;border:1px solid #173a4829;border-radius:16px;
            box-shadow:0 12px 42px #051c3333;padding:15px 16px;overflow:auto;color-scheme:light;pointer-events:auto}
          .row,label{display:flex;align-items:center;justify-content:space-between;gap:8px}
          #state{font-size:12px;color:#36595d}
          #toggle{background:#176e70;color:white}
          #toggle.off{background:#dfe9e5;color:#183950}
          #track{min-width:0;width:100%;font-weight:650;background:transparent;border:none;font-size:15px;
            padding:7px 0;margin-left:-3px}
          .song{margin:11px 0 8px;padding:8px 0;border-block:1px solid #213b4926}
          #volume{flex:1;min-width:0;height:30px;accent-color:#176e70;margin:0}
          output{width:39px;text-align:right;font-variant-numeric:tabular-nums}
          @media print{:host,#panel{display:none!important}}
        </style>
        <button type="button" id="note" popovertarget="panel" aria-label="Music" title="Music">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <ellipse cx="5.5" cy="18.2" rx="3.8" ry="3.1"/><ellipse cx="17" cy="15.5" rx="3.8" ry="3.1"/>
            <path d="M7.2 18V5.7L20.8 2v13.5h-2.1V6.3L9.3 8.9V18Z"/>
            <path class="slash" d="M2 3l19 19" stroke="currentColor" stroke-width="2.5"/>
          </svg><span>Music</span>
        </button>
        <div id="panel" popover role="group" aria-label="Cambridge music">
          <div class="row"><span id="state" role="status"></span><button id="toggle" type="button"></button></div>
          <div class="row song"><select id="track" aria-label="Choose music"></select>
            <button id="next" type="button" aria-label="Next track" title="Next track">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 4v16l11-8zm12 0h2v16h-2z"/></svg>
            </button>
          </div>
          <label>Volume <input id="volume" type="range" min="0" max="100"><output></output></label>
        </div>`;
      const find = id => ui.getElementById(id);
      this.note = find("note");
      this.panel = find("panel");
      this.volume = find("volume");
      this.track = find("track");
      this.toggle = find("toggle");
      this.status = find("state");
      for (const id in titles) this.track.add(new Option(titles[id], id));
      this.preferences();
      this.pick();
      this.render();
      this.note.onclick = () => this.begin();
      this.panel.addEventListener("beforetoggle", event => {
        if (event.newState === "open") requestAnimationFrame(() => this.position());
      });
      window.addEventListener("resize", () => this.position());
      window.addEventListener("scroll", () => this.position(), {passive: true, capture: true});
      // A focused slider or track picker must not steer the car, skip a clip
      // or scroll through the map. Let keyup through to release held controls.
      ui.addEventListener("keydown", event => {
        if (event.target !== this.note || ["Space", "Enter", "Escape"].includes(event.code)) event.stopPropagation();
      });
      this.toggle.onclick = () => {
        if (this.score?.failed) {
          this.score.select(this.list, this.choice);
        } else {
          this.muted = !this.muted;
          this.save();
        }
        this.begin();
      };
      this.volume.oninput = () => {
        this.muted = Number(this.volume.value) === 0;
        if (!this.muted) this.level = Number(this.volume.value);
        this.save();
        this.begin();
      };
      this.track.onchange = () => this.choose(this.track.value);
      find("next").onclick = () => {
        const index = this.list.indexOf(this.choice);
        this.choose(this.list[(index + 1) % this.list.length]);
      };
      if (!this.hasAttribute("manual")) {
        const gesture = event => {
          if (!event.isTrusted || event.metaKey || event.altKey || event.ctrlKey ||
              event.target.closest?.("oc-music, a, input, textarea, select, [contenteditable]")) return;
          if (event.type === "pointerup" && event.target.tagName !== "CANVAS") return;
          if (event.type === "keydown" && !/^(Arrow|Key[WASD]|Enter|Space)/.test(event.code)) return;
          if (!this.started || (!this.muted && this.score?.ctx.state === "suspended")) this.begin();
        };
        window.addEventListener("click", gesture);
        window.addEventListener("pointerup", gesture);
        window.addEventListener("keydown", gesture);
      }
      if (this.hasAttribute("early")) setTimeout(() => this.prepare());
      window.addEventListener("storage", event => {
        if (event.key !== settingsKey) return;
        this.preferences();
        this.sync();
      });
      document.addEventListener("visibilitychange", () => this.sync());
      window.addEventListener("pagehide", () => {
        this.remember();
        this.score?.pause(true);
      });
      window.addEventListener("pageshow", event => { if (event.persisted) this.sync(); });
    }
    position() {
      if (!this.panel.matches(":popover-open")) return;
      const rect = this.note.getBoundingClientRect();
      const {offsetWidth: w, offsetHeight: h} = this.panel;
      const top = rect.bottom + 8 + h <= innerHeight - 10 ? rect.bottom + 8 : rect.top - h - 8;
      this.panel.style.top = Math.max(10, top) + "px";
      this.panel.style.left = Math.max(10, Math.min(innerWidth - w - 10, rect.right - w)) + "px";
    }
    preferences() {
      let saved;
      try { saved = JSON.parse(localStorage.getItem(settingsKey)); } catch {}
      this.muted = saved?.muted === true;
      this.level = saved?.level > 0 && saved.level <= 100 ? Number(saved.level) : 38;
    }
    save() {
      try { localStorage.setItem(settingsKey, JSON.stringify({muted: this.muted, level: this.level})); } catch {}
    }
    remember(mix = this.mix) {
      const id = this.score?.current?.id;
      // During a quick vehicle change, the old piece may still be playing
      // while the new playlist loads. Save it only in its original mix.
      if (!id || this.score.current.list !== mixes[mix]) return;
      try {
        sessionStorage.setItem(settingsKey + "." + mix, JSON.stringify({id, at: this.score.position()}));
      } catch {}
    }
    pick() {
      let saved;
      try { saved = JSON.parse(sessionStorage.getItem(settingsKey + "." + this.mix)); } catch {}
      const resume = this.list.includes(saved?.id) && Number.isFinite(saved.at);
      this.choice = resume ? saved.id : this.list[0];
      this.offset = resume ? saved.at : 0;
    }
    attributeChangedCallback(name, old, value) {
      if (!this.shadowRoot || old === value) return;
      if (name === "mix") {
        this.remember(old);
        this.pick();
        this.pendingMix = true;
      }
      this.sync();
    }
    choose(id) {
      this.choice = id;
      this.offset = 0;
      this.muted = false;
      this.save();
      this.pendingMix = false;
      this.score?.select(this.list, id);
      this.begin();
    }
    // Let short sounds like the bike bell stand out without moving the slider.
    duck() {
      if (!this.score?.active) return;
      const {master, ctx} = this.score;
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(this.level / 180, now, 0.02);
      master.gain.setTargetAtTime(this.level / 100, now + 0.38, 0.19);
    }
    // Opening the sound device can hold the page for a fifth of a second.
    // A page with a loading screen does it there instead of on the first step.
    // It stays silent, and downloads nothing, until begin().
    prepare() {
      if (this.score || this.muted) return;
      try {
        this.score = new Score(() => this.render());
        this.score.pause(true);
        this.pendingMix = true;
      } catch {} // begin() tries again and reports it
    }
    begin() {
      this.started = true;
      this.sync();
    }
    sync() {
      if (!this.started || this.muted || this.paused) {
        this.score?.pause(this.paused);
      } else {
        try {
          if (!this.score || this.pendingMix) {
            this.pendingMix = false;
            this.score ??= new Score(() => this.render());
            this.score.select(this.list, this.choice, this.offset);
          }
          this.score.play(this.level / 100);
        } catch {
          this.unsupported = true;
        }
      }
      this.render();
    }
    render() {
      const s = this.score, failed = s?.failed;
      const playing = s?.active && s.ctx.state === "running" && s.current;
      if (s?.current && !s.loading && !this.pendingMix) this.choice = s.current.id;
      this.track.value = this.choice;
      this.note.classList.toggle("off", this.muted);
      this.note.classList.toggle("playing", !!playing);
      this.note.title = playing ? "Music · " + titles[this.choice] : this.muted ? "Music off" : "Music";
      this.toggle.textContent = failed ? "Retry" : this.muted ? "Play music" : "Mute music";
      this.toggle.classList.toggle("off", this.muted);
      this.volume.value = this.muted ? 0 : this.level;
      this.shadowRoot.querySelector("output").value = this.volume.value + "%";
      this.status.textContent = this.unsupported || failed ? "Music unavailable" : this.muted ? "Music off"
        : this.paused ? "Paused with game" : playing ? "Now playing"
        : s?.loading ? "Loading music…" : "Cambridge music";
    }
  }
  customElements.define("oc-music", Music);
})();
