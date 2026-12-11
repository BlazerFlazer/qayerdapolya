import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { createHash, timingSafeEqual } from "crypto";
import { T, type Lang } from "@/lib/bot-i18n";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/telegram";
const WEBSITE_URL = "https://uzb-sports-finder.lovable.app";

let _supabase: any = null;
function db(): any {
  if (!_supabase) {
    _supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return _supabase;
}

function tg(method: string, body: unknown) {
  return fetch(`${GATEWAY_URL}/${method}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.LOVABLE_API_KEY}`,
      "X-Connection-Api-Key": process.env.TELEGRAM_API_KEY!,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  }).then((r) => r.json());
}

function deriveSecret(key: string) {
  return createHash("sha256").update(`telegram-webhook:${key}`).digest("base64url");
}
function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

type Venue = {
  id: string;
  category: "football" | "basketball";
  name: string;
  city: string;
  address: string;
  phone: string;
  price: string;
  description: string | null;
  cover_image_url: string | null;
  latitude: number | null;
  longitude: number | null;
  features: string[];
  owner_contact: string | null;
};

async function getLang(telegram_id: number): Promise<Lang> {
  const { data } = await db()
    .from("bot_users")
    .select("language")
    .eq("telegram_id", telegram_id)
    .maybeSingle();
  return ((data?.language as Lang) || "uz") as Lang;
}

async function upsertUser(from: { id: number; username?: string; first_name?: string }, lang?: Lang) {
  await db()
    .from("bot_users")
    .upsert(
      {
        telegram_id: from.id,
        username: from.username ?? null,
        first_name: from.first_name ?? null,
        ...(lang ? { language: lang } : {}),
      },
      { onConflict: "telegram_id" },
    );
}

function mainMenu(lang: Lang) {
  return {
    inline_keyboard: [
      [{ text: T.menuFootball[lang], callback_data: "menu:football" }],
      [{ text: T.menuBasketball[lang], callback_data: "menu:basketball" }],
      [{ text: T.menuMatches[lang], callback_data: "menu:matches" }],
      [
        { text: T.menuFavorites[lang], callback_data: "menu:favorites" },
        { text: T.menuSuggest[lang], callback_data: "menu:suggest" },
      ],
      [{ text: T.menuLanguage[lang], callback_data: "menu:language" }],
    ],
  };
}

function langKeyboard() {
  return {
    inline_keyboard: [
      [
        { text: "🇺🇿 O'zbek", callback_data: "lang:uz" },
        { text: "🇷🇺 Русский", callback_data: "lang:ru" },
        { text: "🇬🇧 English", callback_data: "lang:en" },
      ],
    ],
  };
}

async function sendMainMenu(chat_id: number, lang: Lang) {
  await tg("sendMessage", {
    chat_id,
    text: T.welcome[lang],
    reply_markup: mainMenu(lang),
  });
}

function persistentKeyboard(lang: Lang) {
  return {
    keyboard: [[{ text: T.menuOpen[lang] }]],
    resize_keyboard: true,
    is_persistent: true,
  };
}

async function sendWelcomeWithKeyboards(chat_id: number, lang: Lang) {
  // Attach the persistent reply keyboard directly to the welcome message —
  // Telegram binds the bottom keyboard to the latest message that carries one.
  await tg("sendMessage", {
    chat_id,
    text: T.welcome[lang],
    reply_markup: persistentKeyboard(lang),
  });
  // Follow up with the inline menu buttons.
  await tg("sendMessage", {
    chat_id,
    text: T.welcome[lang],
    reply_markup: mainMenu(lang),
  });
}

async function registerBotCommands(lang: Lang) {
  await tg("setMyCommands", {
    commands: [
      { command: "menu", description: T.menuOpen[lang] },
      { command: "football", description: T.menuFootball[lang] },
      { command: "basketball", description: T.menuBasketball[lang] },
      { command: "matches", description: T.menuMatches[lang] },
      { command: "favorites", description: T.menuFavorites[lang] },
      { command: "suggest", description: T.menuSuggest[lang] },
      { command: "language", description: T.menuLanguage[lang] },
    ],
    language_code: lang === "uz" ? "uz" : lang,
  });
}

async function sendCityList(chat_id: number, category: "football" | "basketball", lang: Lang) {
  const { data } = await db()
    .from("venues")
    .select("city")
    .eq("category", category)
    .eq("is_published", true);
  const cities = Array.from(new Set(((data as { city: string }[]) || []).map((r) => r.city))).sort();
  const rows: { text: string; callback_data: string }[][] = [];
  for (let i = 0; i < cities.length; i += 2) {
    rows.push(
      cities.slice(i, i + 2).map((c) => ({
        text: c,
        callback_data: `list:${category}:${encodeURIComponent(c)}`,
      })),
    );
  }
  rows.push([{ text: T.allCities[lang], callback_data: `list:${category}:__all__` }]);
  rows.push([{ text: T.home[lang], callback_data: "menu:home" }]);
  await tg("sendMessage", {
    chat_id,
    text: `${category === "football" ? "⚽" : "🏀"} ${T.pickCity[lang]}`,
    reply_markup: { inline_keyboard: rows },
  });
}

async function sendVenueList(chat_id: number, category: "football" | "basketball", city: string, lang: Lang) {
  let q = db()
    .from("venues")
    .select("id,name,city,price")
    .eq("category", category)
    .eq("is_published", true)
    .order("name");
  if (city !== "__all__") q = q.eq("city", city);
  const { data } = await q;
  const rows = (data as { id: string; name: string; city: string; price: string }[]) || [];
  if (rows.length === 0) {
    await tg("sendMessage", { chat_id, text: T.noResults[lang] });
    return;
  }
  const kb = rows.map((v) => [{ text: `${v.name} — ${v.city}`, callback_data: `venue:${v.id}` }]);
  kb.push([
    { text: T.back[lang], callback_data: `menu:${category}` },
    { text: T.home[lang], callback_data: "menu:home" },
  ]);
  await tg("sendMessage", {
    chat_id,
    text: `${rows.length} 📍`,
    reply_markup: { inline_keyboard: kb },
  });
}

function formatVenue(v: Venue, lang: Lang, saved: boolean) {
  const parts = [
    `<b>${escapeHtml(v.name)}</b>`,
    `📍 <b>${T.address[lang]}:</b> ${escapeHtml(v.city)}, ${escapeHtml(v.address)}`,
    `💰 <b>${T.price[lang]}:</b> ${escapeHtml(v.price)}`,
    `📞 <b>${T.phone[lang]}:</b> ${escapeHtml(v.phone)}`,
  ];
  if (v.features && v.features.length > 0) {
    parts.push(`✨ <b>${T.features[lang]}:</b> ${v.features.map(escapeHtml).join(", ")}`);
  }
  if (v.description) parts.push("", escapeHtml(v.description));
  const kb: { text: string; url?: string; callback_data?: string; switch_inline_query?: string }[][] = [];
  // Telegram inline buttons don't accept `tel:` URLs — use a callback that
  // pops the number up so the user can copy/tap it.
  kb.push([{ text: T.call[lang], callback_data: `call:${v.id}` }]);

  // Map navigation — prefer coordinates, fall back to address query.
  const hasCoords = v.latitude != null && v.longitude != null;
  const q = encodeURIComponent(`${v.name}, ${v.address}, ${v.city}`);
  const gmaps = hasCoords
    ? `https://www.google.com/maps/dir/?api=1&destination=${v.latitude},${v.longitude}`
    : `https://www.google.com/maps/search/?api=1&query=${q}`;
  const ymaps = hasCoords
    ? `https://yandex.com/maps/?rtext=~${v.latitude},${v.longitude}&rtt=auto`
    : `https://yandex.com/maps/?text=${q}`;
  kb.push([
    { text: T.navGoogle[lang], url: gmaps },
    { text: T.navYandex[lang], url: ymaps },
  ]);
  if (hasCoords) {
    kb.push([{ text: T.location[lang], callback_data: `loc:${v.id}` }]);
  }
  const row2: any[] = [
    { text: saved ? T.unsave[lang] : T.save[lang], callback_data: `${saved ? "unsave" : "save"}:${v.id}` },
    { text: T.share[lang], switch_inline_query: `${v.name} — ${v.city}` },
  ];
  kb.push(row2);
  if (v.owner_contact) {
    const oc = v.owner_contact.trim();
    // Only add owner contact button when we have a valid https/tg URL —
    // Telegram inline buttons reject tel:.
    if (oc.startsWith("@")) {
      kb.push([{ text: T.contactOwner[lang], url: `https://t.me/${oc.slice(1)}` }]);
    } else if (oc.startsWith("http")) {
      kb.push([{ text: T.contactOwner[lang], url: oc }]);
    }
  }
  return { text: parts.join("\n"), keyboard: { inline_keyboard: kb } };
}

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function sendVenue(chat_id: number, venue_id: string, telegram_id: number, lang: Lang) {
  const { data: v } = await db().from("venues").select("*").eq("id", venue_id).maybeSingle();
  if (!v) {
    await tg("sendMessage", { chat_id, text: T.noResults[lang] });
    return;
  }
  const venue = v as unknown as Venue;
  const { data: fav } = await db()
    .from("favorites")
    .select("id")
    .eq("telegram_id", telegram_id)
    .eq("venue_id", venue_id)
    .maybeSingle();
  const { text, keyboard } = formatVenue(venue, lang, !!fav);
  if (venue.cover_image_url) {
    await tg("sendPhoto", {
      chat_id,
      photo: venue.cover_image_url,
      caption: text,
      parse_mode: "HTML",
      reply_markup: keyboard,
    });
  } else {
    await tg("sendMessage", { chat_id, text, parse_mode: "HTML", reply_markup: keyboard });
  }
}

async function sendFavorites(chat_id: number, telegram_id: number, lang: Lang) {
  const { data } = await db()
    .from("favorites")
    .select("venue:venues(id,name,city,category)")
    .eq("telegram_id", telegram_id);
  const rows = ((data as any[]) || []).map((r) => r.venue).filter(Boolean);
  if (rows.length === 0) {
    await tg("sendMessage", { chat_id, text: T.favoritesEmpty[lang] });
    return;
  }
  const kb = rows.map((v: any) => [
    { text: `${v.category === "football" ? "⚽" : "🏀"} ${v.name} — ${v.city}`, callback_data: `venue:${v.id}` },
  ]);
  await tg("sendMessage", {
    chat_id,
    text: `⭐ ${rows.length}`,
    reply_markup: { inline_keyboard: kb },
  });
}

// ================= Matches feature =================

const MATCH_CITIES = [
  "Tashkent",
  "Samarkand",
  "Bukhara",
  "Andijan",
  "Namangan",
  "Fergana",
  "Nukus",
  "Termez",
];
const MATCH_CATS: ("football" | "basketball")[] = ["football", "basketball"];
const MATCH_PLAYERS = [2, 4, 6, 8, 10];

function matchSlots(lang: Lang) {
  // Six upcoming slot presets: today 18/20, tomorrow 10/18/20, day after 18
  const now = new Date();
  function at(dayOffset: number, hour: number) {
    const d = new Date(now);
    d.setDate(d.getDate() + dayOffset);
    d.setHours(hour, 0, 0, 0);
    return d;
  }
  const day = (o: number) =>
    o === 0 ? T.matchToday[lang] : o === 1 ? T.matchTomorrow[lang] : T.matchDayAfter[lang];
  const raw: { d: Date; label: string }[] = [
    { d: at(0, 18), label: `${day(0)} 18:00` },
    { d: at(0, 20), label: `${day(0)} 20:00` },
    { d: at(1, 10), label: `${day(1)} 10:00` },
    { d: at(1, 18), label: `${day(1)} 18:00` },
    { d: at(1, 20), label: `${day(1)} 20:00` },
    { d: at(2, 18), label: `${day(2)} 18:00` },
  ];
  // Filter out slots in the past
  return raw.filter((s) => s.d.getTime() > now.getTime() + 5 * 60 * 1000);
}

function fmtWhen(iso: string, lang: Lang) {
  const d = new Date(iso);
  const now = new Date();
  const same = d.toDateString() === now.toDateString();
  const tomorrow = new Date(now.getTime() + 86400000).toDateString() === d.toDateString();
  const t = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  if (same) return `${T.matchToday[lang]} ${t}`;
  if (tomorrow) return `${T.matchTomorrow[lang]} ${t}`;
  return `${d.getDate()}.${d.getMonth() + 1} ${t}`;
}

async function sendMatchesList(chat_id: number, telegram_id: number, lang: Lang) {
  const { data } = await db()
    .from("matches")
    .select("*, match_participants(id, telegram_id, display_name)")
    .eq("status", "open")
    .gt("scheduled_at", new Date().toISOString())
    .order("scheduled_at", { ascending: true })
    .limit(20);
  const rows = (data as any[]) || [];

  await tg("sendMessage", {
    chat_id,
    text: T.matchesTitle[lang],
    reply_markup: {
      inline_keyboard: [
        [{ text: T.matchCreate[lang], callback_data: "mk:cat" }],
        [{ text: T.home[lang], callback_data: "menu:home" }],
      ],
    },
  });

  if (rows.length === 0) {
    await tg("sendMessage", { chat_id, text: T.matchesEmpty[lang] });
    return;
  }

  for (const m of rows) {
    const players = m.match_participants ?? [];
    const count = players.length;
    const spots = Math.max(0, m.players_needed - count);
    const isHost = m.host_kind === "bot" && Number(m.host_telegram_id) === Number(telegram_id);
    const joined = players.some((p: any) => Number(p.telegram_id) === Number(telegram_id));
    const emoji = m.category === "football" ? "⚽" : "🏀";
    const lines = [
      `${emoji} <b>${escapeHtml(m.city)}</b> · ${escapeHtml(fmtWhen(m.scheduled_at, lang))}`,
      `👤 ${T.matchHostedBy[lang]}: ${escapeHtml(m.host_name)}`,
      `🎯 ${spots}/${m.players_needed} ${T.matchSpotsLeft[lang]}`,
    ];
    if (m.notes) lines.push(`📝 ${escapeHtml(m.notes)}`);
    if (players.length > 0)
      lines.push(`👥 ${players.map((p: any) => escapeHtml(p.display_name)).join(", ")}`);

    const btns: any[] = [];
    if (isHost) {
      btns.push({ text: T.matchCancel[lang], callback_data: `mx:${m.id}` });
    } else if (joined) {
      btns.push({ text: T.matchLeave[lang], callback_data: `ml:${m.id}` });
    } else if (spots === 0) {
      btns.push({ text: T.matchFull[lang], callback_data: `mj:${m.id}` });
    } else {
      btns.push({ text: T.matchJoin[lang], callback_data: `mj:${m.id}` });
    }

    await tg("sendMessage", {
      chat_id,
      text: lines.join("\n"),
      parse_mode: "HTML",
      reply_markup: { inline_keyboard: [btns] },
    });
  }
}

async function sendMkPickCategory(chat_id: number, lang: Lang) {
  await tg("sendMessage", {
    chat_id,
    text: T.matchPickSport[lang],
    reply_markup: {
      inline_keyboard: [
        [
          { text: "⚽ " + T.menuFootball[lang].replace(/^\W+\s?/, ""), callback_data: "mk:c:0" },
          { text: "🏀 " + T.menuBasketball[lang].replace(/^\W+\s?/, ""), callback_data: "mk:c:1" },
        ],
        [{ text: T.home[lang], callback_data: "menu:home" }],
      ],
    },
  });
}

async function sendMkPickCity(chat_id: number, lang: Lang, catIdx: number) {
  const rows: any[][] = [];
  for (let i = 0; i < MATCH_CITIES.length; i += 2) {
    rows.push(
      MATCH_CITIES.slice(i, i + 2).map((c, k) => ({
        text: c,
        callback_data: `mk:w:${catIdx}:${i + k}`,
      })),
    );
  }
  rows.push([{ text: T.back[lang], callback_data: "menu:matches" }]);
  await tg("sendMessage", { chat_id, text: T.matchPickCity[lang], reply_markup: { inline_keyboard: rows } });
}

async function sendMkPickWhen(chat_id: number, lang: Lang, catIdx: number, cityIdx: number) {
  const slots = matchSlots(lang);
  const rows = slots.map((s, i) => [
    { text: s.label, callback_data: `mk:p:${catIdx}:${cityIdx}:${i}` },
  ]);
  rows.push([{ text: T.back[lang], callback_data: `mk:c:${catIdx}` }]);
  await tg("sendMessage", { chat_id, text: T.matchPickWhen[lang], reply_markup: { inline_keyboard: rows } });
}

async function sendMkPickPlayers(chat_id: number, lang: Lang, catIdx: number, cityIdx: number, slotIdx: number) {
  const rows = [
    MATCH_PLAYERS.map((n, i) => ({
      text: String(n),
      callback_data: `mk:go:${catIdx}:${cityIdx}:${slotIdx}:${i}`,
    })),
    [{ text: T.back[lang], callback_data: `mk:w:${catIdx}:${cityIdx}` }],
  ];
  await tg("sendMessage", { chat_id, text: T.matchPickPlayers[lang], reply_markup: { inline_keyboard: rows } });
}

async function createBotMatch(
  from: { id: number; username?: string; first_name?: string },
  catIdx: number,
  cityIdx: number,
  slotIdx: number,
  playersIdx: number,
  lang: Lang,
): Promise<{ ok: boolean; error?: string }> {
  const slots = matchSlots(lang);
  if (!slots[slotIdx]) return { ok: false, error: "Slot expired" };
  const category = MATCH_CATS[catIdx];
  const city = MATCH_CITIES[cityIdx];
  const players = MATCH_PLAYERS[playersIdx];
  const host_name = from.first_name || from.username || `Player ${from.id}`;

  // rate limit: max 5 open matches per telegram host
  const { count } = await db()
    .from("matches")
    .select("*", { count: "exact", head: true })
    .eq("host_kind", "bot")
    .eq("host_telegram_id", from.id)
    .eq("status", "open");
  if ((count ?? 0) >= 5) return { ok: false, error: T.matchLimitHit[lang] };

  const { data: inserted, error } = await db()
    .from("matches")
    .insert({
      host_kind: "bot",
      host_telegram_id: from.id,
      host_name,
      category,
      city,
      scheduled_at: slots[slotIdx].d.toISOString(),
      players_needed: players,
      contact: from.username ? `@${from.username}` : null,
    })
    .select("id")
    .single();
  if (error) return { ok: false, error: error.message };
  await db().from("match_participants").insert({
    match_id: inserted.id,
    participant_kind: "bot",
    telegram_id: from.id,
    display_name: host_name,
  });
  return { ok: true };
}

async function botJoinMatch(from: { id: number; username?: string; first_name?: string }, match_id: string) {
  const display = from.first_name || from.username || `Player ${from.id}`;
  const { error } = await db().from("match_participants").insert({
    match_id,
    participant_kind: "bot",
    telegram_id: from.id,
    display_name: display,
  });
  if (error && !String(error.message).toLowerCase().includes("duplicate")) throw error;
}

async function botLeaveMatch(telegram_id: number, match_id: string) {
  await db()
    .from("match_participants")
    .delete()
    .eq("match_id", match_id)
    .eq("telegram_id", telegram_id);
}

async function botCancelMatch(telegram_id: number, match_id: string) {
  await db()
    .from("matches")
    .update({ status: "cancelled" })
    .eq("id", match_id)
    .eq("host_telegram_id", telegram_id)
    .eq("host_kind", "bot");
}

async function handleUpdate(update: any) {
  const msg = update.message ?? update.edited_message;
  const cq = update.callback_query;

  if (cq) {
    const from = cq.from;
    const chat_id = cq.message?.chat?.id;
    const data: string = cq.data ?? "";
    await upsertUser(from);
    let lang = await getLang(from.id);

    if (data.startsWith("lang:")) {
      lang = data.slice(5) as Lang;
      await upsertUser(from, lang);
      await tg("answerCallbackQuery", { callback_query_id: cq.id, text: T.langChanged[lang] });
      await sendMainMenu(chat_id, lang);
      return;
    }
    if (data.startsWith("menu:")) {
      const which = data.slice(5);
      await tg("answerCallbackQuery", { callback_query_id: cq.id });
      if (which === "home") await sendMainMenu(chat_id, lang);
      else if (which === "football" || which === "basketball")
        await sendCityList(chat_id, which, lang);
      else if (which === "favorites") await sendFavorites(chat_id, from.id, lang);
      else if (which === "matches") await sendMatchesList(chat_id, from.id, lang);
      else if (which === "language")
        await tg("sendMessage", { chat_id, text: T.chooseLanguage[lang], reply_markup: langKeyboard() });
      else if (which === "suggest")
        await tg("sendMessage", {
          chat_id,
          text: T.suggestPrompt[lang],
          reply_markup: {
            inline_keyboard: [
              [{ text: T.openWebsite[lang], url: `${WEBSITE_URL}/suggest` }],
              [{ text: T.home[lang], callback_data: "menu:home" }],
            ],
          },
        });
      return;
    }
    if (data.startsWith("list:")) {
      const [, cat, city] = data.split(":");
      await tg("answerCallbackQuery", { callback_query_id: cq.id });
      await sendVenueList(chat_id, cat as "football" | "basketball", decodeURIComponent(city), lang);
      return;
    }
    if (data.startsWith("venue:")) {
      const id = data.slice(6);
      await tg("answerCallbackQuery", { callback_query_id: cq.id });
      await sendVenue(chat_id, id, from.id, lang);
      return;
    }
    if (data.startsWith("save:") || data.startsWith("unsave:")) {
      const [action, id] = data.split(":");
      if (action === "save") {
        await db().from("favorites").upsert({ telegram_id: from.id, venue_id: id }, { onConflict: "telegram_id,venue_id" });
        await tg("answerCallbackQuery", { callback_query_id: cq.id, text: T.saved[lang] });
      } else {
        await db().from("favorites").delete().eq("telegram_id", from.id).eq("venue_id", id);
        await tg("answerCallbackQuery", { callback_query_id: cq.id, text: T.removed[lang] });
      }
      return;
    }
    if (data.startsWith("loc:")) {
      const id = data.slice(4);
      const { data: v } = await db().from("venues").select("latitude,longitude,name").eq("id", id).maybeSingle();
      await tg("answerCallbackQuery", { callback_query_id: cq.id });
      if (v && (v as any).latitude != null) {
        await tg("sendLocation", { chat_id, latitude: (v as any).latitude, longitude: (v as any).longitude });
      }
      return;
    }
    if (data.startsWith("call:")) {
      const id = data.slice(5);
      const { data: v } = await db().from("venues").select("phone,name").eq("id", id).maybeSingle();
      const phone = (v as any)?.phone ?? "";
      await tg("answerCallbackQuery", {
        callback_query_id: cq.id,
        text: phone ? `📞 ${phone}` : "—",
        show_alert: true,
      });
      return;
    }
    // ============ Matches ============
    if (data === "mk:cat") {
      await tg("answerCallbackQuery", { callback_query_id: cq.id });
      await sendMkPickCategory(chat_id, lang);
      return;
    }
    if (data.startsWith("mk:c:")) {
      const [, , catIdx] = data.split(":");
      await tg("answerCallbackQuery", { callback_query_id: cq.id });
      await sendMkPickCity(chat_id, lang, Number(catIdx));
      return;
    }
    if (data.startsWith("mk:w:")) {
      const [, , catIdx, cityIdx] = data.split(":");
      await tg("answerCallbackQuery", { callback_query_id: cq.id });
      await sendMkPickWhen(chat_id, lang, Number(catIdx), Number(cityIdx));
      return;
    }
    if (data.startsWith("mk:p:")) {
      const [, , catIdx, cityIdx, slotIdx] = data.split(":");
      await tg("answerCallbackQuery", { callback_query_id: cq.id });
      await sendMkPickPlayers(chat_id, lang, Number(catIdx), Number(cityIdx), Number(slotIdx));
      return;
    }
    if (data.startsWith("mk:go:")) {
      const [, , catIdx, cityIdx, slotIdx, pIdx] = data.split(":");
      const res = await createBotMatch(from, Number(catIdx), Number(cityIdx), Number(slotIdx), Number(pIdx), lang);
      await tg("answerCallbackQuery", {
        callback_query_id: cq.id,
        text: res.ok ? T.matchCreated[lang] : (res.error ?? "Error"),
        show_alert: !res.ok,
      });
      if (res.ok) await sendMatchesList(chat_id, from.id, lang);
      return;
    }
    if (data.startsWith("mj:")) {
      const id = data.slice(3);
      try {
        await botJoinMatch(from, id);
        await tg("answerCallbackQuery", { callback_query_id: cq.id, text: T.matchJoined[lang] });
      } catch (e: any) {
        await tg("answerCallbackQuery", { callback_query_id: cq.id, text: e.message ?? "Error", show_alert: true });
      }
      await sendMatchesList(chat_id, from.id, lang);
      return;
    }
    if (data.startsWith("ml:")) {
      const id = data.slice(3);
      await botLeaveMatch(from.id, id);
      await tg("answerCallbackQuery", { callback_query_id: cq.id, text: T.matchLeft[lang] });
      await sendMatchesList(chat_id, from.id, lang);
      return;
    }
    if (data.startsWith("mx:")) {
      const id = data.slice(3);
      await botCancelMatch(from.id, id);
      await tg("answerCallbackQuery", { callback_query_id: cq.id, text: T.matchCancelled[lang] });
      await sendMatchesList(chat_id, from.id, lang);
      return;
    }
    await tg("answerCallbackQuery", { callback_query_id: cq.id });
    return;
  }

  if (!msg?.chat?.id) return;
  const chat_id = msg.chat.id;
  const from = msg.from;
  await upsertUser(from);
  const lang = await getLang(from.id);
  const text: string = msg.text ?? "";

  if (text.startsWith("/start")) {
    await registerBotCommands(lang);
    await tg("sendMessage", { chat_id, text: T.chooseLanguage[lang], reply_markup: langKeyboard() });
    await sendWelcomeWithKeyboards(chat_id, lang);
    return;
  }
  if (text.startsWith("/menu")) {
    await sendWelcomeWithKeyboards(chat_id, lang);
    return;
  }
  if (text.startsWith("/football")) {
    await sendCityList(chat_id, "football", lang);
    return;
  }
  if (text.startsWith("/basketball")) {
    await sendCityList(chat_id, "basketball", lang);
    return;
  }
  if (text.startsWith("/matches")) {
    await sendMatchesList(chat_id, from.id, lang);
    return;
  }
  if (text.startsWith("/favorites")) {
    await sendFavorites(chat_id, from.id, lang);
    return;
  }
  if (text.startsWith("/suggest")) {
    await tg("sendMessage", {
      chat_id,
      text: T.suggestPrompt[lang],
      reply_markup: {
        inline_keyboard: [[{ text: T.openWebsite[lang], url: `${WEBSITE_URL}/suggest` }]],
      },
    });
    return;
  }
  if (text.startsWith("/language")) {
    await tg("sendMessage", { chat_id, text: T.chooseLanguage[lang], reply_markup: langKeyboard() });
    return;
  }
  if (text === T.menuOpen[lang] || text === "📋 Menyu" || text === "📋 Меню" || text === "📋 Menu") {
    await sendMainMenu(chat_id, lang);
    return;
  }
  if (text === T.menuFootball[lang] || text === "⚽ Futbol maydonlari" || text === "⚽ Football fields" || text === "⚽ Футбольные поля") {
    await sendCityList(chat_id, "football", lang);
    return;
  }
  if (text === T.menuBasketball[lang] || text === "🏀 Basketbol maydonchalari" || text === "🏀 Basketball courts" || text === "🏀 Баскетбольные площадки") {
    await sendCityList(chat_id, "basketball", lang);
    return;
  }
  if (text === T.menuFavorites[lang] || text.includes("Saqlanganlar") || text.includes("Favorites") || text.includes("Избранное")) {
    await sendFavorites(chat_id, from.id, lang);
    return;
  }
  if (text === T.menuSuggest[lang] || text.includes("Taklif") || text.includes("Suggest") || text.includes("Предложить")) {
    await tg("sendMessage", {
      chat_id,
      text: T.suggestPrompt[lang],
      reply_markup: {
        inline_keyboard: [[{ text: T.openWebsite[lang], url: `${WEBSITE_URL}/suggest` }]],
      },
    });
    return;
  }
  if (text === T.menuLanguage[lang] || text.includes("Til") || text.includes("Язык") || text.includes("Language")) {
    await tg("sendMessage", { chat_id, text: T.chooseLanguage[lang], reply_markup: langKeyboard() });
    return;
  }
  await sendMainMenu(chat_id, lang);
}

export const Route = createFileRoute("/api/public/telegram/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apiKey = process.env.TELEGRAM_API_KEY;
        if (!apiKey) return new Response("Not configured", { status: 500 });
        const expected = deriveSecret(apiKey);
        const provided = request.headers.get("x-telegram-bot-api-secret-token") ?? "";
        if (!safeEqual(provided, expected)) return new Response("Unauthorized", { status: 401 });
        const update = await request.json();
        try {
          await handleUpdate(update);
        } catch (e) {
          console.error("Telegram handler error:", e);
        }
        return Response.json({ ok: true });
      },
      GET: async () => Response.json({ ok: true, status: "webhook alive" }),
    },
  },
});