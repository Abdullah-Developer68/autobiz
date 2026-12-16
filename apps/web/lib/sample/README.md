# Sample data

The UI of every module is built (SPEC §1, §12), but only Modules 1, 2, 5 and 8 have a back end.
Screens for the other modules render typed sample data from this folder.

## Rules

1. One file per screen group: `lib/sample/<domain>.ts` (for example `studio.ts`, `marketing.ts`,
   `analytics.ts`). Export typed constants, not functions with side effects.
2. Types used only by the sample file stay in that file. Types the screen components also need go in
   `apps/web/types/<domain>.ts`.
3. Use the copy, numbers and names from the design exports (`designs/exports/ui_*.png` / `.html`)
   so screenshots match the designs.
4. Images come from `public/images` (`photos/`, `mascots/`, `brand/`). Do not hotlink.
5. Sample data lives in components through a store or a hook (`useStudioSample()` etc.), never through
   prop drilling.
6. Reads are local. Any **write** (save, publish, connect, generate, schedule) that belongs to an
   out-of-scope module calls the module toast instead of a fake request:

   ```ts
   import { useModuleToast } from "@/lib/sample/modules";

   const moduleToast = useModuleToast();
   moduleToast("social"); // "Arrives with Module 10 (Social publishing)"
   ```

   Local UI state (open dialogs, selected tabs, form drafts) still changes normally so the flow can be
   walked through; only the final write shows the toast.

7. Screens with a real back end (auth, workspaces, projects, chat, blueprints) never use sample data.
   They use `@autobiz/api-client` hooks, which are served by MSW in mock mode.
