const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { initializeApp, deleteApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

const projectId = process.env.GCLOUD_PROJECT || 'demo-ecoloopai';
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
const documentsUrl = `http://${firestoreHost}/v1/projects/${projectId}/databases/(default)/documents`;
const authUrl = `http://${authHost}/identitytoolkit.googleapis.com/v1/accounts`;
const key = 'fake-api-key';
const timestamp = new Date().toISOString();

function fields(values) {
  return Object.fromEntries(Object.entries(values).map(([name, value]) => [name, encode(value)]));
}

function encode(value) {
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') return { integerValue: String(value) };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encode) } };
  return { nullValue: null };
}

async function api(url, { token, method = 'GET', body } = {}) {
  const response = await fetch(url, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await response.json().catch(() => ({}));
  return { status: response.status, data };
}

async function createUser() {
  const unique = randomUUID();
  const response = await api(`${authUrl}:signUp?key=${key}`, {
    method: 'POST',
    body: {
      email: `dual-role-${unique}@example.test`,
      password: 'Test-password!2026',
      returnSecureToken: true,
    },
  });
  assert.equal(response.status, 200, `Auth emulator sign-up failed: ${JSON.stringify(response.data)}`);
  const login = await api(`${authUrl}:signInWithPassword?key=${key}`, {
    method: 'POST',
    body: {
      email: response.data.email,
      password: 'Test-password!2026',
      returnSecureToken: true,
    },
  });
  assert.equal(login.status, 200, `Auth emulator login failed: ${JSON.stringify(login.data)}`);
  return { uid: response.data.localId, token: login.data.idToken };
}

async function writeDocument(path, token, data, updateFields) {
  const suffix = updateFields
    ? `?${new URLSearchParams(updateFields.map((field) => ['updateMask.fieldPaths', field]))}`
    : '';
  return api(`${documentsUrl}/${path}${suffix}`, {
    token,
    method: 'PATCH',
    body: { fields: fields(data) },
  });
}

async function readDocument(path, token) {
  return api(`${documentsUrl}/${path}`, { token });
}

async function main() {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, 'Run this test through Firebase emulators:exec.');
  const adminApp = initializeApp({ projectId }, `dual-role-rules-${randomUUID()}`);
  const adminDb = getFirestore(adminApp);
  try {
    const provider = await createUser();
    const receiver = await createUser();

    await adminDb.collection('profiles').doc(provider.uid).set({
      role: 'provider',
      status: 'active',
      account_type: 'individual',
      full_name: 'Legacy provider',
      email: `legacy-${provider.uid}@example.test`,
      eco_points: 0,
      resources_recovered: 0,
      successful_exchanges: 0,
      created_at: timestamp,
      updated_at: timestamp,
    });

    const beforeMigration = await readDocument(`profiles/${provider.uid}`, provider.token);
    assert.equal(beforeMigration.status, 200, 'Owner can read legacy profile.');
    assert.equal(beforeMigration.data.fields.roles, undefined, 'Legacy record starts without roles.');
    const migrated = await writeDocument(
      `profiles/${provider.uid}`,
      provider.token,
      { roles: ['provider'] },
      ['roles']
    );
    assert.equal(migrated.status, 200, 'Legacy profile safely migrates to its existing role.');
    const activated = await writeDocument(
      `profiles/${provider.uid}`,
      provider.token,
      { roles: ['provider', 'receiver'] },
      ['roles']
    );
    assert.equal(activated.status, 200, 'Owner can enable the second participant role.');

    const receiverProfile = await writeDocument(`profiles/${receiver.uid}`, receiver.token, {
      role: 'receiver',
      roles: ['receiver'],
      status: 'active',
      account_type: 'individual',
      full_name: 'Receiver',
      email: `receiver-${receiver.uid}@example.test`,
      eco_points: 0,
      resources_recovered: 0,
      successful_exchanges: 0,
      created_at: timestamp,
      updated_at: timestamp,
    });
    assert.equal(receiverProfile.status, 200, 'Receiver profile creation succeeds.');

    const resourceId = `dual-role-${randomUUID()}`;
    const resource = {
      provider_id: provider.uid,
      title: 'Verified-test cardboard',
      status: 'AVAILABLE',
    };
    const listing = await writeDocument(`resources/${resourceId}`, provider.token, resource);
    assert.equal(listing.status, 200, 'Enabled provider can create a listing.');

    const ownRequest = await writeDocument(
      `resource_requests/${resourceId}__${provider.uid}`,
      provider.token,
      {
        resourceId,
        resourceTitle: resource.title,
        providerId: provider.uid,
        receiverId: provider.uid,
        message: 'Self-request must be blocked.',
        status: 'PENDING',
        createdAt: timestamp,
        updatedAt: timestamp,
      }
    );
    assert.equal(ownRequest.status, 403, 'Dual-role user cannot request their own listing.');

    const requestId = `${resourceId}__${receiver.uid}`;
    const receiverRequest = await writeDocument(
      `resource_requests/${requestId}`,
      receiver.token,
      {
        resourceId,
        resourceTitle: resource.title,
        providerId: provider.uid,
        receiverId: receiver.uid,
        message: 'Interested in this resource.',
        status: 'PENDING',
        createdAt: timestamp,
        updatedAt: timestamp,
      }
    );
    assert.equal(receiverRequest.status, 200, 'Receiver can request another user’s listing.');

    const accepted = await writeDocument(
      `resource_requests/${requestId}`,
      provider.token,
      { status: 'ACCEPTED', updatedAt: timestamp },
      ['status', 'updatedAt']
    );
    assert.equal(accepted.status, 200, 'Provider can accept a request for their listing.');

    const adminEscalation = await writeDocument(
      `profiles/${provider.uid}`,
      provider.token,
      { roles: ['provider', 'receiver', 'admin'] },
      ['roles']
    );
    assert.equal(adminEscalation.status, 403, 'Participant cannot grant themselves Admin.');

    const privateTripRead = await readDocument('pickup_trips/not-owned', receiver.token);
    assert.equal(privateTripRead.status, 403, 'Clients cannot directly read private pickup trips.');

    console.log('Dual-role Firestore rules integration checks passed.');
  } finally {
    await deleteApp(adminApp);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
