# Multi-stop pickup trips

Receivers can create and manage private pickup plans at **Receiver Dashboard → Pickup trips**. Only accepted resources with a verified listing and a confirmed private pickup location are eligible. A trip supports up to 20 resources, a starting point, optional return-to-start, departure time, vehicle capacity checks, and pickup time windows.

Trip documents are stored in Firestore and readable only by their owning receiver. Firestore rules must be deployed before the Spark-compatible client can save and read trips. This mode calculates a nearest-stop order with straight-line distance estimates in the browser. It does not provide road distance, turn-by-turn directions, traffic-aware times, or actual driving ETAs. Exact coordinates are not sent to a routing service.

Marking a stop collected updates the trip and changes the matched provider listing to `COLLECTED` atomically, so it appears in the provider's Collected listing filter and dashboard after refresh. The receiver can make this update only for their accepted resource and only in the same write as the trip stop. Skipping or rescheduling changes only the trip plan; it does not release a match or write exchange analytics.

## Setup

Configure Firebase Authentication and Firestore using the existing `VITE_FIREBASE_*` web-app settings. Apply `firestore.rules` to the Firebase project for access-controlled trip persistence:

```powershell
firebase deploy --only firestore:rules --project ecoloopai-d7348
```

Run the web app:

```powershell
npm run dev
```

To use local Firebase emulators, start Auth and Firestore and set `VITE_USE_FIREBASE_EMULATORS=true` in the local environment:

```powershell
firebase emulators:start --only auth,firestore --project demo-ecoloopai
```

## Use

1. Sign in as a receiver and ensure the provider accepted your resource request.
2. Confirm the resource is verified and has a confirmed private pickup location.
3. Open **Receiver Dashboard → Pickup trips**, select eligible resources, and choose your starting location.
4. Set departure time and optional trip constraints, then choose **Plan and save trip**.
5. Review the estimated stop order and straight-line route. Use a separate navigation app to obtain driving directions.
6. Mark a pickup collected to update the provider listing too. Skipping or rescheduling only changes the trip plan and does not complete the exchange.
