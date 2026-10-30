const { applicationDefault, initializeApp } = require('firebase-admin/app');
const { FieldPath, getFirestore, FieldValue } = require('firebase-admin/firestore');

const projectId = process.env.FIREBASE_PROJECT_ID;
if (!projectId) {
  throw new Error('Set FIREBASE_PROJECT_ID before running the location migration.');
}

const applyChanges = process.argv.includes('--apply');
const batchSize = 200;

initializeApp({ credential: applicationDefault(), projectId });

const db = getFirestore();
const resources = db.collection('resources');
const privateLocations = db.collection('resource_private_locations');

function validCoordinates(latitude, longitude) {
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

function publicAddress(data) {
  return [data.area, data.city].filter((part) => typeof part === 'string' && part.trim()).join(', ');
}

async function migrate() {
  let cursor;
  let scanned = 0;
  let changed = 0;
  let withoutLocation = 0;

  while (true) {
    let pageQuery = resources.orderBy(FieldPath.documentId()).limit(batchSize);
    if (cursor) pageQuery = pageQuery.startAfter(cursor);
    const page = await pageQuery.get();
    if (page.empty) break;

    const batch = db.batch();
    let pendingWrites = 0;
    for (const resourceDoc of page.docs) {
      scanned += 1;
      const data = resourceDoc.data();
      const publicLocationAddress = publicAddress(data);
      const privateRef = privateLocations.doc(resourceDoc.id);
      const privateSnapshot = await privateRef.get();
      const privateData = privateSnapshot.exists ? privateSnapshot.data() : null;
      const privateCoordinatesValid = validCoordinates(privateData?.latitude, privateData?.longitude);
      const resourceCoordinatesValid = validCoordinates(data.latitude, data.longitude);
      const latitude = privateCoordinatesValid ? privateData.latitude : data.latitude;
      const longitude = privateCoordinatesValid ? privateData.longitude : data.longitude;
      const privateAddressValid =
        typeof privateData?.address === 'string' && Boolean(privateData.address.trim());
      if (
        data.location_confirmed === true &&
        privateData?.confirmed === true &&
        privateCoordinatesValid &&
        privateAddressValid &&
        validCoordinates(data.latitude, data.longitude) &&
        data.address === (publicLocationAddress || null) &&
        data.latitude === Number(privateData.latitude.toFixed(2)) &&
        data.longitude === Number(privateData.longitude.toFixed(2))
      ) {
        continue;
      }

      if (!validCoordinates(latitude, longitude)) {
        withoutLocation += 1;
        if (
          data.location_confirmed === false &&
          data.latitude == null &&
          data.longitude == null &&
          !privateSnapshot.exists
        ) {
          continue;
        }
        if (applyChanges) {
          if (privateSnapshot.exists) batch.delete(privateRef);
          batch.update(resourceDoc.ref, {
            address: publicLocationAddress || null,
            latitude: null,
            longitude: null,
            location_confirmed: false,
            updated_at: FieldValue.serverTimestamp(),
          });
          pendingWrites += 1;
        }
        changed += 1;
        continue;
      }

      const exactAddress =
        privateAddressValid
          ? privateData.address
          : typeof data.address === 'string' && data.address.trim()
            ? data.address
            : publicLocationAddress || 'Location requires owner confirmation';
      const confirmed =
        privateData?.confirmed === true &&
        privateCoordinatesValid &&
        privateAddressValid;

      if (applyChanges) {
        batch.set(privateRef, {
          address: exactAddress,
          latitude,
          longitude,
          confirmed,
          migrated_at: FieldValue.serverTimestamp(),
        });
        pendingWrites += 1;
        batch.update(resourceDoc.ref, {
          address: publicLocationAddress || null,
          latitude: Number(latitude.toFixed(2)),
          longitude: Number(longitude.toFixed(2)),
          location_confirmed: confirmed,
          updated_at: FieldValue.serverTimestamp(),
        });
        pendingWrites += 1;
      }
      changed += 1;
    }

    if (applyChanges && pendingWrites > 0) await batch.commit();
    cursor = page.docs[page.docs.length - 1];
  }

  console.log(`${applyChanges ? 'Migrated' : 'Would migrate'} ${changed} resource location(s).`);
  console.log(`Scanned ${scanned} resource(s); ${withoutLocation} had no valid coordinates.`);
  if (!applyChanges) console.log('Dry run only. Re-run with --apply to write the migration.');
}

migrate().catch((error) => {
  console.error('Resource location migration failed.', error);
  process.exitCode = 1;
});
