# Blossoming

Mobile to-do app (Expo + TypeScript) where finishing **today’s list** grows collectible **flowers** (rarity roll, streak-based unlocks). Up to **two blooms per day** if you clear the list twice. **Friends-only** weekly leaderboard (streak, then blooms since Monday) and **invite codes** work offline (AsyncStorage) and sync to Supabase when `EXPO_PUBLIC_SUPABASE_*` env vars are set (`src/lib/supabase.ts`).

## Run

```bash
cd mobile
npm install
npx expo start
```

Then open in **Expo Go** (scan the QR code from the terminal) or press **`i`** / **`a`** for a simulator.

### Why `http://localhost:8081` looks “empty” in a browser

Port **8081** is the **Metro bundler**: it serves JavaScript bundles to **Expo Go** and native simulators. It is **not** a normal marketing-style website, so opening that URL in Chrome/Safari often shows nothing useful (or only bundler/debug output).

To run the app **in the browser**, use:

```bash
npm run web
```

(or `npx expo start` and press **`w`**). Expo will print a **web** URL (often still tied to the same dev server); use **that** link for the UI in the browser.

## Product rules (implemented in `src/store/gardenStore.ts`)

- **Today’s tasks** use a local `dayKey` (`YYYY-MM-DD`). “Roll incomplete to tomorrow” moves unfinished tasks to the next day.
- **Bloom** when every **today** task is done, up to **2** per `dayKey`.
- **Streak** updates on the **first** bloom of a day only (consecutive days with at least one bloom).
- **Step-back** encouragement when a new task lowers visible progress.
- **Weekly Gardener** cosmetic badge when you lead your **friends** list (no badge if you have zero friends).

## Supabase backend (real cloud sync)

1. Create a Supabase project. In **Authentication → Providers**, enable **Anonymous** sign-ins.
2. In **SQL Editor**, run the migrations **in order**:
   - `supabase/migrations/001_bloom_schema.sql` — creates `profiles`, `tasks`, `flowers`, `friendships`, RLS, trigger, and `add_friend_by_invite` RPC.
   - `supabase/migrations/002_friend_garden_rpc.sql` — adds `get_friend_flowers` so you can open a **friend’s full flower collection** from the Socials leaderboard (friendship-gated).
3. In the Supabase dashboard: **Project Settings → API**, copy **Project URL** and **anon public** key.
4. Copy `.env.example` to `.env` in `mobile/` and set real values (not the placeholders):

   - `EXPO_PUBLIC_SUPABASE_URL` — e.g. `https://xxxx.supabase.co`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY` — the long `eyJ...` anon key

5. Restart Expo completely (`npm run web` or `npx expo start` — stop and start so env vars reload).

With env vars set, the app **signs in anonymously**, **pulls** profile/tasks/flowers/friends on launch, and **pushes** changes when you add tasks, toggle completion (including blooms), roll tasks to tomorrow, rename yourself, or add a friend by invite code. Without env vars, everything still works **offline** with AsyncStorage, and friend gardens only show the small offline preview when you tap a name.

### Testing two users (add each other as friends)

You need **two separate app identities**. Each install / device / simulator gets its own anonymous Supabase user and its own **invite code** on the Socials tab.

1. Configure **`.env`** and run migrations (see above) so friend adds hit the real backend.
2. Run **`npx expo start`** once; open the app on **two different runtimes**, for example:
   - **iOS Simulator** (`i`) and **Android Emulator** (`a`), or  
   - **Expo Go on a phone** and a **simulator**, or  
   - **Two physical devices** on the same LAN scanning the same QR.
3. On **User A**: Socials → note the **Add Code** (invite code).
4. On **User B**: Socials → **Add a Friend** → enter User A’s code → Add.
5. On **User A**: enter **User B’s** invite code the same way.

You cannot get two users from a **single** Expo Go session on one phone, or from two browser tabs that share the same storage. For **web**, use two different browsers (or one normal + one private window) and two dev URLs if needed. To “reset” and become a new anonymous user on the same device, clear the app’s storage / reinstall or use Expo’s dev menu to clear (varies by platform).

**Figma UI:** share a view-only **Figma link** (or exported frames / screenshots). The codebase is plain React Native screens; a pass can restyle them to match your file once that reference exists.

## Folder map

- `app/` — Expo Router UI (`Tasks`, `Garden`, `Friends` tabs)
- `src/domain/` — dates, plant stages, flowers/rarity, encouragement copy
- `src/store/gardenStore.ts` — Zustand + persistence
- `src/lib/` — leaderboard helpers, Supabase client stub
- `src/components/` — plant visuals, mini strip, toast
