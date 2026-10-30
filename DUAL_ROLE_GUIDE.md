# Dual-role accounts

EcoLoop uses one Firebase Authentication account and one Firestore `profiles/{uid}` document for each person. New provider/receiver registrations retain a legacy `role` as the initial mode and add `roles: ['provider', 'receiver']`. Both workspaces use the same UID, email, profile, and session. Receiver matching preferences and exact receiver coordinates stay in the existing private `receiver_matching_profiles/{uid}` document.

## Existing accounts and migration

No account or resource migration/deletion is required. When an existing provider or receiver signs in, the profile loader writes a `roles` array containing that user's existing participant role if the field is absent. The user's original `role`, profile data, and listings are preserved. The user can then use **Enable Receiver mode** or **Enable Provider mode** in the dashboard overview to add the other participant role. A transaction reads and merges the existing roles before updating the profile, so simultaneous activations do not discard one another.

The `role` field remains as a compatibility field for older app surfaces. Authorization uses `roles` with fallback to the legacy field. Admin remains represented by the separate legacy `role: 'admin'`; clients cannot assign or change that field, and participant role arrays reject the `admin` value.

## Rollout

1. Run `npm ci`, `npm ci --prefix functions`, `npm run typecheck`, `npm test`, `npm run build`, and `npm --prefix functions run build`.
2. Deploy the updated Firestore rules and Cloud Functions with the existing Azure DevOps/Firebase deployment pipeline before or together with the web app. The rules permit own-profile migration and participant-role activation but do not permit self-promotion to Admin.
3. No new environment variable, secret, or package is required. Existing Firebase configuration and OpenRouteService setup remain unchanged.
4. Register or sign in, open **Workspace overview**, and use either workspace. On a legacy account, enable the second mode from the overview or the dashboard mode switcher. The app does not sign out when switching.

The overview reports provider listings, active listings, pending requests and accepted exchanges separately from receiver requests, accepted requests and collected pickup stops. The current schema has no distinct transaction-history collection; accepted resource requests and pickup-trip analytics remain the source of these activity summaries. No synthetic transaction records are created.

## Authorization and tests

Route guards, Firestore rules, and callable Functions authorize participant operations against the authenticated UID and enabled roles. Admin checks remain separate. Resource requests reject the listing owner's UID, including dual-role users. Existing private receiver preferences, pickup trips, resource verification, location, matching, and request workflows remain in their existing collections/services.

Role normalization and legacy-profile compatibility are covered by `src/lib/roles.test.ts`; dual-role receiver eligibility is covered by `src/lib/matching.test.ts`. Firestore/Auth emulator integration checks cover legacy profile migration, enabling a second role, listing creation, an eligible receiver request and provider acceptance, self-request denial, Admin escalation denial, and private trip reads:

```powershell
firebase emulators:exec --only auth,firestore --project demo-ecoloopai "node scripts/test-dual-role-rules.cjs"
```
