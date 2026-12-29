(function () {
  "use strict";

  const instagram = "https://www.instagram.com/";
  const snapchat = "https://www.snapchat.com/";
  const maps = "https://www.google.com/maps/";
  const apps = [
    ["WhatsApp", "https://www.whatsapp.com/", "واتساب|واتس اب|واتس|الواتساب|الواتس اب|الواتس|whatsapp|whats app"],
    ["Telegram", "https://telegram.org/", "تيليجرام|تليجرام|التيليجرام|التليجرام|telegram"],
    ["YouTube", "https://www.youtube.com/", "يوتيوب|اليوتيوب|youtube"],
    ["Google Maps", maps, "خرائط|الخرائط|خرائط جوجل|خرائط قوقل|جوجل مابس|قوقل ماب|maps|google maps"],
    ["Apple Maps", "https://maps.apple.com/", "خرائط ابل|apple maps"],
    ["Instagram", instagram, "انستا|انستجرام|انستقرام|انستغرام|الانستجرام|الانستقرام|الانستغرام|instagram|insta"],
    ["Snapchat", snapchat, "سناب|سناب شات|سنابشات|السناب|snapchat|snap"]
  ];

  const appByAlias = new Map();
  for (const [label, url, aliases] of apps) {
    for (const alias of aliases.split("|")) {
      appByAlias.set(alias, {kind: "open", label, url});
    }
  }

  const instagramRoutes = new Set([
    "about", "accounts", "ads", "api", "challenge", "developer", "developers", "direct",
    "directory", "download", "emails", "explore", "graphql", "help", "legal", "live", "oauth",
    "p", "press", "privacy", "reel", "reels", "settings", "share", "stories", "terms", "tv", "web"
  ]);

  function key(text) {
    return text.toLowerCase().replace(/[أإآٱ]/g, "ا");
  }

  function asciiDigits(text) {
    return text.replace(/[٠-٩۰-۹]/g, digit => {
      const code = digit.charCodeAt(0);
      return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
    });
  }

  function profile(app, handle) {
    if (app?.url === instagram) {
      if (!/^(?!\.)(?!.*\.\.)(?!.*\.$)[a-z0-9_.]{1,30}$/i.test(handle)) return null;
      if (instagramRoutes.has(handle.toLowerCase())) return null;
      return {kind: "open", label: `Instagram @${handle}`, url: `${instagram}${handle}/`};
    }
    if (app?.url === snapchat) {
      if (!/^[a-z][a-z0-9._-]{1,13}[a-z0-9]$/i.test(handle) || /[._-].*[._-]/.test(handle)) return null;
      return {kind: "open", label: `Snapchat @${handle}`, url: `${snapchat}add/${handle}`};
    }
    return null;
  }

  function profileLink(text) {
    const ig = text.match(/^https:\/\/(?:www\.)?instagram\.com\/([a-z0-9_.]+)\/?$/i);
    if (ig) return profile(appByAlias.get("instagram"), ig[1]);
    const snap = text.match(/^https:\/\/(?:www\.)?snapchat\.com\/add\/([a-z0-9._-]+)\/?$/i);
    return snap ? profile(appByAlias.get("snapchat"), snap[1]) : null;
  }

  function open(text) {
    const app = appByAlias.get(key(text).replace(/\.$/, ""));
    if (app) return {...app};

    const handleOnService = text.match(/^(?:(?:حساب|بروفايل|profile) )?@([a-z0-9_.-]+) (?:على|علي|في|on) (.+)$/i);
    if (handleOnService) return profile(appByAlias.get(key(handleOnService[2])), handleOnService[1]);

    const serviceThenHandle = text.match(/^(?:(?:حساب|بروفايل|profile) )?(.+?)(?: (?:حساب|بروفايل|profile))? @([a-z0-9_.-]+)$/i);
    if (serviceThenHandle) return profile(appByAlias.get(key(serviceThenHandle[1])), serviceThenHandle[2]);

    return profileLink(text);
  }

  function dial(text) {
    const digits = asciiDigits(text);
    if (!/^(?:\+|00)?(?:\d+|\(\d+\))(?:[ -](?:\d+|\(\d+\)))*$/.test(digits)) return null;
    let number = digits.replace(/[ ()-]/g, "").replace(/^00/, "+");
    if (/^01[0125]\d{8}$/.test(number)) number = `+20${number.slice(1)}`;
    if (/^05\d{8}$/.test(number)) number = `+966${number.slice(1)}`;
    if (!/^\+[1-9]\d{7,14}$/.test(number)) return null;
    return {kind: "call", label: number, url: `tel:${number}`};
  }

  function place(text) {
    const query = asciiDigits(text);
    if (!/^[\p{L}\p{M}\d .،,'’&()/-]{2,100}$/u.test(query) || !/\p{L}/u.test(query)) return null;
    const compound = /(?:^| )(?:ثم|بعدين|بعدها|then|و?(?:افتح(?:لي)?|شغل|احذف|امسح|اتصل|كلم|دق|ابعت|ارسل|ابحث)|(?:and|or) (?:open|launch|call|dial|send|delete|search|find|where is))(?= |$)/i;
    if (compound.test(key(query.replace(/[.،,()]/g, " ").replace(/ +/g, " ")))) return null;
    return {kind: "place", label: query, url: `${maps}search/?api=1&query=${encodeURIComponent(query)}`};
  }

  function parse(raw) {
    if (typeof raw !== "string" || raw.length > 180 || /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(raw)) return null;
    if (/https?:\/\//i.test(raw) && /[?#]/.test(raw)) return null;
    let text = raw.replace(/([ء-غف-ي])[\u064b-\u0652ـ]+/g, "$1").trim().replace(/\s+/g, " ");
    text = text.replace(/[؟?!،,]+$/, "").trim();
    const request = key(text).match(/^(?:(?:لو سمحت|من فضلك|ممكن|ابغى|ابي|عايز|عاوز|please|can you) )+/);
    if (request) text = text.slice(request[0].length);

    const command = key(text);
    const opener = command.match(/^(?:افتحلي|افتح|شغل|تفتحلي|تفتح|تشغل|open|launch) (?:(?:لي )?(?:تطبيق |برنامج |the )?)/);
    if (opener) return open(text.slice(opener[0].length));

    const caller = command.match(/^(?:اتصل(?: على| علي| ب)?|كلم|دق(?: على| علي)?|call|dial) (?:(?:بالرقم|برقم|الرقم|رقم|the number|number) )?/);
    if (caller) return dial(text.slice(caller[0].length));

    const search = command.match(/^(?:ابحث في الخرائط عن|ابحث لي عن|ابحث عن|دور لي على|دورلي على|دور على|وين|فين|search (?:google )?maps for|search for|find|where is) /);
    if (search) return place(text.slice(search[0].length));

    return profileLink(text);
  }

  const core = {parse};
  if (typeof window !== "undefined") window.YasserCore = core;
  if (typeof module !== "undefined" && module.exports) module.exports = core;
})();
