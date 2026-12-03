// Custom Lyrics Player — compact single-block build
// Install at: ~/.config/spicetify/Extensions/custom-lyrics-player.js

(function CustomLyricsPlayer() {
  "use strict";

  function waitForSpicetify() {
    if (!window.Spicetify || !Spicetify.Player || !document.body) {
      window.setTimeout(waitForSpicetify, 300);
      return;
    }
    init();
  }

  function init() {
    if (typeof window.__clpCleanup === "function") {
      try { window.__clpCleanup(); } catch (e) {}
    }

    ["clp-overlay", "clp-star-btn", "clp-style"].forEach(function (id) {
      var old = document.getElementById(id);
      if (old) old.remove();
    });

    var BG_KEY = "clp-bg-mode";
    var XMAS_KEY = "clp-xmas-mode";
    var SCALE_KEY = "clp-lyric-scale";
    var WORD_SYNC_KEY = "clp-word-sync";
    var WORD_GLOW_KEY = "clp-word-glow";

    var bgMode = "glow";
    var xmasSetting = "auto";
    var lyricScalePct = 100;
    var wordSyncEnabled = true;
    var wordGlowPct = 100;

    try {
      var sBg = window.localStorage.getItem(BG_KEY);
      if (sBg === "black" || sBg === "glow") bgMode = sBg;
      var sXmas = window.localStorage.getItem(XMAS_KEY);
      if (sXmas === "auto" || sXmas === "on" || sXmas === "off") xmasSetting = sXmas;
      var sScale = parseInt(window.localStorage.getItem(SCALE_KEY), 10);
      if (Number.isFinite(sScale) && sScale >= 75 && sScale <= 135) lyricScalePct = sScale;
      if (window.localStorage.getItem(WORD_SYNC_KEY) === "false") wordSyncEnabled = false;
      var sGlow = parseInt(window.localStorage.getItem(WORD_GLOW_KEY), 10);
      if (Number.isFinite(sGlow) && sGlow >= 0 && sGlow <= 150) wordGlowPct = sGlow;
    } catch (e) {}

    var style = document.createElement("style");
    style.id = "clp-style";
    style.textContent = `
      #clp-star-btn {
        width: 32px; height: 32px; flex: 0 0 auto; padding: 0; margin: 0; border: 0;
        border-radius: 50%; background: transparent; color: var(--spice-subtext, #b3b3b3);
        display: inline-flex; align-items: center; justify-content: center;
        cursor: pointer; opacity: .85; transition: color .18s ease, transform .2s ease, opacity .18s ease;
      }
      #clp-star-btn:hover { color: var(--spice-text, #fff); opacity: 1; transform: scale(1.08); }
      #clp-star-btn:active { transform: scale(.94); }
      #clp-star-btn.clp-star-active { color: var(--spice-button, #1ed760); opacity: 1; }
      #clp-star-btn svg { width: 16px; height: 16px; display: block; }

      #clp-overlay {
        --clp-lyric-scale: 1;
        --clp-row-h: min(calc(116px * var(--clp-lyric-scale)), 26.5vh);
        --clp-glow-main: rgba(255,255,255,.92);
        --clp-glow-soft: rgba(255,255,255,.48);
        --clp-glow-r1: 14px;
        --clp-glow-r2: 30px;
        position: fixed; inset: 0; z-index: 999999; display: flex; align-items: center;
        justify-content: center; overflow: hidden; background: #060608; color: #fff;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; user-select: none;
        opacity: 0; visibility: hidden; pointer-events: none; transform: scale(1.018);
        transition: opacity .38s cubic-bezier(.22,1,.36,1), transform .46s cubic-bezier(.22,1,.36,1),
          background-color .45s ease, visibility 0s linear .38s;
      }
      #clp-overlay.bg-black { background: #000; }
      #clp-overlay.active {
        opacity: 1; visibility: visible; pointer-events: auto; transform: scale(1);
        transition: opacity .38s cubic-bezier(.22,1,.36,1), transform .46s cubic-bezier(.22,1,.36,1),
          background-color .45s ease, visibility 0s linear 0s;
      }
      #clp-overlay.idle { cursor: none; }

      #clp-bg-glow {
        position: absolute; inset: -10%; background-size: cover; background-position: center;
        filter: blur(85px) saturate(1.45) brightness(.32); opacity: 0; transform: scale(1.08);
        transition: opacity .65s ease; pointer-events: none; z-index: 0;
      }
      #clp-bg-glow.ready { opacity: .72; }
      #clp-overlay.bg-black #clp-bg-glow { opacity: 0 !important; }

      #clp-xmas-ambient {
        position: absolute; inset: 0; pointer-events: none; z-index: 0; opacity: 0;
        background:
          radial-gradient(ellipse 55% 40% at 15% 15%, rgba(22,92,54,.36), transparent 70%),
          radial-gradient(ellipse 50% 42% at 88% 12%, rgba(168,36,48,.25), transparent 72%),
          radial-gradient(ellipse 65% 36% at 50% 100%, rgba(255,198,108,.12), transparent 72%);
        transition: opacity .95s ease;
      }
      #clp-overlay.christmas-active:not(.bg-black) #clp-xmas-ambient { opacity: 1; }

      #clp-snow-canvas {
        position: absolute; inset: 0; width: 100%; height: 100%; z-index: 1;
        pointer-events: none; opacity: 0; transition: opacity .9s ease;
      }
      #clp-overlay.christmas-active #clp-snow-canvas { opacity: 1; }

      #clp-xmas-lights {
        position: absolute; top: 0; left: 0; right: 0; height: 62px; z-index: 4;
        pointer-events: none; opacity: 0; transform: translateY(-14px);
        transition: opacity .75s ease, transform .75s cubic-bezier(.22,1,.36,1);
      }
      #clp-overlay.christmas-active #clp-xmas-lights { opacity: 1; transform: translateY(0); }
      #clp-xmas-lights svg { width: 100%; height: 62px; display: block; }
      @keyframes clp-twinkle { 0%,100% { opacity: .42; transform: scale(.92); } 50% { opacity: 1; transform: scale(1.08); } }
      .clp-bulb {
        transform-box: fill-box; transform-origin: center top;
        animation: clp-twinkle var(--twinkle-dur, 2.8s) ease-in-out var(--twinkle-delay, 0s) infinite;
      }
      .clp-xmas-corner {
        position: absolute; top: -4px; width: 130px; height: 92px; z-index: 3;
        pointer-events: none; opacity: 0; transition: opacity .8s ease, transform .8s cubic-bezier(.22,1,.36,1);
      }
      #clp-xmas-corner-left { left: -6px; transform: translate(-10px,-10px); }
      #clp-xmas-corner-right { right: -6px; transform: scaleX(-1) translate(-10px,-10px); }
      #clp-overlay.christmas-active #clp-xmas-corner-left { opacity: .82; transform: translate(0,0); }
      #clp-overlay.christmas-active #clp-xmas-corner-right { opacity: .72; transform: scaleX(-1) translate(0,0); }

      .clp-top-actions {
        position: absolute; top: 24px; right: 28px; z-index: 18; display: flex;
        align-items: center; gap: 10px; opacity: 0; transform: translateY(-6px) scale(.96);
        pointer-events: none; transition: opacity .28s ease, transform .32s cubic-bezier(.22,1,.36,1);
      }
      #clp-overlay.controls-visible .clp-top-actions,
      #clp-overlay.queue-open .clp-top-actions { opacity: 1; transform: translateY(0) scale(1); pointer-events: auto; }
      .clp-icon-pill {
        width: 40px; height: 40px; display: flex; align-items: center; justify-content: center;
        border: 1px solid rgba(255,255,255,.08); border-radius: 50%; background: rgba(18,18,22,.64);
        backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); color: rgba(255,255,255,.82);
        cursor: pointer; transition: color .2s ease, background .2s ease, border-color .2s ease, transform .2s ease;
      }
      .clp-icon-pill:hover { color: #fff; background: rgba(255,255,255,.16); border-color: rgba(255,255,255,.18); transform: scale(1.06); }
      .clp-icon-pill:active { transform: scale(.94); }
      .clp-icon-pill.active { color: #fff; background: rgba(255,255,255,.22); border-color: rgba(255,255,255,.24); }
      #clp-queue-btn.active { color: #1ed760; background: rgba(30,215,96,.16); border-color: rgba(30,215,96,.32); }
      .clp-icon-pill svg { width: 19px; height: 19px; display: block; }
      #clp-close { font-size: 26px; line-height: 1; }

      #clp-settings-menu {
        position: absolute; top: 76px; right: 28px; z-index: 24; width: 320px;
        max-width: calc(100vw - 32px); max-height: calc(100vh - 106px); overflow-y: auto;
        padding: 18px; display: flex; flex-direction: column; gap: 14px; border-radius: 18px;
        border: 1px solid rgba(255,255,255,.12); background: rgba(16,16,21,.93);
        backdrop-filter: blur(28px); -webkit-backdrop-filter: blur(28px);
        box-shadow: 0 24px 60px rgba(0,0,0,.68); opacity: 0; visibility: hidden;
        transform: translateY(-10px) scale(.96); pointer-events: none;
        scrollbar-width: thin; scrollbar-color: rgba(255,255,255,.18) transparent;
        transition: opacity .24s ease, transform .28s cubic-bezier(.22,1,.36,1), visibility 0s linear .24s;
      }
      #clp-settings-menu.open {
        opacity: 1; visibility: visible; transform: translateY(0) scale(1); pointer-events: auto;
        transition: opacity .24s ease, transform .28s cubic-bezier(.22,1,.36,1), visibility 0s linear 0s;
      }
      .clp-settings-header { flex: 0 0 auto; display: flex; align-items: center; justify-content: space-between; padding: 0 2px; }
      .clp-settings-title { font-size: 15px; font-weight: 700; color: #fff; }
      .clp-settings-card {
        flex: 0 0 auto; background: rgba(255,255,255,.045); border: 1px solid rgba(255,255,255,.07);
        border-radius: 13px; padding: 13px 14px; display: flex; flex-direction: column; gap: 12px;
      }
      .clp-settings-section-label {
        font-size: 11px; font-weight: 700; letter-spacing: .07em; text-transform: uppercase;
        color: rgba(255,255,255,.46); display: flex; align-items: center; justify-content: space-between;
      }
      .clp-setting-block { display: flex; flex-direction: column; gap: 8px; transition: opacity .2s ease; }
      .clp-setting-block.disabled { opacity: .4; pointer-events: none; }
      .clp-setting-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
      .clp-setting-label-wrap { display: flex; flex-direction: column; gap: 2px; }
      .clp-setting-name { font-size: 13px; font-weight: 600; color: rgba(255,255,255,.92); }
      .clp-setting-hint { font-size: 11px; color: rgba(255,255,255,.48); line-height: 1.3; }
      .clp-settings-value {
        font-size: 12px; font-weight: 650; color: #fff; background: rgba(255,255,255,.09);
        padding: 2px 8px; border-radius: 99px; font-variant-numeric: tabular-nums;
      }
      .clp-settings-badge {
        font-size: 10px; font-weight: 650; text-transform: none; letter-spacing: .02em;
        color: #7ee8a2; background: rgba(30,215,96,.14); padding: 2px 7px; border-radius: 99px;
        opacity: 0; transition: opacity .2s ease;
      }
      .clp-settings-badge.visible { opacity: 1; }

      .clp-switch {
        position: relative; width: 40px; height: 22px; flex: 0 0 auto; border: 0;
        border-radius: 99px; padding: 2px; background: rgba(255,255,255,.2); cursor: pointer;
        transition: background .22s ease;
      }
      .clp-switch[aria-checked="true"] { background: #1ed760; }
      .clp-switch-thumb {
        display: block; width: 18px; height: 18px; border-radius: 50%; background: #fff;
        box-shadow: 0 2px 5px rgba(0,0,0,.35); transform: translateX(0);
        transition: transform .24s cubic-bezier(.22,1,.36,1);
      }
      .clp-switch[aria-checked="true"] .clp-switch-thumb { transform: translateX(18px); }

      .clp-settings-slider-row { display: flex; align-items: center; gap: 10px; }
      .clp-size-hint-sm { font-size: 11px; color: rgba(255,255,255,.45); font-weight: 600; }
      .clp-size-hint-lg { font-size: 15px; color: rgba(255,255,255,.78); font-weight: 700; }
      .clp-range {
        width: 100%; height: 4px; margin: 0; appearance: none; -webkit-appearance: none;
        border-radius: 10px; outline: none; background: rgba(255,255,255,.22); cursor: pointer;
      }
      .clp-range::-webkit-slider-thumb {
        -webkit-appearance: none; width: 14px; height: 14px; border-radius: 50%;
        background: #fff; box-shadow: 0 2px 6px rgba(0,0,0,.45); transition: transform .15s ease;
      }
      .clp-range:hover::-webkit-slider-thumb { transform: scale(1.18); }
      .clp-range::-moz-range-thumb { width: 14px; height: 14px; border: 0; border-radius: 50%; background: #fff; }

      .clp-seg-group { display: grid; gap: 6px; background: rgba(0,0,0,.28); padding: 4px; border-radius: 10px; }
      .clp-seg-2 { grid-template-columns: 1fr 1fr; }
      .clp-seg-3 { grid-template-columns: 1fr 1fr 1fr; }
      .clp-seg-btn {
        display: flex; align-items: center; justify-content: center; gap: 6px;
        padding: 8px 6px; border: 0; border-radius: 7px; background: transparent;
        color: rgba(255,255,255,.66); font-size: 12px; font-weight: 600; cursor: pointer;
        transition: background .18s ease, color .18s ease, box-shadow .18s ease;
      }
      .clp-seg-btn:hover { color: #fff; background: rgba(255,255,255,.06); }
      .clp-seg-btn.selected { background: rgba(255,255,255,.16); color: #fff; box-shadow: 0 2px 8px rgba(0,0,0,.28); }
      .clp-swatch { width: 12px; height: 12px; border-radius: 50%; border: 1px solid rgba(255,255,255,.3); flex: 0 0 auto; }
      .clp-swatch-glow { background: radial-gradient(circle at 30% 30%, #ff5a3c, #241926 75%); }
      .clp-swatch-black { background: #000; }

      #clp-queue-panel {
        position: absolute; top: 76px; right: 28px; bottom: 28px; width: 332px;
        max-width: calc(100vw - 40px); z-index: 15; display: flex; flex-direction: column;
        border-radius: 16px; border: 1px solid rgba(255,255,255,.11); background: rgba(18,18,22,.84);
        backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px);
        box-shadow: 0 24px 56px rgba(0,0,0,.6); overflow: hidden; opacity: 0;
        visibility: hidden; pointer-events: none; transform: translateX(34px) scale(.97);
        transition: opacity .36s cubic-bezier(.22,1,.36,1), transform .44s cubic-bezier(.22,1,.36,1), visibility 0s linear .36s;
      }
      #clp-overlay.queue-open #clp-queue-panel {
        opacity: 1; visibility: visible; pointer-events: auto; transform: translateX(0) scale(1);
        transition: opacity .36s cubic-bezier(.22,1,.36,1), transform .44s cubic-bezier(.22,1,.36,1), visibility 0s linear 0s;
      }
      .clp-queue-header {
        display: flex; align-items: center; justify-content: space-between;
        padding: 16px 16px 12px; border-bottom: 1px solid rgba(255,255,255,.08); flex: 0 0 auto;
      }
      .clp-queue-title { font-size: 15px; font-weight: 700; color: #fff; }
      .clp-queue-sub { font-size: 11px; color: #1ed760; font-weight: 600; margin-top: 2px; display: none; }
      .clp-queue-sub.visible { display: block; }
      #clp-queue-close {
        width: 28px; height: 28px; border: 0; border-radius: 50%; background: rgba(255,255,255,.07);
        color: rgba(255,255,255,.72); font-size: 18px; line-height: 1; cursor: pointer;
        display: flex; align-items: center; justify-content: center; transition: background .16s ease, color .16s ease;
      }
      #clp-queue-close:hover { background: rgba(255,255,255,.16); color: #fff; }
      #clp-queue-list {
        flex: 1 1 auto; overflow-y: auto; padding: 10px 10px 14px;
        scrollbar-width: thin; scrollbar-color: rgba(255,255,255,.18) transparent;
      }
      #clp-queue-list::-webkit-scrollbar { width: 5px; }
      #clp-queue-list::-webkit-scrollbar-thumb { background: rgba(255,255,255,.18); border-radius: 99px; }
      .clp-q-section {
        font-size: 11px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase;
        color: rgba(255,255,255,.48); padding: 10px 8px 6px;
      }
      .clp-q-section:first-child { padding-top: 2px; }
      .clp-q-item { display: flex; align-items: center; gap: 10px; padding: 7px 8px; border-radius: 9px; transition: background .16s ease; }
      .clp-q-item:hover { background: rgba(255,255,255,.06); }
      .clp-q-item.is-now { background: rgba(255,255,255,.08); }
      .clp-q-cover { width: 40px; height: 40px; flex: 0 0 auto; border-radius: 5px; object-fit: cover; background: rgba(255,255,255,.08); }
      .clp-q-meta { min-width: 0; flex: 1 1 auto; }
      .clp-q-name, .clp-q-artist { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
      .clp-q-name { font-size: 13px; font-weight: 600; color: #fff; }
      .clp-q-item.is-now .clp-q-name { color: #1ed760; }
      .clp-q-artist { font-size: 12px; color: rgba(255,255,255,.58); margin-top: 1px; }
      .clp-q-empty { padding: 18px 10px; font-size: 13px; color: rgba(255,255,255,.5); text-align: center; }
      #clp-overlay.queue-open #clp-upnext { opacity: 0 !important; pointer-events: none; }

      .clp-main {
        --clp-left-w: clamp(220px, 22vw, 280px);
        --clp-gap: clamp(28px, 4vw, 56px);
        position: relative; z-index: 2; display: flex; align-items: center;
        justify-content: center; width: min(92vw, 1260px); min-height: 420px;
      }
      .clp-left {
        position: absolute; left: 0; width: var(--clp-left-w); display: flex; flex-direction: column;
        opacity: 0; transform: translateX(-22px); pointer-events: none; z-index: 3;
        transition: opacity .42s cubic-bezier(.22,1,.36,1), transform .5s cubic-bezier(.22,1,.36,1);
        will-change: transform, opacity;
      }
      #clp-overlay.controls-visible .clp-left { opacity: 1; transform: translateX(0); pointer-events: auto; }
      #clp-title { margin: 0 0 4px; font-size: 18px; font-weight: 650; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
      #clp-artist { margin: 0 0 12px; color: rgba(255,255,255,.65); font-size: 14px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
      .clp-cover-wrap { position: relative; width: 100%; }
      #clp-cover {
        width: 100%; aspect-ratio: 1; display: block; object-fit: cover; border-radius: 8px;
        background: rgba(255,255,255,.08); box-shadow: 0 18px 46px rgba(0,0,0,.55);
        transition: opacity .32s ease, transform .38s cubic-bezier(.22,1,.36,1), box-shadow .5s ease;
      }
      #clp-overlay.christmas-active #clp-cover {
        box-shadow: 0 18px 46px rgba(0,0,0,.68), 0 0 0 1px rgba(255,232,180,.2), 0 0 32px rgba(255,210,125,.18);
      }
      #clp-cover.switching { opacity: .35; transform: scale(.97); }
      #clp-cover-frost {
        position: absolute; top: 0; left: 0; right: 0; height: 16px; border-radius: 8px 8px 0 0;
        background: linear-gradient(to bottom, rgba(255,255,255,.22), transparent);
        opacity: 0; pointer-events: none; transition: opacity .6s ease;
      }
      #clp-overlay.christmas-active #clp-cover-frost { opacity: 1; }
      #clp-xmas-holly {
        position: absolute; top: -12px; right: -12px; width: 38px; height: 38px; pointer-events: none;
        opacity: 0; transform: scale(.6) rotate(-14deg); filter: drop-shadow(0 4px 10px rgba(0,0,0,.5));
        transition: opacity .45s ease, transform .5s cubic-bezier(.22,1,.36,1);
      }
      #clp-overlay.christmas-active #clp-xmas-holly { opacity: 1; transform: scale(1) rotate(0); }

      #clp-progress-wrap { width: 100%; height: 18px; margin-top: 14px; display: flex; align-items: center; cursor: pointer; }
      #clp-progress-bg { width: 100%; height: 4px; background: rgba(255,255,255,.22); border-radius: 4px; overflow: hidden; transition: height .15s ease; }
      #clp-progress-wrap:hover #clp-progress-bg { height: 6px; }
      #clp-progress-fill {
        height: 100%; width: 100%; background: #fff; border-radius: 4px; transform-origin: left center;
        transform: scaleX(0); will-change: transform; transition: background .4s ease, box-shadow .4s ease;
      }
      #clp-overlay.christmas-active #clp-progress-fill {
        background: linear-gradient(90deg, #ffe7a8, #ffd166, #ff6b6b);
        box-shadow: 0 0 10px rgba(255,209,102,.45);
      }
      .clp-time-row { display: flex; justify-content: space-between; margin-top: 2px; color: rgba(255,255,255,.55); font-size: 11px; font-variant-numeric: tabular-nums; }

      .clp-controls { display: flex; align-items: center; justify-content: space-between; margin-top: 14px; width: 100%; }
      .clp-btn {
        position: relative; width: 36px; height: 40px; border: 0; background: transparent;
        color: rgba(255,255,255,.85); padding: 3px; display: flex; align-items: center;
        justify-content: center; cursor: pointer; transition: color .18s ease, transform .18s ease;
      }
      .clp-btn svg { width: 24px; height: 24px; display: block; }
      .clp-btn:hover { color: #fff; transform: scale(1.1); }
      .clp-btn:active { transform: scale(.92); }
      .clp-btn.active-state { color: #1ed760 !important; }
      #clp-shuffle.active-state svg { color: #1ed760 !important; }
      #clp-prev svg, #clp-next svg { width: 28px; height: 28px; }
      #clp-play { width: 48px; height: 48px; color: #fff; }
      #clp-play svg { width: 42px; height: 42px; }
      #clp-play:hover { transform: scale(1.08); }
      #clp-play:active { transform: scale(.94); }
      #clp-repeat.repeat-one::after {
        content: "1"; position: absolute; top: 6px; right: 3px; font-size: 9px; font-weight: 800;
        line-height: 1; padding: 1px 3px; border-radius: 99px; background: #1ed760; color: #000;
      }
      .clp-volume-row { display: flex; align-items: center; gap: 9px; margin-top: 13px; color: rgba(255,255,255,.65); }
      .clp-volume-icon { width: 17px; height: 17px; flex: 0 0 auto; }
      #clp-volume {
        width: 100%; height: 4px; margin: 0; appearance: none; -webkit-appearance: none;
        border-radius: 10px; outline: none; background: rgba(255,255,255,.32); cursor: pointer;
      }
      #clp-volume::-webkit-slider-thumb {
        -webkit-appearance: none; width: 11px; height: 11px; border-radius: 50%; background: #fff; transition: transform .15s ease;
      }
      #clp-volume:hover::-webkit-slider-thumb { transform: scale(1.2); }
      #clp-volume::-moz-range-thumb { width: 11px; height: 11px; border: 0; border-radius: 50%; background: #fff; }

      .clp-lyrics {
        width: min(820px, calc(100% - var(--clp-left-w) - var(--clp-gap)));
        height: calc(var(--clp-row-h) * 3); padding: 0 22px; overflow: hidden;
        position: relative; display: block; transform: translateX(0); will-change: transform;
        transition: transform .52s cubic-bezier(.22,1,.36,1), width .48s cubic-bezier(.22,1,.36,1);
        -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 13%, #000 87%, transparent 100%);
        mask-image: linear-gradient(to bottom, transparent 0%, #000 13%, #000 87%, transparent 100%);
      }
      #clp-overlay.controls-visible:not(.queue-open) .clp-lyrics {
        transform: translateX(calc((var(--clp-left-w) + var(--clp-gap)) / 2));
      }
      #clp-overlay.queue-open:not(.controls-visible) .clp-lyrics { transform: translateX(-165px); }
      #clp-overlay.controls-visible.queue-open .clp-lyrics {
        width: min(640px, calc(100% - var(--clp-left-w) - 350px));
        transform: translateX(calc((var(--clp-left-w) - 320px) / 2));
      }
      #clp-track {
        position: absolute; top: 0; left: 22px; right: 22px; width: auto;
        display: flex; flex-direction: column; transform: translateY(0); will-change: transform;
      }
      .clp-line {
        box-sizing: border-box; width: 100%; height: var(--clp-row-h); flex: 0 0 var(--clp-row-h);
        padding: 6px 14px; display: flex; align-items: center; justify-content: center; text-align: center;
        overflow: visible; line-height: 1.18; letter-spacing: -.015em; will-change: transform, opacity, filter;
        transition: color .4s cubic-bezier(.22,1,.36,1), opacity .4s cubic-bezier(.22,1,.36,1),
          transform .46s cubic-bezier(.22,1,.36,1), filter .4s ease;
      }
      .clp-line-text {
        display: block; width: 100%; max-width: 100%; white-space: normal; text-wrap: balance;
        line-height: 1.18; padding: 6px 0; overflow: visible;
      }
      .clp-role-past, .clp-role-next, .clp-role-current, .clp-role-exit {
        font-size: min(calc(clamp(20px, 2.65vw, 36px) * var(--clp-lyric-scale)), 6.6vh); font-weight: 700;
      }
      .clp-role-past, .clp-role-next { color: rgba(255,255,255,.28); filter: blur(.35px); transform: scale(.79); }
      .clp-role-current { color: #fff; filter: blur(0); transform: scale(1.035); }
      .clp-role-current:not(.clp-has-word-sync) { text-shadow: 0 0 18px rgba(255,255,255,.16); }
      .clp-role-exit { opacity: 0; filter: blur(3px); transform: scale(.74); }
      .clp-role-empty { font-size: min(calc(20px * var(--clp-lyric-scale)), 4.5vh); font-weight: 500; color: rgba(255,255,255,.5); }
      .clp-role-instrumental { font-size: min(calc(28px * var(--clp-lyric-scale)), 6vh); letter-spacing: .1em; }

      .clp-word-wrap { display: inline-block; white-space: nowrap; }
      .clp-word {
        display: inline-block; color: #fff; transform: scale(1) translateY(0); transform-origin: center bottom;
        text-shadow: 0 0 0 rgba(255,255,255,0); will-change: transform;
        transition: transform .22s cubic-bezier(.22,1,.36,1), text-shadow .22s ease, opacity .2s ease;
      }
      .clp-word-active {
        color: #fff; transform: scale(1.1) translateY(-1.5px);
        text-shadow: 0 0 var(--clp-glow-r1) var(--clp-glow-main), 0 0 var(--clp-glow-r2) var(--clp-glow-soft);
      }

      #clp-upnext {
        position: absolute; right: 28px; bottom: 28px; z-index: 5; display: flex; align-items: center;
        gap: 12px; max-width: 340px; padding: 10px 16px 10px 10px; border-radius: 12px;
        border: 1px solid rgba(255,255,255,.11); background: rgba(24,24,28,.82);
        backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
        box-shadow: 0 14px 36px rgba(0,0,0,.45); opacity: 0; transform: translateY(14px) scale(.96);
        pointer-events: none; transition: opacity .42s cubic-bezier(.22,1,.36,1), transform .46s cubic-bezier(.22,1,.36,1);
      }
      #clp-upnext.visible { opacity: 1; transform: translateY(0) scale(1); }
      #clp-upnext-cover { width: 46px; height: 46px; flex: 0 0 auto; object-fit: cover; border-radius: 6px; background: rgba(255,255,255,.08); }
      #clp-upnext-info { min-width: 0; }
      #clp-upnext-label { font-size: 10px; font-weight: 700; letter-spacing: .06em; color: rgba(255,255,255,.56); text-transform: uppercase; margin-bottom: 2px; }
      #clp-upnext-title, #clp-upnext-artist { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
      #clp-upnext-title { font-size: 14px; font-weight: 600; color: #fff; }
      #clp-upnext-artist { font-size: 12px; color: rgba(255,255,255,.65); }

      @media (max-width: 1020px) {
        #clp-overlay.queue-open .clp-lyrics {
          transform: translateX(0) !important;
          width: min(740px, calc(100% - var(--clp-left-w) - var(--clp-gap))) !important;
        }
      }
      @media (max-width: 760px) {
        #clp-overlay { --clp-row-h: min(calc(96px * var(--clp-lyric-scale)), 21vh); }
        .clp-main { flex-direction: column; justify-content: center; width: 94vw; gap: 18px; }
        .clp-left {
          position: relative; left: auto; width: min(230px, 60vw); transform: translateY(-10px);
          max-height: 0; overflow: hidden;
          transition: opacity .38s ease, transform .42s cubic-bezier(.22,1,.36,1), max-height .42s cubic-bezier(.22,1,.36,1);
        }
        #clp-overlay.controls-visible .clp-left { max-height: 420px; transform: translateY(0); }
        .clp-lyrics { width: 100% !important; padding: 0 8px; transform: translateX(0) !important; }
        #clp-track { left: 8px; right: 8px; }
        #clp-queue-panel { right: 16px; left: 16px; width: auto; }
      }
    `;
    document.head.appendChild(style);

    function buildFairyLightsSvg() {
      var palette = [
        { glow: "clp-g-red", bulb: "#ff5b69" },
        { glow: "clp-g-gold", bulb: "#ffd978" },
        { glow: "clp-g-green", bulb: "#3de893" },
        { glow: "clp-g-warm", bulb: "#fff6de" }
      ];
      var bulbs = "";
      for (var i = 0; i < 15; i++) {
        var x = 65 + i * 93;
        var y = (i % 2 === 0) ? 17 : 15;
        var p = palette[i % 4];
        var dur = (2.3 + (i % 5) * 0.25).toFixed(2);
        var delay = ((i * 0.37) % 1.8).toFixed(2);
        bulbs += '<g class="clp-bulb" style="--twinkle-dur:' + dur + 's;--twinkle-delay:' + delay + 's">' +
          '<rect x="' + (x - 3) + '" y="' + (y - 7) + '" width="6" height="4" rx="1" fill="#2a2d34"/>' +
          '<circle cx="' + x + '" cy="' + y + '" r="17" fill="url(#' + p.glow + ')"/>' +
          '<ellipse cx="' + x + '" cy="' + y + '" rx="3.8" ry="5.2" fill="' + p.bulb + '"/></g>';
      }
      return '<svg viewBox="0 0 1440 62" preserveAspectRatio="none">' +
        '<defs>' +
        '<radialGradient id="clp-g-red"><stop offset="0%" stop-color="#ff6b78" stop-opacity=".95"/><stop offset="45%" stop-color="#ff4d5a" stop-opacity=".38"/><stop offset="100%" stop-color="#ff4d5a" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="clp-g-gold"><stop offset="0%" stop-color="#ffe599" stop-opacity=".95"/><stop offset="45%" stop-color="#ffd166" stop-opacity=".42"/><stop offset="100%" stop-color="#ffd166" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="clp-g-green"><stop offset="0%" stop-color="#72f5b4" stop-opacity=".9"/><stop offset="45%" stop-color="#2ee58a" stop-opacity=".34"/><stop offset="100%" stop-color="#2ee58a" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="clp-g-warm"><stop offset="0%" stop-color="#fff9eb" stop-opacity=".95"/><stop offset="45%" stop-color="#fff0c9" stop-opacity=".38"/><stop offset="100%" stop-color="#fff0c9" stop-opacity="0"/></radialGradient>' +
        '</defs>' +
        '<path d="M0,4 Q90,26 180,7 T360,9 T540,8 T720,9 T900,8 T1080,9 T1260,8 T1440,5" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="1.5"/>' +
        bulbs + '</svg>';
    }

    var cornerSprigSvg =
      '<path d="M0,0 Q34,14 68,42 M0,10 Q28,30 48,62 M16,0 Q52,12 94,20" stroke="#164e2e" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<path d="M8,6 L22,22 M18,12 L34,26 M30,18 L46,34 M44,26 L58,42 M14,18 L24,38 M26,30 L34,52 M36,44 L44,62 M28,6 L48,14 M46,10 L68,18 M64,14 L88,22" stroke="#1f6f42" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M12,10 L26,20 M24,18 L38,24 M38,28 L52,36 M20,28 L28,44 M54,12 L74,18" stroke="rgba(230,248,255,.42)" stroke-width="1.4" stroke-linecap="round"/>' +
      '<circle cx="24" cy="18" r="3.4" fill="#e63946"/><circle cx="30" cy="22" r="2.9" fill="#ff4d5a"/><circle cx="52" cy="14" r="3.1" fill="#ffd166"/>';

    var overlay = document.createElement("div");
    overlay.id = "clp-overlay";
    if (bgMode === "black") overlay.classList.add("bg-black");
    overlay.innerHTML =
      '<div id="clp-bg-glow"></div>' +
      '<div id="clp-xmas-ambient" aria-hidden="true"></div>' +
      '<canvas id="clp-snow-canvas" aria-hidden="true"></canvas>' +
      '<svg id="clp-xmas-corner-left" class="clp-xmas-corner" viewBox="0 0 130 92" aria-hidden="true">' + cornerSprigSvg + '</svg>' +
      '<svg id="clp-xmas-corner-right" class="clp-xmas-corner" viewBox="0 0 130 92" aria-hidden="true">' + cornerSprigSvg + '</svg>' +
      '<div id="clp-xmas-lights" aria-hidden="true">' + buildFairyLightsSvg() + '</div>' +
      '<div class="clp-top-actions">' +
        '<button id="clp-queue-btn" class="clp-icon-pill" type="button" title="Wachtrij (Q)" aria-label="Wachtrij tonen" aria-expanded="false">' +
          '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 6h16M4 11h16M4 16h9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="m16 14.5 4.5 2.75L16 20v-5.5Z" fill="currentColor"/></svg>' +
        '</button>' +
        '<button id="clp-settings-btn" class="clp-icon-pill" type="button" title="Instellingen" aria-label="Instellingen" aria-expanded="false">' +
          '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z" stroke="currentColor" stroke-width="1.9"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>' +
        '</button>' +
        '<button id="clp-close" class="clp-icon-pill" type="button" title="Sluiten" aria-label="Sluiten">×</button>' +
      '</div>' +
      '<div id="clp-settings-menu" role="dialog" aria-label="Instellingen">' +
        '<div class="clp-settings-header"><span class="clp-settings-title">Instellingen</span></div>' +
        '<div class="clp-settings-card">' +
          '<div class="clp-settings-section-label">Songtekst &amp; Sync</div>' +
          '<div class="clp-setting-row">' +
            '<div class="clp-setting-label-wrap"><span class="clp-setting-name">Word-for-word sync</span><span class="clp-setting-hint">Licht elk gezongen woord los op</span></div>' +
            '<button id="clp-word-sync-toggle" class="clp-switch" type="button" role="switch" aria-checked="true" aria-label="Word-for-word sync"><span class="clp-switch-thumb"></span></button>' +
          '</div>' +
          '<div id="clp-glow-setting-block" class="clp-setting-block">' +
            '<div class="clp-setting-row"><span class="clp-setting-name">Woordgloed intensiteit</span><span id="clp-word-glow-val" class="clp-settings-value">100%</span></div>' +
            '<div class="clp-settings-slider-row"><input id="clp-word-glow" class="clp-range" type="range" min="0" max="150" step="10" value="100" aria-label="Woordgloed intensiteit"></div>' +
          '</div>' +
          '<div class="clp-setting-block">' +
            '<div class="clp-setting-row"><span class="clp-setting-name">Tekstgrootte</span><span id="clp-font-size-val" class="clp-settings-value">100%</span></div>' +
            '<div class="clp-settings-slider-row"><span class="clp-size-hint-sm">A</span><input id="clp-font-size" class="clp-range" type="range" min="75" max="135" step="5" value="100" aria-label="Tekstgrootte"><span class="clp-size-hint-lg">A</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="clp-settings-card">' +
          '<div class="clp-settings-section-label">Achtergrond</div>' +
          '<div class="clp-seg-group clp-seg-2" role="radiogroup" aria-label="Achtergrond">' +
            '<button class="clp-seg-btn" type="button" data-bg-option="glow" role="radio"><span class="clp-swatch clp-swatch-glow"></span><span>Dynamisch</span></button>' +
            '<button class="clp-seg-btn" type="button" data-bg-option="black" role="radio"><span class="clp-swatch clp-swatch-black"></span><span>Puur zwart</span></button>' +
          '</div>' +
        '</div>' +
        '<div class="clp-settings-card">' +
          '<div class="clp-settings-section-label"><span>Kerstmodus</span><span id="clp-xmas-auto-badge" class="clp-settings-badge">Kerstnummer</span></div>' +
          '<div class="clp-seg-group clp-seg-3" role="radiogroup" aria-label="Kerstmodus">' +
            '<button class="clp-seg-btn" type="button" data-xmas-option="auto" role="radio">❄️ Auto</button>' +
            '<button class="clp-seg-btn" type="button" data-xmas-option="on" role="radio">🎄 Aan</button>' +
            '<button class="clp-seg-btn" type="button" data-xmas-option="off" role="radio">Uit</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<aside id="clp-queue-panel" aria-label="Wachtrij">' +
        '<div class="clp-queue-header"><div><div class="clp-queue-title">Wachtrij</div><div id="clp-queue-repeat-note" class="clp-queue-sub">Herhaal nummer staat aan</div></div><button id="clp-queue-close" type="button" aria-label="Wachtrij sluiten">×</button></div>' +
        '<div id="clp-queue-list"></div>' +
      '</aside>' +
      '<div class="clp-main">' +
        '<div class="clp-left">' +
          '<div id="clp-title">Geen nummer afgespeeld</div>' +
          '<div id="clp-artist"></div>' +
          '<div class="clp-cover-wrap">' +
            '<img id="clp-cover" alt="Albumhoes"><div id="clp-cover-frost" aria-hidden="true"></div>' +
            '<svg id="clp-xmas-holly" viewBox="0 0 40 40" aria-hidden="true"><path d="M21 18 C24 8, 34 6, 36 12 C31 15, 32 19, 36 22 C28 24, 24 22, 21 18Z" fill="#1e8a4a"/><path d="M19 19 C15 9, 5 9, 4 16 C9 18, 9 22, 5 26 C13 26, 17 23, 19 19Z" fill="#27a85b"/><circle cx="20" cy="20" r="4" fill="#e63946"/><circle cx="25" cy="23" r="3.4" fill="#d62839"/><circle cx="15.5" cy="23" r="3.4" fill="#ff4d5a"/><circle cx="19" cy="18.8" r="1.1" fill="rgba(255,255,255,.65)"/></svg>' +
          '</div>' +
          '<div id="clp-progress-wrap" title="Voortgang"><div id="clp-progress-bg"><div id="clp-progress-fill"></div></div></div>' +
          '<div class="clp-time-row"><span id="clp-current-time">0:00</span><span id="clp-duration-time">0:00</span></div>' +
          '<div class="clp-controls">' +
            '<button class="clp-btn" id="clp-shuffle" title="Shuffle" aria-label="Shuffle"></button>' +
            '<button class="clp-btn" id="clp-prev" title="Vorige" aria-label="Vorige"></button>' +
            '<button class="clp-btn" id="clp-play" title="Afspelen" aria-label="Afspelen"></button>' +
            '<button class="clp-btn" id="clp-next" title="Volgende" aria-label="Volgende"></button>' +
            '<button class="clp-btn" id="clp-repeat" title="Herhalen" aria-label="Herhalen"></button>' +
          '</div>' +
          '<div class="clp-volume-row">' +
            '<svg class="clp-volume-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3z"/><path d="M16 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M18.5 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
            '<input id="clp-volume" type="range" min="0" max="100" value="50" aria-label="Volume">' +
          '</div>' +
        '</div>' +
        '<div class="clp-lyrics"><div id="clp-track"></div></div>' +
      '</div>' +
      '<div id="clp-upnext"><img id="clp-upnext-cover" alt=""><div id="clp-upnext-info"><div id="clp-upnext-label">Hierna</div><div id="clp-upnext-title">—</div><div id="clp-upnext-artist">—</div></div></div>';
    document.body.appendChild(overlay);

    var STAR_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true"><path d="m12 2.8 2.8 5.7 6.3.9-4.55 4.45 1.08 6.28L12 17.15l-5.63 2.98 1.08-6.28L2.9 9.4l6.3-.9L12 2.8Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>';
    var ICONS = {
      shuffle: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 7h2.6c4.8 0 6 10 10.8 10H21m-4-4 4 4-4 4" stroke="currentColor" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 17h2.6c2.25 0 3.75-2.7 5.05-5 1.35-2.35 2.8-5 5.95-5H21m-4-4 4 4-4 4" stroke="currentColor" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      previous: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11.5 4.2 1.2 11.1a1.1 1.1 0 0 0 0 1.8l10.3 6.9c.75.5 1.7-.04 1.7-.94V5.14c0-.9-.95-1.44-1.7-.94ZM21 4.2l-10.3 6.9a1.1 1.1 0 0 0 0 1.8L21 19.8c.75.5 1.7-.04 1.7-.94V5.14c0-.9-.95-1.44-1.7-.94Z"/></svg>',
      play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5.2 3.2c-.8-.48-1.8.1-1.8 1.03v15.54c0 .93 1 1.51 1.8 1.03l13.1-7.77a1.2 1.2 0 0 0 0-2.06L5.2 3.2Z"/></svg>',
      pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="4" y="3" width="5.4" height="18" rx="1.4"/><rect x="14.6" y="3" width="5.4" height="18" rx="1.4"/></svg>',
      next: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.5 4.2 22.8 11.1a1.1 1.1 0 0 1 0 1.8l-10.3 6.9c-.75.5-1.7-.04-1.7-.94V5.14c0-.9.95-1.44 1.7-.94ZM3 4.2l10.3 6.9a1.1 1.1 0 0 1 0 1.8L3 19.8c-.75.5-1.7-.04-1.7-.94V5.14c0-.9.95-1.44 1.7-.94Z"/></svg>',
      repeat: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M17 2.8 21 6.5l-4 3.7M3 10V8.2A2.2 2.2 0 0 1 5.2 6h15.2M7 21.2 3 17.5l4-3.7M21 14v1.8a2.2 2.2 0 0 1-2.2 2.2H3.6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    };

    function el(id) { return document.getElementById(id); }

    el("clp-shuffle").innerHTML = ICONS.shuffle;
    el("clp-prev").innerHTML = ICONS.previous;
    el("clp-next").innerHTML = ICONS.next;
    el("clp-repeat").innerHTML = ICONS.repeat;

    // --- Christmas Snow & Detection ---
    var CHRISTMAS_REGEX = /\b(christmas|xmas|x-mas|kerst|kerstmis|kerstfeest|kerstlied|kerstman|sleigh|santa|mistletoe|reindeer|rudolph|frosty|snowman|let it snow|white christmas|silent night|stille nacht|holy night|winter wonderland|deck the halls|feliz navidad|noel|noël|joy to the world|hark!?\s*the herald|o come all ye|auld lang syne|last christmas|all i want for christmas|underneath the tree|rockin'? around|holly jolly|beginning to look a lot like|driving home for christmas|happy xmas|wonderful christmastime|little drummer boy|silver bells|chestnuts roasting|blue christmas|merry little christmas|we wish you a merry|12 days of christmas|twelve days of christmas|first noel|o tannenbaum|o denneboom|midden in de winternacht|nu zijt wellekome|er is een kindeke|kling klokje|komt allen tezamen|de herdertjes|vrolijk kerstfeest|fijne kerstdagen|christmas tree|christmastime|yuletide|carol of the bells|here comes santa|santa baby|santa claus|nutcracker|sugar plum|jingle bells?|jingle bell rock)\b/i;
    var isChristmasActive = false;
    var snowCanvas = el("clp-snow-canvas");
    var snowCtx = snowCanvas ? snowCanvas.getContext("2d") : null;
    var snowflakes = [], snowW = 0, snowH = 0, snowLastTime = 0;

    function createFlake(randomY) {
      var depth = Math.random();
      var isCrystal = depth > 0.78 && Math.random() > 0.45;
      return {
        x: Math.random() * snowW, y: randomY ? Math.random() * snowH : -16,
        depth: depth, isCrystal: isCrystal,
        r: isCrystal ? (4.2 + depth * 3.2) : (1.1 + depth * 3.3),
        vy: 16 + depth * 46, vx: (Math.random() - 0.5) * (8 + depth * 12),
        phase: Math.random() * Math.PI * 2, swayAmp: 8 + depth * 22,
        swaySpeed: 0.5 + Math.random() * 0.85, rot: Math.random() * Math.PI,
        rotSpeed: (Math.random() - 0.5) * 0.9,
        alpha: isCrystal ? (0.38 + depth * 0.35) : (0.2 + depth * 0.55)
      };
    }

    function drawCrystalFlake(ctx, x, y, r, rot, alpha) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.strokeStyle = "rgba(235,246,255," + alpha.toFixed(2) + ")";
      ctx.lineWidth = 1.05; ctx.lineCap = "round";
      for (var arm = 0; arm < 3; arm++) {
        ctx.rotate(Math.PI / 3); ctx.beginPath();
        ctx.moveTo(-r, 0); ctx.lineTo(r, 0);
        ctx.moveTo(r * 0.48, 0); ctx.lineTo(r * 0.72, r * 0.24);
        ctx.moveTo(r * 0.48, 0); ctx.lineTo(r * 0.72, -r * 0.24);
        ctx.moveTo(-r * 0.48, 0); ctx.lineTo(-r * 0.72, r * 0.24);
        ctx.moveTo(-r * 0.48, 0); ctx.lineTo(-r * 0.72, -r * 0.24);
        ctx.stroke();
      }
      ctx.restore();
    }

    function initSnowflakes() {
      snowW = window.innerWidth; snowH = window.innerHeight;
      if (snowCanvas) {
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        snowCanvas.width = Math.floor(snowW * dpr); snowCanvas.height = Math.floor(snowH * dpr);
        if (snowCtx) snowCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      var count = Math.min(115, Math.max(55, Math.floor((snowW * snowH) / 18000)));
      snowflakes = [];
      for (var i = 0; i < count; i++) snowflakes.push(createFlake(true));
    }

    function stepSnow(nowMs) {
      if (!isChristmasActive || !snowCtx || !snowW || !snowH) { snowLastTime = nowMs; return; }
      var dt = snowLastTime ? Math.min(0.05, (nowMs - snowLastTime) / 1000) : 0.016;
      snowLastTime = nowMs;
      snowCtx.clearRect(0, 0, snowW, snowH);
      var tSec = nowMs / 1000;
      for (var i = 0; i < snowflakes.length; i++) {
        var f = snowflakes[i];
        f.y += f.vy * dt;
        f.x += (f.vx + Math.sin(tSec * f.swaySpeed + f.phase) * f.swayAmp) * dt;
        f.rot += f.rotSpeed * dt;
        if (f.y > snowH + 16) { f.y = -14; f.x = Math.random() * snowW; }
        if (f.x > snowW + 16) f.x = -16; else if (f.x < -16) f.x = snowW + 16;
        if (f.isCrystal) {
          drawCrystalFlake(snowCtx, f.x, f.y, f.r, f.rot, f.alpha);
        } else if (f.depth > 0.72) {
          var grad = snowCtx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 1.9);
          grad.addColorStop(0, "rgba(255,255,255," + f.alpha.toFixed(2) + ")");
          grad.addColorStop(1, "rgba(255,255,255,0)");
          snowCtx.fillStyle = grad; snowCtx.beginPath();
          snowCtx.arc(f.x, f.y, f.r * 1.9, 0, Math.PI * 2); snowCtx.fill();
        } else {
          snowCtx.beginPath(); snowCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          snowCtx.fillStyle = "rgba(245,250,255," + f.alpha.toFixed(2) + ")"; snowCtx.fill();
        }
      }
    }

    function updateChristmasState() {
      var item = Spicetify.Player && Spicetify.Player.data && Spicetify.Player.data.item;
      var matched = false;
      if (item) {
        var artists = (item.artists || []).map(function (a) { return a && a.name; }).filter(Boolean).join(" ");
        var album = (item.album && item.album.name) || (item.metadata && item.metadata.album_title) || "";
        matched = CHRISTMAS_REGEX.test((item.name || "") + " " + album + " " + artists);
      }
      isChristmasActive = xmasSetting === "on" || (xmasSetting === "auto" && matched);
      overlay.classList.toggle("christmas-active", isChristmasActive);
      var badge = el("clp-xmas-auto-badge");
      if (badge) badge.classList.toggle("visible", xmasSetting === "auto" && matched);
      if (isChristmasActive && !snowflakes.length) initSnowflakes();
      else if (!isChristmasActive && snowCtx && snowW && snowH) snowCtx.clearRect(0, 0, snowW, snowH);
    }

    // --- Settings & Overflow-safe Scaling ---
    function fitLineToRow(lineEl) {
      if (!lineEl) return;
      var wrapper = lineEl.querySelector(".clp-line-text");
      if (!wrapper) return;
      wrapper.style.fontSize = "";
      var maxH = lineEl.clientHeight - 8;
      if (maxH <= 24 || wrapper.scrollHeight <= maxH) return;
      var scales = [0.92, 0.85, 0.78, 0.71, 0.64];
      for (var i = 0; i < scales.length; i++) {
        wrapper.style.fontSize = scales[i] + "em";
        if (wrapper.scrollHeight <= maxH) break;
      }
    }

    function fitAllVisibleRows() {
      var track = el("clp-track");
      if (!track) return;
      for (var i = 0; i < track.children.length; i++) fitLineToRow(track.children[i]);
    }

    function applyWordSyncEnabled(enabled, rerenderNow) {
      wordSyncEnabled = Boolean(enabled);
      try { window.localStorage.setItem(WORD_SYNC_KEY, String(wordSyncEnabled)); } catch (e) {}
      el("clp-word-sync-toggle").setAttribute("aria-checked", String(wordSyncEnabled));
      el("clp-glow-setting-block").classList.toggle("disabled", !wordSyncEnabled);
      if (rerenderNow && displayedIndex >= -1) {
        renderWindow(displayedIndex);
        updateWordHighlight(Spicetify.Player.getProgress());
      }
    }

    function applyWordGlow(pct) {
      var c = Math.max(0, Math.min(150, Math.round(Number(pct) || 0)));
      wordGlowPct = c;
      var m = c / 100;
      overlay.style.setProperty("--clp-glow-main", "rgba(255,255,255," + Math.min(1, 0.92 * m).toFixed(2) + ")");
      overlay.style.setProperty("--clp-glow-soft", "rgba(255,255,255," + Math.min(0.88, 0.48 * m).toFixed(2) + ")");
      overlay.style.setProperty("--clp-glow-r1", (14 * m).toFixed(1) + "px");
      overlay.style.setProperty("--clp-glow-r2", (30 * m).toFixed(1) + "px");
      el("clp-word-glow").value = String(c);
      el("clp-word-glow-val").textContent = c + "%";
      try { window.localStorage.setItem(WORD_GLOW_KEY, String(c)); } catch (e) {}
    }

    function applyLyricScale(pct) {
      var c = Math.max(75, Math.min(135, Math.round(Number(pct) || 100)));
      lyricScalePct = c;
      overlay.style.setProperty("--clp-lyric-scale", String(c / 100));
      el("clp-font-size").value = String(c);
      el("clp-font-size-val").textContent = c + "%";
      try { window.localStorage.setItem(SCALE_KEY, String(c)); } catch (e) {}
      window.requestAnimationFrame(fitAllVisibleRows);
    }

    function applyBgMode(mode) {
      bgMode = mode === "black" ? "black" : "glow";
      overlay.classList.toggle("bg-black", bgMode === "black");
      try { window.localStorage.setItem(BG_KEY, bgMode); } catch (e) {}
      overlay.querySelectorAll("[data-bg-option]").forEach(function (btn) {
        var sel = btn.getAttribute("data-bg-option") === bgMode;
        btn.classList.toggle("selected", sel);
        btn.setAttribute("aria-checked", String(sel));
      });
    }

    function applyXmasSetting(mode) {
      xmasSetting = (mode === "on" || mode === "off") ? mode : "auto";
      try { window.localStorage.setItem(XMAS_KEY, xmasSetting); } catch (e) {}
      overlay.querySelectorAll("[data-xmas-option]").forEach(function (btn) {
        var sel = btn.getAttribute("data-xmas-option") === xmasSetting;
        btn.classList.toggle("selected", sel);
        btn.setAttribute("aria-checked", String(sel));
      });
      updateChristmasState();
    }

    function setSettingsMenuOpen(open) {
      el("clp-settings-menu").classList.toggle("open", open);
      el("clp-settings-btn").classList.toggle("active", open);
      el("clp-settings-btn").setAttribute("aria-expanded", String(open));
      if (open) {
        window.clearTimeout(mouseTimer);
        overlay.classList.add("controls-visible");
        overlay.classList.remove("idle");
      } else {
        handleMouseActivity();
      }
    }

    function setQueuePanelOpen(open) {
      overlay.classList.toggle("queue-open", open);
      el("clp-queue-btn").classList.toggle("active", open);
      el("clp-queue-btn").setAttribute("aria-expanded", String(open));
      if (open) { setSettingsMenuOpen(false); refreshQueueAndUpNext(); }
      window.setTimeout(fitAllVisibleRows, 120);
    }

    // --- Playbar Star Button ---
    var playbarButton = null;
    var fallbackStarBtn = document.createElement("button");
    fallbackStarBtn.id = "clp-star-btn"; fallbackStarBtn.type = "button";
    fallbackStarBtn.title = "Songtekstweergave (L)";
    fallbackStarBtn.setAttribute("aria-label", "Open songtekstweergave");
    fallbackStarBtn.innerHTML = STAR_SVG;
    fallbackStarBtn.addEventListener("click", toggleOverlay);

    function syncStarActiveState(isOpen) {
      if (playbarButton) { try { playbarButton.active = isOpen; } catch (e) {} }
      fallbackStarBtn.classList.toggle("clp-star-active", isOpen);
    }

    function ensureStarButtonInControls() {
      if (playbarButton && playbarButton.element && playbarButton.element.isConnected) {
        if (fallbackStarBtn.isConnected) fallbackStarBtn.remove();
        return;
      }
      if (!playbarButton && Spicetify.Playbar && typeof Spicetify.Playbar.Button === "function") {
        try {
          playbarButton = new Spicetify.Playbar.Button("Songtekstweergave (L)", STAR_SVG, toggleOverlay, false, overlay.classList.contains("active"));
          if (playbarButton.element && playbarButton.element.isConnected) {
            if (fallbackStarBtn.isConnected) fallbackStarBtn.remove();
            return;
          }
        } catch (e) { playbarButton = null; }
      }
      if (fallbackStarBtn.isConnected) return;
      var anchors = ['[data-testid="lyrics-button"]', '[data-testid="control-button-queue"]', '[data-testid="control-button-npv"]', '.main-nowPlayingBar-extraControls > *'];
      for (var i = 0; i < anchors.length; i++) {
        var a = document.querySelector(anchors[i]);
        if (a && a.parentElement) { a.parentElement.insertBefore(fallbackStarBtn, a); return; }
      }
      var extra = document.querySelector(".main-nowPlayingBar-extraControls");
      if (extra) { extra.prepend(fallbackStarBtn); return; }
      var left = document.querySelector(".player-controls__left");
      if (left) left.appendChild(fallbackStarBtn);
    }

    // --- State & Helpers ---
    var currentLyrics = [], currentTrackUri = "", currentTrackUid = "", currentCoverUrl = "";
    var displayedIndex = -2, lyricsRequestId = 0, isLoadingLyrics = false;
    var nextTrack = null, nextTrackRefreshTimers = [], lastUpNextFetchMs = 0, lastQueueRenderKey = "";
    var mouseTimer = null, animationTimer = null, transitionEndHandler = null, isAnimating = false, rafId = null;
    var lastPosition = -1, lastCurrentTimeStr = "", lastDurationTimeStr = "";
    var currentWordElements = [], currentWordTimings = [];
    var LINE_ADVANCE_LEAD_MS = 380, WORD_LEAD_MS = 55;

    function getRowHeight() {
      var track = el("clp-track");
      var first = track && track.firstElementChild;
      if (first) { var h = first.getBoundingClientRect().height; if (h > 30) return h; }
      return (window.innerWidth <= 760 ? 96 : 116) * (lyricScalePct / 100);
    }

    function resolveImage(uri) {
      if (!uri) return "";
      if (uri.indexOf("spotify:image:") === 0) return "https://i.scdn.co/image/" + uri.substring(14);
      if (/^[a-f0-9]{40}$/i.test(uri)) return "https://i.scdn.co/image/" + uri;
      return uri;
    }

    function formatTime(ms) {
      var s = Math.max(0, Math.floor((ms || 0) / 1000));
      return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
    }

    function handleMouseActivity() {
      if (!overlay.classList.contains("active")) return;
      overlay.classList.add("controls-visible");
      overlay.classList.remove("idle");
      window.clearTimeout(mouseTimer);
      if (el("clp-settings-menu").classList.contains("open")) return;
      mouseTimer = window.setTimeout(function () {
        if (el("clp-settings-menu").classList.contains("open")) return;
        overlay.classList.remove("controls-visible");
        overlay.classList.add("idle");
      }, 2600);
    }
    overlay.addEventListener("mousemove", handleMouseActivity);
    overlay.addEventListener("mousedown", handleMouseActivity);

    // --- Lyrics Rendering ---
    function lyricAt(index) { return index >= 0 && index < currentLyrics.length ? currentLyrics[index] : null; }

    function createLine(text, role) {
      var node = document.createElement("div");
      node.className = "clp-line clp-role-" + role;
      var w = document.createElement("span");
      w.className = "clp-line-text"; w.textContent = text || "";
      node.appendChild(w);
      return node;
    }

    function setLineText(node, text) {
      var w = node.querySelector(".clp-line-text");
      if (!w) { w = document.createElement("span"); w.className = "clp-line-text"; node.textContent = ""; node.appendChild(w); }
      w.textContent = text || "";
      fitLineToRow(node);
    }

    function buildWordSegments(line, index) {
      if (!wordSyncEnabled) return null;
      if (Array.isArray(line.wordSegments) && line.wordSegments.length >= 2) return line.wordSegments;
      var syls = Array.isArray(line.syllables) ? line.syllables : [];
      if (syls.length < 2) return null;
      var starts = [];
      for (var i = 0; i < syls.length; i++) {
        var t = parseInt(syls[i] && syls[i].startTimeMs, 10);
        if (!Number.isFinite(t) || t < 0) return null;
        starts.push(t);
      }
      if (!starts.some(function (t) { return t !== starts[0]; })) return null;
      var next = lyricAt(index + 1);
      var lineEnd = line.endTime > line.time ? line.endTime : (next && next.time > line.time ? next.time : starts[starts.length - 1] + 750);
      var wordsOnly = line.words.match(/\S+/g) || [];
      var hasNumChars = syls.every(function (s) { return Number.isFinite(Number(s.numChars)) && Number(s.numChars) > 0; });
      var segs = [];
      if (hasNumChars) {
        var cursor = 0;
        for (var si = 0; si < syls.length; si++) {
          var len = Number(syls[si].numChars);
          var chunk = line.words.slice(cursor, cursor + len); cursor += len;
          if (!chunk) continue;
          var ss = starts[si];
          var se = si < syls.length - 1 ? Math.max(ss + 130, starts[si + 1]) : Math.max(ss + 160, Math.min(lineEnd, ss + 1600));
          segs.push({ text: chunk, start: ss, end: se });
        }
        if (cursor < line.words.length && segs.length) segs[segs.length - 1].text += line.words.slice(cursor);
        return segs.length >= 2 ? segs : null;
      }
      if (syls.length === wordsOnly.length && wordsOnly.length >= 2) {
        for (var wi = 0; wi < wordsOnly.length; wi++) {
          var ws = starts[wi];
          var we = wi < wordsOnly.length - 1 ? Math.max(ws + 130, starts[wi + 1]) : Math.max(ws + 160, Math.min(lineEnd, ws + 1600));
          segs.push({ text: wordsOnly[wi] + (wi < wordsOnly.length - 1 ? " " : ""), start: ws, end: we });
        }
        return segs;
      }
      return null;
    }

    function setCurrentLineContent(node, line, index) {
      currentWordElements = []; currentWordTimings = [];
      node.classList.remove("clp-has-word-sync", "clp-role-instrumental");
      if (!line) return;
      var w = node.querySelector(".clp-line-text");
      if (!w) { w = document.createElement("span"); w.className = "clp-line-text"; node.textContent = ""; node.appendChild(w); }
      w.textContent = "";
      if (line.isInstrumental) { node.classList.add("clp-role-instrumental"); w.textContent = "♪"; fitLineToRow(node); return; }
      var segs = buildWordSegments(line, index);
      if (!segs) { w.textContent = line.words; fitLineToRow(node); return; }
      node.classList.add("clp-has-word-sync");
      var wrap = null;
      segs.forEach(function (seg) {
        var parts = seg.text.match(/\S+|\s+/g) || [];
        var nonSpace = parts.filter(function (p) { return !/^\s+$/.test(p); }).length;
        var idx = 0, dur = Math.max(130, seg.end - seg.start);
        parts.forEach(function (part) {
          if (/^\s+$/.test(part)) { wrap = null; w.appendChild(document.createTextNode(part)); }
          else {
            if (!wrap) { wrap = document.createElement("span"); wrap.className = "clp-word-wrap"; w.appendChild(wrap); }
            var span = document.createElement("span"); span.className = "clp-word"; span.textContent = part; wrap.appendChild(span);
            var s0 = seg.start + (dur * idx) / Math.max(1, nonSpace);
            var s1 = Math.max(s0 + 130, seg.start + (dur * (idx + 1)) / Math.max(1, nonSpace));
            idx++; currentWordElements.push(span); currentWordTimings.push({ start: s0, end: s1 });
          }
        });
      });
      fitLineToRow(node);
    }

    function updateWordHighlight(position) {
      if (!currentWordElements.length) return;
      var pos = position + WORD_LEAD_MS;
      for (var i = 0; i < currentWordElements.length; i++) {
        var elW = currentWordElements[i], t = currentWordTimings[i];
        var active = pos >= t.start && pos < t.end;
        if (elW.classList.contains("clp-word-active") !== active) elW.classList.toggle("clp-word-active", active);
      }
    }

    function cancelSlideAnimation() {
      window.clearTimeout(animationTimer);
      if (transitionEndHandler) { el("clp-track").removeEventListener("transitionend", transitionEndHandler); transitionEndHandler = null; }
      isAnimating = false;
    }

    function showStatusMessage(msg) {
      var track = el("clp-track");
      cancelSlideAnimation();
      track.style.transition = "none"; track.style.transform = "translateY(0)"; track.innerHTML = "";
      currentWordElements = []; currentWordTimings = [];
      track.appendChild(createLine("", "past"));
      track.appendChild(createLine(msg, "empty"));
      track.appendChild(createLine("", "next"));
      displayedIndex = -2;
    }

    function renderWindow(index) {
      var track = el("clp-track");
      cancelSlideAnimation();
      track.style.transition = "none"; track.style.transform = "translateY(0)"; track.innerHTML = "";
      currentWordElements = []; currentWordTimings = [];
      var past = lyricAt(index - 1), cur = lyricAt(index), next = lyricAt(index + 1);
      var pNode = createLine(past ? past.words : "", "past");
      var cNode = createLine(cur ? "" : (index < 0 ? "♪" : "Geen gesynchroniseerde songtekst beschikbaar"), cur ? "current" : "empty");
      var nNode = createLine(next ? next.words : "", "next");
      track.appendChild(pNode); track.appendChild(cNode); track.appendChild(nNode);
      if (cur) setCurrentLineContent(cNode, cur, index);
      fitLineToRow(pNode); fitLineToRow(nNode);
      void track.offsetHeight;
      track.style.transition = "transform .46s cubic-bezier(.22,1,.36,1)";
      displayedIndex = index;
    }

    function advanceWindow(index) {
      var track = el("clp-track"), rows = track.children;
      if (isAnimating || rows.length !== 3) return;
      var oldPast = rows[0], oldCur = rows[1], oldNext = rows[2];
      var nLine = lyricAt(index + 1), newNext = createLine(nLine ? nLine.words : "", "next");
      isAnimating = true; window.clearTimeout(animationTimer);
      oldPast.className = "clp-line clp-role-exit";
      oldCur.className = "clp-line clp-role-past";
      var prevObj = lyricAt(index - 1); if (prevObj) setLineText(oldCur, prevObj.words);
      oldNext.className = "clp-line clp-role-current";
      var actObj = lyricAt(index); if (actObj) setCurrentLineContent(oldNext, actObj, index); else setLineText(oldNext, "♪");
      newNext.className = "clp-line clp-role-next";
      track.appendChild(newNext); fitLineToRow(newNext);
      displayedIndex = index;
      void track.offsetHeight;
      track.style.transform = "translateY(-" + getRowHeight() + "px)";
      var done = false;
      function finish() {
        if (done) return; done = true;
        track.removeEventListener("transitionend", onEnd);
        if (transitionEndHandler === onEnd) transitionEndHandler = null;
        window.clearTimeout(animationTimer);
        if (track.firstElementChild) track.removeChild(track.firstElementChild);
        track.style.transition = "none"; track.style.transform = "translateY(0)";
        void track.offsetHeight;
        track.style.transition = "transform .46s cubic-bezier(.22,1,.36,1)";
        isAnimating = false;
        updateWordHighlight(Spicetify.Player.getProgress());
      }
      function onEnd(e) { if (e.target === track && e.propertyName === "transform") finish(); }
      transitionEndHandler = onEnd;
      track.addEventListener("transitionend", onEnd);
      animationTimer = window.setTimeout(finish, 560);
    }

    function findLyricIndex(pos) {
      var idx = -1;
      for (var i = 0; i < currentLyrics.length; i++) { if (pos >= currentLyrics[i].time) idx = i; else break; }
      return idx;
    }

    function updateLyricsDisplay(position) {
      if (isLoadingLyrics) return;
      if (!currentLyrics.length) {
        var t = el("clp-track");
        if (!t.children.length || t.textContent.indexOf("Geen gesynchroniseerde songtekst beschikbaar") === -1) {
          showStatusMessage("Geen gesynchroniseerde songtekst beschikbaar");
        }
        return;
      }
      var playing = false; try { playing = Spicetify.Player.isPlaying(); } catch (e) {}
      var jumped = lastPosition >= 0 && Math.abs(position - lastPosition) > 450;
      lastPosition = position;
      if (!playing && !jumped && displayedIndex >= -1) { updateWordHighlight(position); return; }
      var index = findLyricIndex(position + (playing ? LINE_ADVANCE_LEAD_MS : 0));
      if (displayedIndex === -2) { renderWindow(index); updateWordHighlight(position); return; }
      if (index === displayedIndex) { updateWordHighlight(position); return; }
      if (index === displayedIndex + 1 && !isAnimating) advanceWindow(index);
      else if (!isAnimating || jumped) { renderWindow(index); updateWordHighlight(position); }
    }

    // --- Lyrics Fetching ---
    var LP_MIRRORS = ["https://lyricsplus.binimum.org", "https://lyricsplus.prjktla.workers.dev", "https://lyricsplus-seven.vercel.app"];

    async function fetchLyricsPlus(item, durationMs) {
      if (!item || !item.name) return null;
      var artist = (item.artists && item.artists[0] && item.artists[0].name) || "";
      if (!artist) return null;
      var params = new URLSearchParams({ title: item.name, artist: artist, source: "apple,lyricsplus,musixmatch-word,musixmatch,spotify" });
      if (item.album && item.album.name) params.set("album", item.album.name);
      if (durationMs > 0) params.set("duration", String(Math.round(durationMs / 1000)));
      for (var m = 0; m < LP_MIRRORS.length; m++) {
        var ctrl = typeof AbortController === "function" ? new AbortController() : null;
        var timer = ctrl ? window.setTimeout(function () { ctrl.abort(); }, 2800) : null;
        try {
          var res = await window.fetch(LP_MIRRORS[m] + "/v2/lyrics/get?" + params.toString(), ctrl ? { signal: ctrl.signal } : undefined);
          if (timer) window.clearTimeout(timer);
          if (!res || !res.ok) continue;
          var data = await res.json();
          if (!data || !Array.isArray(data.lyrics) || !data.lyrics.length) continue;
          var parsed = data.lyrics.map(function (line) {
            var txt = String(line.text || "").trim(), st = Number(line.time) || 0, dur = Number(line.duration) || 0;
            var segs = null;
            if (Array.isArray(line.syllabus) && line.syllabus.length >= 2) {
              var arr = [];
              for (var s = 0; s < line.syllabus.length; s++) {
                var syl = line.syllabus[s], sT = Number(syl.time), sD = Number(syl.duration), sX = String(syl.text || "");
                if (!Number.isFinite(sT) || !sX) continue;
                var nSyl = line.syllabus[s + 1];
                var sE = sD > 0 ? sT + sD : (nSyl && Number.isFinite(Number(nSyl.time)) ? Math.max(sT + 130, Number(nSyl.time)) : sT + 350);
                arr.push({ text: sX, start: sT, end: Math.max(sT + 130, sE) });
              }
              if (arr.length >= 2) segs = arr;
            }
            return { time: st, endTime: dur > 0 ? st + dur : 0, words: txt, isInstrumental: txt === "♪", syllables: [], wordSegments: segs };
          }).filter(function (l) { return Boolean(l.words); });
          if (!parsed.length || (parsed.length > 1 && !parsed.some(function (l) { return l.time > 0; }))) continue;
          return { lines: parsed, hasWordSync: parsed.some(function (l) { return Array.isArray(l.wordSegments) && l.wordSegments.length >= 2; }) };
        } catch (e) { if (timer) window.clearTimeout(timer); }
      }
      return null;
    }

    async function fetchSpotifyLyrics(trackUri) {
      var id = trackUri.split(":").pop();
      if (!id || !Spicetify.CosmosAsync) return null;
      try {
        var res = await Spicetify.CosmosAsync.get("https://spclient.wg.spotify.com/color-lyrics/v2/track/" + encodeURIComponent(id) + "?format=json&vocalRemoval=false&market=from_token");
        var lyr = res && res.lyrics;
        if (!lyr || lyr.syncType === "UNSYNCED" || !Array.isArray(lyr.lines)) return null;
        var parsed = lyr.lines.map(function (l) {
          var w = (l.words || "").trim();
          return { time: parseInt(l.startTimeMs, 10) || 0, endTime: parseInt(l.endTimeMs, 10) || 0, words: w, isInstrumental: w === "♪", syllables: Array.isArray(l.syllables) ? l.syllables : [], wordSegments: null };
        }).filter(function (l) { return Boolean(l.words); });
        if (parsed.length > 1 && !parsed.some(function (l) { return l.time > 0; })) return null;
        return { lines: parsed, hasWordSync: parsed.some(function (l) { return l.syllables.length >= 2; }) };
      } catch (e) { return null; }
    }

    async function fetchLyrics(trackUri) {
      var reqId = ++lyricsRequestId;
      isLoadingLyrics = true; currentLyrics = []; lastPosition = -1;
      showStatusMessage("Songtekst laden…");
      if (!trackUri || trackUri.indexOf("spotify:track:") !== 0) {
        isLoadingLyrics = false; showStatusMessage("Geen gesynchroniseerde songtekst beschikbaar"); return;
      }
      var item = Spicetify.Player && Spicetify.Player.data && Spicetify.Player.data.item;
      var dur = 0; try { dur = Spicetify.Player.getDuration(); } catch (e) {}
      var res = await Promise.all([fetchSpotifyLyrics(trackUri), fetchLyricsPlus(item, dur)]);
      if (reqId !== lyricsRequestId) return;
      var sp = res[0], lp = res[1];
      var chosen = (lp && lp.hasWordSync) ? lp : (sp && sp.hasWordSync) ? sp : (sp && sp.lines.length) ? sp : (lp && lp.lines.length) ? lp : null;
      currentLyrics = chosen ? chosen.lines : [];
      isLoadingLyrics = false;
      updateLyricsDisplay(Spicetify.Player.getProgress());
    }

    // --- Controls, Queue & Metadata ---
    function updateControlsState() {
      try {
        var playing = Spicetify.Player.isPlaying();
        el("clp-play").innerHTML = playing ? ICONS.pause : ICONS.play;
        el("clp-play").title = playing ? "Pauzeren" : "Afspelen";
        el("clp-play").setAttribute("aria-label", playing ? "Pauzeren" : "Afspelen");
        var shuf = !!Spicetify.Player.getShuffle();
        el("clp-shuffle").classList.toggle("active-state", shuf);
        el("clp-shuffle").setAttribute("aria-pressed", String(shuf));
        var rep = Spicetify.Player.getRepeat();
        el("clp-repeat").classList.toggle("active-state", rep > 0);
        el("clp-repeat").classList.toggle("repeat-one", rep === 2);
        var vol = el("clp-volume");
        if (typeof Spicetify.Player.getVolume === "function" && document.activeElement !== vol) vol.value = Math.round(Spicetify.Player.getVolume() * 100);
      } catch (e) {}
    }

    function extractTrackInfo(entry) {
      if (!entry) return null;
      var ctx = entry.contextTrack || entry, uri = ctx.uri || entry.uri || "", uid = ctx.uid || entry.uid || "", meta = ctx.metadata || entry.metadata || {};
      if (!uri || uri.indexOf("spotify:delimiter") === 0 || uri.indexOf("spotify:ad:") === 0 || entry.provider === "delimiter" || meta.hidden === "true" || meta.is_advertisement === "true") return null;
      var title = meta.title || entry.name || ""; if (!title) return null;
      var artist = meta.artist_name || (Array.isArray(entry.artists) ? entry.artists.map(function (a) { return a && a.name; }).filter(Boolean).join(", ") : "");
      var imgs = entry.album && entry.album.images;
      var rawCover = meta.image_xlarge_url || meta.image_url || meta.image_large_url || (imgs && imgs[0] && imgs[0].url) || "";
      return { uri: uri, uid: uid, title: title, artist: artist || "Onbekende artiest", cover: resolveImage(rawCover), provider: entry.provider || "" };
    }

    function filterValidQueueList(list, skipCurrentUri) {
      if (!Array.isArray(list)) return [];
      var out = [];
      for (var i = 0; i < list.length; i++) {
        var info = extractTrackInfo(list[i]); if (!info) continue;
        if (currentTrackUid && info.uid && info.uid === currentTrackUid) continue;
        if (skipCurrentUri && currentTrackUri && info.uri === currentTrackUri) continue;
        out.push(info); if (out.length >= 35) break;
      }
      return out;
    }

    function createQueueItemNode(info, isNow) {
      var row = document.createElement("div"); row.className = "clp-q-item" + (isNow ? " is-now" : "");
      var img = document.createElement(info.cover ? "img" : "div"); img.className = "clp-q-cover";
      if (info.cover) { img.src = info.cover; img.alt = ""; img.loading = "lazy"; }
      row.appendChild(img);
      var meta = document.createElement("div"); meta.className = "clp-q-meta";
      var n = document.createElement("div"); n.className = "clp-q-name"; n.textContent = info.title;
      var a = document.createElement("div"); a.className = "clp-q-artist"; a.textContent = info.artist;
      meta.appendChild(n); meta.appendChild(a); row.appendChild(meta);
      return row;
    }

    function renderQueuePanel(cur, queued, nextUp, rep) {
      var note = el("clp-queue-repeat-note"); if (note) note.classList.toggle("visible", rep === 2);
      var sig = [rep, cur ? (cur.uri + ":" + cur.uid) : "", queued.map(function (t) { return t.uri + ":" + t.uid; }).join(","), nextUp.slice(0, 25).map(function (t) { return t.uri + ":" + t.uid; }).join(",")].join("|");
      if (sig === lastQueueRenderKey) return;
      lastQueueRenderKey = sig;
      var c = el("clp-queue-list"); c.innerHTML = "";
      function addSec(txt) { var h = document.createElement("div"); h.className = "clp-q-section"; h.textContent = txt; c.appendChild(h); }
      if (cur) { addSec("Nu aan het spelen"); c.appendChild(createQueueItemNode(cur, true)); }
      if (queued.length) { addSec("In wachtrij"); queued.forEach(function (i) { c.appendChild(createQueueItemNode(i, false)); }); }
      if (nextUp.length) { addSec("Hierna"); nextUp.slice(0, 25).forEach(function (i) { c.appendChild(createQueueItemNode(i, false)); }); }
      if (!queued.length && !nextUp.length) { var e = document.createElement("div"); e.className = "clp-q-empty"; e.textContent = "Geen volgende nummers in de wachtrij"; c.appendChild(e); }
    }

    function applyNextTrackInfo(info) {
      nextTrack = info;
      el("clp-upnext-title").textContent = info ? info.title : "—";
      el("clp-upnext-artist").textContent = info ? info.artist : "—";
      var c = el("clp-upnext-cover");
      if (info && info.cover) { c.src = info.cover; c.style.display = "block"; }
      else { c.removeAttribute("src"); c.style.display = "none"; }
    }

    async function refreshQueueAndUpNext() {
      var rep = 0; try { rep = Spicetify.Player.getRepeat(); } catch (e) {}
      var data = Spicetify.Player.data, cur = null;
      if (data && data.item) {
        currentTrackUri = data.item.uri || currentTrackUri; currentTrackUid = data.item.uid || currentTrackUid;
        var imgs = data.item.album && data.item.album.images;
        var img = (imgs && imgs[0] && imgs[0].url) || (data.item.metadata && (data.item.metadata.image_xlarge_url || data.item.metadata.image_url)) || "";
        cur = { uri: data.item.uri, uid: data.item.uid || "", title: data.item.name || "Onbekend nummer", artist: (data.item.artists || []).map(function (a) { return a.name; }).filter(Boolean).join(", ") || "Onbekende artiest", cover: resolveImage(img) };
      }
      var queued = [], nextUp = [], ok = false;
      try {
        var api = Spicetify.Platform && Spicetify.Platform.PlayerAPI;
        if (api && typeof api.getQueue === "function") {
          var q = await api.getQueue();
          if (q) {
            if (q.current) { var ac = extractTrackInfo(q.current); if (ac) cur = ac; }
            queued = filterValidQueueList(q.queued || [], false);
            nextUp = filterValidQueueList(q.nextUp || [], false);
            ok = true;
          }
        }
      } catch (e) {}
      if (!ok) {
        try {
          if (data && Array.isArray(data.nextItems) && data.nextItems.length) nextUp = filterValidQueueList(data.nextItems, true);
          else if (Spicetify.Queue && Array.isArray(Spicetify.Queue.nextTracks)) {
            filterValidQueueList(Spicetify.Queue.nextTracks, true).forEach(function (t) { if (t.provider === "queue") queued.push(t); else nextUp.push(t); });
          }
        } catch (e) {}
      }
      applyNextTrackInfo(rep === 2 && cur ? cur : (queued[0] || nextUp[0] || null));
      if (overlay.classList.contains("queue-open")) renderQueuePanel(cur, queued, nextUp, rep);
    }

    function scheduleNextTrackSync() {
      nextTrackRefreshTimers.forEach(function (t) { window.clearTimeout(t); });
      nextTrackRefreshTimers = [window.setTimeout(refreshQueueAndUpNext, 150), window.setTimeout(refreshQueueAndUpNext, 600), window.setTimeout(refreshQueueAndUpNext, 1500)];
    }

    function updateMetadata() {
      var data = Spicetify.Player.data; if (!data || !data.item) return;
      var item = data.item;
      el("clp-title").textContent = item.name || "Onbekend nummer";
      el("clp-artist").textContent = (item.artists || []).map(function (a) { return a.name; }).filter(Boolean).join(", ");
      var imgs = item.album && item.album.images;
      var resolved = resolveImage((imgs && imgs[0] && imgs[0].url) || (item.metadata && (item.metadata.image_xlarge_url || item.metadata.image_url)) || "");
      if (resolved && resolved !== currentCoverUrl) {
        currentCoverUrl = resolved;
        var cov = el("clp-cover"); cov.classList.add("switching"); cov.src = resolved;
        window.setTimeout(function () { cov.classList.remove("switching"); }, 140);
        var glow = el("clp-bg-glow"); glow.style.backgroundImage = 'url("' + resolved + '")'; glow.classList.add("ready");
      }
      currentTrackUid = item.uid || "";
      if (item.uri && item.uri !== currentTrackUri) {
        currentTrackUri = item.uri;
        if (Spicetify.CosmosAsync) fetchLyrics(currentTrackUri); else currentTrackUri = "";
      }
      updateChristmasState(); updateControlsState(); refreshQueueAndUpNext(); scheduleNextTrackSync();
    }

    function updateUpNext(pos, dur) {
      var rem = (dur - pos) / 1000, now = Date.now(), qOpen = overlay.classList.contains("queue-open");
      if ((qOpen || (rem <= 24 && rem > 0.5)) && now - lastUpNextFetchMs > (qOpen ? 2200 : 3000)) {
        lastUpNextFetchMs = now; refreshQueueAndUpNext();
      }
      el("clp-upnext").classList.toggle("visible", rem <= 20 && rem > 0.5 && !!nextTrack);
    }

    function renderFrame(nowMs) {
      if (!overlay.classList.contains("active")) { rafId = null; return; }
      stepSnow(nowMs || performance.now());
      var pos = Spicetify.Player.getProgress(), dur = Spicetify.Player.getDuration();
      if (dur > 0) {
        el("clp-progress-fill").style.transform = "scaleX(" + Math.max(0, Math.min(1, pos / dur)) + ")";
        var cs = formatTime(pos); if (cs !== lastCurrentTimeStr) { lastCurrentTimeStr = cs; el("clp-current-time").textContent = cs; }
        var ds = formatTime(dur); if (ds !== lastDurationTimeStr) { lastDurationTimeStr = ds; el("clp-duration-time").textContent = ds; }
        updateUpNext(pos, dur);
      }
      updateLyricsDisplay(pos);
      rafId = window.requestAnimationFrame(renderFrame);
    }

    function startRenderLoop() { if (rafId === null) { snowLastTime = performance.now(); rafId = window.requestAnimationFrame(renderFrame); } }
    function stopRenderLoop() { if (rafId !== null) { window.cancelAnimationFrame(rafId); rafId = null; } }

    function toggleOverlay() {
      var opening = !overlay.classList.contains("active");
      overlay.classList.toggle("active", opening);
      syncStarActiveState(opening);
      if (opening) {
        updateMetadata();
        if (!currentLyrics.length && !isLoadingLyrics && currentTrackUri) fetchLyrics(currentTrackUri);
        handleMouseActivity(); startRenderLoop(); window.requestAnimationFrame(fitAllVisibleRows);
      } else {
        setSettingsMenuOpen(false); setQueuePanelOpen(false); stopRenderLoop();
        window.clearTimeout(mouseTimer); overlay.classList.remove("controls-visible", "idle");
        ensureStarButtonInControls();
      }
    }

    // --- Init Settings & Events ---
    applyWordSyncEnabled(wordSyncEnabled, false);
    applyWordGlow(wordGlowPct);
    applyLyricScale(lyricScalePct);
    applyBgMode(bgMode);
    applyXmasSetting(xmasSetting);

    el("clp-word-sync-toggle").addEventListener("click", function (e) { e.stopPropagation(); applyWordSyncEnabled(!wordSyncEnabled, true); });
    el("clp-word-glow").addEventListener("input", function (e) { e.stopPropagation(); applyWordGlow(this.value); });
    el("clp-font-size").addEventListener("input", function (e) { e.stopPropagation(); applyLyricScale(this.value); });
    el("clp-queue-btn").addEventListener("click", function (e) { e.stopPropagation(); setQueuePanelOpen(!overlay.classList.contains("queue-open")); });
    el("clp-queue-close").addEventListener("click", function (e) { e.stopPropagation(); setQueuePanelOpen(false); });
    el("clp-queue-panel").addEventListener("click", function (e) { e.stopPropagation(); });
    el("clp-settings-btn").addEventListener("click", function (e) { e.stopPropagation(); setSettingsMenuOpen(!el("clp-settings-menu").classList.contains("open")); });
    el("clp-settings-menu").addEventListener("click", function (e) {
      e.stopPropagation();
      var b = e.target.closest("[data-bg-option]"); if (b) { applyBgMode(b.getAttribute("data-bg-option")); return; }
      var x = e.target.closest("[data-xmas-option]"); if (x) { applyXmasSetting(x.getAttribute("data-xmas-option")); }
    });
    overlay.addEventListener("click", function () { if (el("clp-settings-menu").classList.contains("open")) setSettingsMenuOpen(false); });

    el("clp-close").addEventListener("click", toggleOverlay);
    el("clp-play").addEventListener("click", function () { Spicetify.Player.togglePlay(); window.setTimeout(updateControlsState, 100); });
    el("clp-prev").addEventListener("click", function () { Spicetify.Player.back(); });
    el("clp-next").addEventListener("click", function () { Spicetify.Player.next(); });
    el("clp-shuffle").addEventListener("click", function () { Spicetify.Player.toggleShuffle(); window.setTimeout(updateControlsState, 100); window.setTimeout(function () { updateControlsState(); refreshQueueAndUpNext(); }, 350); });
    el("clp-repeat").addEventListener("click", function () { Spicetify.Player.toggleRepeat(); window.setTimeout(function () { updateControlsState(); refreshQueueAndUpNext(); }, 120); });
    el("clp-progress-wrap").addEventListener("click", function (e) { var r = this.getBoundingClientRect(); Spicetify.Player.seek(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))); });
    el("clp-volume").addEventListener("input", function () { if (typeof Spicetify.Player.setVolume === "function") Spicetify.Player.setVolume(Number(this.value) / 100); });

    function onResize() { if (isChristmasActive) initSnowflakes(); fitAllVisibleRows(); }
    window.addEventListener("resize", onResize);

    function onKeyDown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target && (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable)) return;
      if (e.key === "Escape" && overlay.classList.contains("active")) {
        if (el("clp-settings-menu").classList.contains("open")) setSettingsMenuOpen(false);
        else if (overlay.classList.contains("queue-open")) setQueuePanelOpen(false);
        else toggleOverlay();
        return;
      }
      if ((e.key === "q" || e.key === "Q") && overlay.classList.contains("active") && !e.repeat) { setQueuePanelOpen(!overlay.classList.contains("queue-open")); return; }
      if ((e.key === "l" || e.key === "L") && !e.repeat) toggleOverlay();
    }
    document.addEventListener("keydown", onKeyDown);

    if (Spicetify.Player.addEventListener) {
      Spicetify.Player.addEventListener("songchange", updateMetadata);
      Spicetify.Player.addEventListener("onplaypause", updateControlsState);
    }

    var queueEventsUnsub = null;
    try {
      var pe = Spicetify.Platform && Spicetify.Platform.PlayerAPI && typeof Spicetify.Platform.PlayerAPI.getEvents === "function" && Spicetify.Platform.PlayerAPI.getEvents();
      if (pe && typeof pe.addListener === "function") {
        var onQ = function () { refreshQueueAndUpNext(); };
        pe.addListener("queue_update", onQ);
        queueEventsUnsub = function () { try { pe.removeListener("queue_update", onQ); } catch (e) {} };
      }
    } catch (e) {}

    ensureStarButtonInControls();
    var starCheckInterval = window.setInterval(ensureStarButtonInControls, 1500);

    window.__clpCleanup = function () {
      stopRenderLoop(); window.clearInterval(starCheckInterval); window.clearTimeout(mouseTimer);
      cancelSlideAnimation(); nextTrackRefreshTimers.forEach(function (t) { window.clearTimeout(t); });
      window.removeEventListener("resize", onResize); document.removeEventListener("keydown", onKeyDown);
      if (queueEventsUnsub) queueEventsUnsub();
      if (Spicetify.Player.removeEventListener) {
        Spicetify.Player.removeEventListener("songchange", updateMetadata);
        Spicetify.Player.removeEventListener("onplaypause", updateControlsState);
      }
      if (playbarButton && typeof playbarButton.deregister === "function") { try { playbarButton.deregister(); } catch (e) {} }
    };

    try { if (typeof Spicetify.Player.getVolume === "function") el("clp-volume").value = Math.round(Spicetify.Player.getVolume() * 100); } catch (e) {}
    console.info("[Custom Lyrics Player] loaded.");
  }

  waitForSpicetify();
})();
