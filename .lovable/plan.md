## Why the button isn't showing

The persistent "📋 Menu" reply keyboard is being sent, but on a throwaway `"•"` message right before the inline menu. Telegram Desktop often collapses the reply keyboard behind a small keyboard icon in the composer (next to the paperclip), especially when the last message from the bot uses an inline keyboard instead. That's why your screenshot shows only the inline buttons and no bottom "Menu" bar.

## Fix plan

1. **Attach the reply keyboard to the welcome message itself** (not a separate `"•"` message). Telegram shows the reply keyboard tied to the most recent message that carries one — so the welcome/main-menu message will bring the "📋 Menu" button up automatically.
2. **Remove the throwaway `sendPersistentKeyboard("•")` call.** Replace it with a single `sendMessage` that carries both the welcome text AND `reply_markup: persistentKeyboard(lang)`. The inline menu buttons then go out as a follow-up message.
3. **Register bot commands via `setMyCommands`** so users also get Telegram's built-in blue "Menu" button in the composer with `/menu`, `/start`, `/favorites`, `/suggest`, `/language`. This is the native Telegram menu button that always shows, independent of the reply keyboard.
4. **Handle `/menu`, `/favorites`, `/suggest`, `/language`** as text commands that open the corresponding inline menu.
5. Keep the inline menu (Football / Basketball / Favorites / Suggest / Language) as-is for in-chat navigation.

### Files to change
- `src/routes/api/public/telegram/webhook.ts` — merge persistent keyboard into the welcome message, drop the "•" send, add `/menu` + other command handlers, add a one-time `setMyCommands` call on `/start`.

### Result
- The composer will show a blue **Menu** button (Telegram-native) listing all commands.
- The bottom reply-keyboard row will show **📋 Menu** attached to the welcome message.
- Tapping either opens the inline menu with all functions.
