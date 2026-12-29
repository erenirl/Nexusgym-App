# AGENTS.md — Nexusgym Engineering & Architecture Guidelines

## 1. Core Stack & Compatibility Rules (Strict)
- **Framework:** Expo SDK 58 (`expo@^58.0.0`, React Native `0.88`, TypeScript strict mode) with **Expo Router** file-based routing.
- **Target Platforms:** iOS (Expo Go), Android (Expo Go), and Web (`npx expo start --web`) from a **single codebase**. Everything must compile and run locally without custom native compilation (`npx expo prebuild` is NOT required for this phase).
- **Package Installation:** Always install Expo-compatible packages via `npx expo install <pkg>` to avoid SDK 58 version mismatches.
- **Approved Dependencies Only:**
  - Navigation: `expo-router`, `react-native-safe-area-context`, `react-native-screens`
  - Animations & Gestures: `react-native-reanimated`, `react-native-gesture-handler`
  - Visuals & Icons: `react-native-svg`, `lucide-react-native`, `expo-glass-effect`, `expo-linear-gradient`
  - Device Features: `expo-haptics`, `expo-camera`
  - State & Local Persistence: `zustand`, `@react-native-async-storage/async-storage`
- **Forbidden Packages (Do Not Install):**
  - Do NOT use web-only UI kits (Kokonut UI, Radix DOM, Tailwind CSS v4 web primitives).
  - Do NOT use `@shopify/react-native-skia`, `expo-sqlite` (requires WASM/COOP web config that breaks instant web preview), or native-only NFC modules (`react-native-nfc-manager`) that crash Expo Go. Build an explicit `src/services/accessAdapter.ts` interface so real CoreNFC/HCE and a remote DB can be plugged in later without touching UI components.

## 2. Visual Design System (Apple Minimalism — iOS 26 / Fitness Aesthetic)
- **Theme Engine:** Full **Light Mode** and **Dark Mode** support (defaulting to system with an instant manual toggle in Settings). Define all colors via semantic tokens in `src/theme/tokens.ts`—never hardcode hex colors inside screen components.
  - **Light Palette:** Canvas `#F2F2F7`, Elevated Card `#FFFFFF`, Secondary Surface `#E5E5EA` / `#F5F5F7`, Hairline Border `rgba(60,60,67,0.12)`, Primary Text `#000000`, Secondary Text `#6C6C70`, Accent Blue `#007AFF`, Success Green `#34C759`, Row Complete Tint `rgba(52,199,89,0.16)`, Primary Muscle Coral `#FF3B30`, Secondary Muscle Amber `#FF9500`, Warmup Amber `#FFCC00`, Failure Red `#FF3B30`.
  - **Dark Palette:** Canvas `#000000`, Elevated Card `#1C1C1E`, Secondary Surface `#2C2C2E`, Hairline Border `rgba(255,255,255,0.10)`, Primary Text `#FFFFFF`, Secondary Text `#8E8E93`, Accent Blue `#0A84FF`, Success Green `#30D158`, Row Complete Tint `rgba(48,209,88,0.18)`, Primary Muscle Coral `#FF453A`, Secondary Muscle Amber `#FF9F0A`.
- **Surfaces & Depth:** Use `expo-glass-effect` (`GlassView`) on iOS where supported, wrapped in a reusable `<GlassCard>` component that gracefully falls back to clean translucent frosted surfaces on Android and Web.
- **Typography:** Clean Apple hierarchy (`System` / SF Pro on iOS, `Roboto` on Android, `-apple-system` on Web). Always apply `fontVariant: ['tabular-nums']` to timers, weights, reps, volumes, percentages, and charts so numbers never jitter.
- **Spacing & Radii:** Generous whitespace, 16px screen horizontal padding, 16–20px card border radius, 12px input/pill radius, crisp `StyleSheet.hairlineWidth` dividers.
- **Haptics:** Wrap `expo-haptics` in a safe helper (`src/utils/haptics.ts`) that no-ops on Web and triggers light impact on set checkmarks, selection ticks on keypad/rest steppers, and notification success on PRs and gym check-ins.

## 3. Animated Exercise SVGs + Muscle Map Architecture
- Every exercise in the catalog MUST have a working, 100% offline **animated SVG demonstration** with **primary and secondary muscle overlays painted directly onto the moving anatomical figure** (`src/components/exercise/ExerciseAnimationSvg.tsx`).
- Build a clean biomechanical animation system using `react-native-svg` + `react-native-reanimated` (`useSharedValue`, `withRepeat`, `withTiming`, `useAnimatedProps`):
  - Implement at least **12 distinct articulated movement rigs** (e.g., `vertical_pull` for Chin Up/Pulldown, `horizontal_press` for Bench/Dumbbell Press, `vertical_press` for Overhead Press, `squat_lunge` for Squat/Bulgarian Split Squat, `hip_hinge` for Deadlift/RDL, `horizontal_row` for Cable/Barbell Row, `bicep_curl`, `tricep_extension`, `lateral_raise`, `leg_extension_curl`, `calf_raise`, `core_crunch`).
  - Each rig renders a clean minimalist anatomical silhouette (head, torso, articulated upper/lower limbs, and minimal gym apparatus like bar/bench/cable) AND overlays colored muscle SVG paths (`primary` in vibrant coral-red, `secondary` in soft orange/blue) that transform synchronously with the moving joints.
  - Support `playing` (boolean play/pause toggle like `image1`), `size` (`thumbnail` for active workout rows vs. `hero` for Exercise Detail), and `theme` (light/dark).
- Also build a standalone front + back **Anatomical Muscle Body Map SVG** (`src/components/body/MuscleBodyMap.tsx`) supporting two modes:
  1. **Target/Trained Mode** (`image2`, `image4`): Highlights active/trained muscles in crisp blue or coral intensity.
  2. **Recovery Heatmap Mode** (`image3`): Color-codes each muscle group by computed fatigue (`#FF453A` / `#FF9500` fatigued, `#FFD60A` recovering, `#34C759` fresh) with interactive tap-to-inspect support.

## 4. Data Architecture & Persistence Rules
- **Single Source of Truth:** Manage all state via Zustand stores persisted to `@react-native-async-storage/async-storage` (`src/store/`).
- **Relational Schema Ready for Future Cloud DB:** Use clean UUIDs, ISO-8601 timestamps, normalized IDs (`exerciseId`, `routineId`, `workoutId`, `userId`), and a `src/services/storageAdapter.ts` boundary so migrating to PostgreSQL/Supabase later requires changing only the adapter.
- **Pre-Seeded Realistic Data:** On first launch (when storage is empty), seed **6 weeks of realistic workout history** (14+ completed workouts across Push/Pull/Legs/Upper routines), 4 saved routines with target rep ranges (e.g., `8-10`, `10-12`, `6-8`), body measurements, and gym check-in entries. This guarantees charts, PRs, `PREVIOUS` columns, Muscle Recovery percentages, and the 12-week bar graph work immediately on launch.

## 5. Cross-Platform & Quality Guardrails
- Never call native-only APIs (`expo-camera` scanner, `expo-haptics`, `GlassView`) without a safe Web fallback so `npx expo start --web` works cleanly with zero runtime errors.
- Avoid `Alert.alert` for critical flows on Web—use custom Apple-style modal sheets or a cross-platform confirm helper.
- Keep components modular: no single file over ~450 lines. Extract charts, keypad, SVG rigs, and store slices into dedicated files.

## 6. Mandatory Self-Verification Before Finishing
Before declaring the task complete, you MUST run and verify all of the following:
1. `npx tsc --noEmit` — zero TypeScript errors.
2. `npx expo-doctor` (or dependency check) — no broken SDK 58 peer conflicts.
3. `npx expo export --platform web` — confirms the bundle compiles cleanly with zero Metro/Babel/Reanimated bundling errors.
4. Start the local dev server briefly or inspect all routes/imports to verify zero missing exports, broken paths, or undefined references.
5. Report exact verification outputs and exact commands to run on phone (Expo Go) and browser (`--web`).