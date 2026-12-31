# Customer profile selection flow

The connected app uses a shared dialog for profile verification and parental PIN setup. The rollout notes below describe the earlier chooser release.

## Experience

Customer sign-in leads to the standalone /profiles chooser, including one-profile accounts. MGTV branding, charcoal/gold surfaces, diagonal-corner avatar tiles, concise labels and lock/pencil/plus icons keep selection visual. The application navigation, footer, account settings and audio dock do not crowd the chooser. Entering profile flow pauses audio while keeping its element, queue and resume state mounted.

Selecting an unlocked profile continues directly to the validated return destination after MGTV confirms the selected profile. Selecting a protected profile keeps the chooser in place and opens a dialog with the selected avatar, profile name and six masked PIN boxes. This prompt appears even after recent parental verification. The account password remains available as a fallback. If a previously unlocked profile now needs verification, the server response opens the same dialog.

The PIN belongs to the household. Account and individual profile settings both open the same setup dialog. The account holder enters their password and the new PIN twice. The existing `/profiles/security`, `/parental-controls` and `/profiles/unlock/:id` links remain usable. A denied attempt leaves the profile unchanged. Closing with Escape, the close button or the backdrop clears the inputs and returns focus to the originating control.

Profile management and creation require current parental verification. The same dialog handles re-verification when a session’s parental authorization expires. Refund requests and protected email preference changes identify the action being confirmed. The existing API enforces identity, authorization, CSRF, version checks and idempotency. Each profile retains its individual settings and the main profile cannot be deleted.

Add appears only below the server allowance: Free/Roots 1, Rhythm 3, Gold 5, absolute maximum 5. Direct Add navigation at capacity shows an explanatory state without a creation form. Saved excess profiles remain managed according to existing API availability policy. No tier is inferred from a role or a client-stored plan. Account settings retain subscriptions, notification preferences and sign-out separately.

## Local dialog checks

The connected build was checked against an isolated local API and disposable household. The checks covered an incorrect PIN, a valid PIN, the account password fallback, direct switching, cancellation and focus return, keeping the intended destination, confirmation mismatch, replacing the PIN and unlocking with the replacement. The setup dialog was opened from Account and profile settings. Narrow layouts were checked at 320 and 390 pixels. No real PINs, refunds or email changes were used.

## Earlier chooser verification

- TypeScript and production build passed; existing HLS chunk-size warning remains.
- Safe-return/chooser-loop and profile-limit boundary checks passed. Eleven shared-session checks, existing access/playback/startup/route checks passed.
- Existing API Auth/Profile regression suites: 25 passed in an isolated test database. No backend source or schema change.
- Browser acceptance used a separate local database with fabricated Gold and Free customers, no staff grants and no provider/email jobs. Normal local and hosted accounts were untouched.
- Sign-in to chooser, protected wrong-PIN rejection, correct PIN unlock, preserved /account return destination, fresh-session password management verification, protected challenge after management, identity edit persistence, two creations from 3 to 5 profiles, Add removal and direct capacity guard passed. One-slot Free account showed no Add and selected its unlocked main profile directly.
- Main-profile settings omit deletion. Chooser, settings and parental-policy layout contained at 320/390/768/1280px; representative mobile unlock screenshot saved. Route headings receive focus. Existing reduced-motion behavior retained.
- Final-build PIN selection and password management verification rechecked after correcting an initial CSRF timing issue. Parent verification must not call identity invalidation before the next authenticated mutation.

## Boundaries

This browser pass did not reset a parental credential, execute final deletion, wait for a real five-minute proof timeout, or perform exhaustive assistive-technology testing. Existing API tests cover authorization and profile invariants; client expiry hides the editor behind re-verification. Do not describe these as newly browser-verified paths. No production email, DRM, subscription purchase or provider upload was enabled. Customer deployment is now complete; no other admin area started.


## Preview rollout

Customer commit 2c01b60d04b62597bf8fd5ebd8e340d0f1e66494 deployed READY as dpl_58B5XEWodqvmZ3LDU22fw4fLCtHF at https://mgtv-web.vercel.app. Previous rollback: a73e991 / dpl_3reGV9bTMd2c2gxK3pnc1UK9UaYh. Vercel calls this stable disposable-preview address its Production target; business production remains pending. No API, database schema, provider configuration or admin deployment changed.

Hosted acceptance: guest chooser sign-in gate; existing Gold customer login to standalone five-profile chooser; capacity label and Add omission; protected Jordan profile challenge, method switch to account password and successful selection to homepage; return to chooser, management mode and settings hub; identity editor and direct deep-link refresh. Settings contained at 390/768/1280px (document widths 380/758/1270px). Browser error log was empty. No hosted profile fields, PINs, policies, subscriptions or permissions were changed; session sign-in, parental verification and active-profile selection were the only authentication mutations. The PIN-specific, create and identity-save paths were verified locally in the earlier isolated database, not repeated against hosted records. DRM and production email remain pending.
