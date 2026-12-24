<template>
  <!-- Símbolos desenhados uma vez; AppIcon referencia cada um por <use>. -->
  <svg
    class="absolute size-0 overflow-hidden"
    aria-hidden="true"
    focusable="false"
  >
    <symbol
      id="icon-qr"
      viewBox="0 0 24 24"
    ><rect
      x="3"
      y="3"
      width="7"
      height="7"
      rx="1.5"
    /><rect
      x="14"
      y="3"
      width="7"
      height="7"
      rx="1.5"
    /><rect
      x="3"
      y="14"
      width="7"
      height="7"
      rx="1.5"
    /><path d="M14 14h3v3h-3zM20 14v.01M17 20h4M14 20v.01" /></symbol>
    <symbol
      id="icon-download"
      viewBox="0 0 24 24"
    ><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></symbol>
    <symbol
      id="icon-history"
      viewBox="0 0 24 24"
    ><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></symbol>
    <symbol
      id="icon-trash"
      viewBox="0 0 24 24"
    ><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></symbol>
    <symbol
      id="icon-retry"
      viewBox="0 0 24 24"
    ><path d="M20 12a8 8 0 1 1-2.3-5.7L20 8" /><path d="M20 3v5h-5" /></symbol>
    <symbol
      id="icon-alert"
      viewBox="0 0 24 24"
    ><circle
      cx="12"
      cy="12"
      r="9"
    /><path d="M12 7.5v5.5M12 16.5v.01" /></symbol>
    <symbol
      id="icon-check"
      viewBox="0 0 24 24"
    ><circle
      cx="12"
      cy="12"
      r="9"
    /><path d="M8 12.5l2.8 2.8L16.5 9.5" /></symbol>
    <symbol
      id="icon-wifi-off"
      viewBox="0 0 24 24"
    ><path d="M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0M12 19h.01M3 3l18 18" /></symbol>
    <symbol
      id="icon-clock"
      viewBox="0 0 24 24"
    ><circle
      cx="12"
      cy="12"
      r="9"
    /><path d="M12 7v5l3 2" /></symbol>
    <symbol
      id="icon-cloud"
      viewBox="0 0 24 24"
    ><path d="M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19.5 10 4 4 0 0 1 18 18z" /><path d="M12 11v3M12 16.5v.01" /></symbol>
    <symbol
      id="icon-plus"
      viewBox="0 0 24 24"
    ><path d="M12 5v14M5 12h14" /></symbol>
    <symbol
      id="icon-edit"
      viewBox="0 0 24 24"
    ><path d="M4 20h4L19 9a2.83 2.83 0 0 0-4-4L4 16v4zM13.5 6.5l4 4" /></symbol>
    <symbol
      id="icon-share"
      viewBox="0 0 24 24"
    >
      <circle
        cx="18"
        cy="5"
        r="2.6"
      />
      <circle
        cx="6"
        cy="12"
        r="2.6"
      />
      <circle
        cx="18"
        cy="19"
        r="2.6"
      />
      <path d="M8.3 10.7l7.4-4.4M8.3 13.3l7.4 4.4" />
    </symbol>
    <symbol
      id="icon-close"
      viewBox="0 0 24 24"
    ><path d="M6 6l12 12M18 6L6 18" /></symbol>
    <symbol
      id="icon-help"
      viewBox="0 0 24 24"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
      />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.7 2.2c-.8.4-1.2 1-1.2 1.8M12 16.5v.01" />
    </symbol>
    <symbol
      id="icon-text"
      viewBox="0 0 24 24"
    ><path d="M5 7V5h14v2M12 5v14M9 19h6" /></symbol>
    <symbol
      id="icon-link"
      viewBox="0 0 24 24"
    ><path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1" /></symbol>
    <symbol
      id="icon-wifi"
      viewBox="0 0 24 24"
    ><path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.7 16a5 5 0 0 1 6.6 0M12 19.5h.01" /></symbol>
    <symbol
      id="icon-eye"
      viewBox="0 0 24 24"
    ><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle
      cx="12"
      cy="12"
      r="3"
    /></symbol>
    <symbol
      id="icon-eye-off"
      viewBox="0 0 24 24"
    ><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM4 4l16 16" /></symbol>
    <symbol
      id="icon-shield"
      viewBox="0 0 24 24"
    ><path d="M12 3l7.5 3v5.5c0 4.5-3 8-7.5 9.5-4.5-1.5-7.5-5-7.5-9.5V6z" /></symbol>
    <symbol
      id="icon-pix"
      viewBox="0 0 24 24"
    ><rect
      x="2.5"
      y="6"
      width="19"
      height="12"
      rx="2.5"
    /><circle
      cx="12"
      cy="12"
      r="2.7"
    /><path d="M6 12h.01M18 12h.01" /></symbol>
    <symbol
      id="icon-user"
      viewBox="0 0 24 24"
    ><circle
      cx="12"
      cy="8"
      r="4"
    /><path d="M4 20.5a8 8 0 0 1 16 0" /></symbol>
    <symbol
      id="icon-app"
      viewBox="0 0 24 24"
    ><rect
      x="6.5"
      y="2.5"
      width="11"
      height="19"
      rx="2.5"
    /><path d="M12 7.5v6M9.5 11.5l2.5 2.5 2.5-2.5M10.5 18h3" /></symbol>
    <symbol
      id="icon-chat"
      viewBox="0 0 24 24"
    ><path d="M3.5 20.5l1.4-4.6a8.5 8.5 0 1 1 3.3 3.2zM8.5 10.5h7M8.5 14h4.5" /></symbol>
    <symbol
      id="icon-spark"
      viewBox="0 0 24 24"
    ><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.7 1.9 1.8.7-1.8.7L19 21l-.7-1.7-1.8-.7 1.8-.7z" /></symbol>
  </svg>
</template>

