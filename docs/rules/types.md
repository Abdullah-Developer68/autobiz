# Rules

Store a type at the lowest level that covers every place it is used.

1. **One file:** if a type is used only inside a single file, write it in that file.
2. **One app:** if a type is used in 2 or more files of the same app, write it in that app's `types/` folder and import it from there.
   - Web: `apps/web/types/`
   - Mobile: `apps/mobile/types/`
   - Express API: `apps/api/types/`
3. **Several apps:** if a type is used by 2 or more apps (web, mobile, Express API), write it in the shared package `packages/types/` and import it from there.
4. **Move up when sharing grows:** when a type starts being used in a new file or app, move it to the correct level from rules 1-3. Never copy it.
5. **Naming:** group shared types by domain and name each file after its domain (e.g. `auth.ts`, `workspace.ts`, `blueprint.ts`, `chat.ts`).
