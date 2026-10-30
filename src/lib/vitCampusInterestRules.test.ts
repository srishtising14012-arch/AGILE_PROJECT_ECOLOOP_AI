import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';

const emulatorHost = process.env.FIRESTORE_EMULATOR_HOST;
const rulesDescribe = emulatorHost ? describe : describe.skip;

rulesDescribe('VIT campus interest request permissions', () => {
  let testEnvironment: RulesTestEnvironment;

  beforeAll(async () => {
    const [host, port] = emulatorHost!.split(':');
    testEnvironment = await initializeTestEnvironment({
      projectId: 'demo-ecoloop-ai',
      firestore: {
        host,
        port: Number(port),
        rules: readFileSync(
          fileURLToPath(new URL('../../firestore.rules', import.meta.url)),
          'utf8'
        ),
      },
    });
  });

  beforeEach(async () => {
    await testEnvironment.clearFirestore();
    await testEnvironment.withSecurityRulesDisabled(async (context) => {
      const database = context.firestore();
      for (const [userId, email] of [
        ['student-1', 'student1@vitstudent.ac.in'],
        ['student-2', 'student2@vitstudent.ac.in'],
        ['student-vit-user', 'user@student.vit.ac.in'],
        ['former-exception-user', 'srishtising14012@gmail.com'],
      ]) {
        await setDoc(doc(database, 'vit_campus_members', userId), {
          userId,
          email,
          eligible: true,
        });
      }
      await setDoc(doc(database, 'vit_campus_listings', 'item-1'), {
        ownerId: 'student-1',
        title: 'Calculus textbook',
        category: 'Books & stationery',
        condition: 'Good',
        quantity: 1,
        description: 'A useful book for campus students.',
        exchangeType: 'Giveaway',
        hostelBlock: 'A',
        availableFrom: Timestamp.fromDate(new Date(Date.now() - 60_000)),
        availableUntil: Timestamp.fromDate(new Date(Date.now() + 86400_000)),
        expiresAt: Timestamp.fromDate(new Date(Date.now() + 86400_000)),
        status: 'ACTIVE',
        imageDataUrl: null,
        price: null,
        borrowDays: null,
        exchangeDetails: '',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
    });
  });

  afterAll(async () => {
    await testEnvironment.cleanup();
  });

  function studentContext(userId: string, email: string) {
    return testEnvironment.authenticatedContext(userId, {
      email,
      firebase: { sign_in_provider: 'google.com' },
    }).firestore();
  }

  function passwordStudentContext(userId: string, email: string) {
    return testEnvironment.authenticatedContext(userId, {
      email,
      firebase: { sign_in_provider: 'password' },
    }).firestore();
  }

  function interestData(requesterId: string, requesterEmail: string) {
    return {
      listingId: 'item-1',
      ownerId: 'student-1',
      requesterId,
      requesterEmail,
      itemTitle: 'Calculus textbook',
      category: 'Books & stationery',
      exchangeType: 'Giveaway',
      createdAt: serverTimestamp(),
    };
  }

  it('allows an eligible student to express interest and only the requester and owner to read it', async () => {
    const receiver = studentContext('student-2', 'student2@vitstudent.ac.in');
    const requestRef = doc(receiver, 'vit_campus_interest_requests', 'item-1__student-2');
    await assertSucceeds(getDoc(requestRef));
    await assertSucceeds(setDoc(
      requestRef,
      interestData('student-2', 'student2@vitstudent.ac.in')
    ));

    const provider = studentContext('student-1', 'student1@vitstudent.ac.in');
    await assertSucceeds(getDocs(query(
      collection(provider, 'vit_campus_interest_requests'),
      where('ownerId', '==', 'student-1')
    )));
    await assertSucceeds(getDocs(query(
      collection(receiver, 'vit_campus_interest_requests'),
      where('requesterId', '==', 'student-2')
    )));

    const outsider = testEnvironment.authenticatedContext('student-3', {
      email: 'student3@vitstudent.ac.in',
      firebase: { sign_in_provider: 'google.com' },
    }).firestore();
    await assertFails(getDocs(query(
      collection(outsider, 'vit_campus_interest_requests'),
      where('requesterId', '==', 'student-2')
    )));
  });

  it('denies self-interest, mismatched identity, and non-campus accounts', async () => {
    const owner = studentContext('student-1', 'student1@vitstudent.ac.in');
    await assertFails(setDoc(
      doc(owner, 'vit_campus_interest_requests', 'item-1__student-1'),
      interestData('student-1', 'student1@vitstudent.ac.in')
    ));

    const receiver = studentContext('student-2', 'student2@vitstudent.ac.in');
    await assertFails(setDoc(
      doc(receiver, 'vit_campus_interest_requests', 'item-1__student-2'),
      interestData('student-2', 'someone-else@vitstudent.ac.in')
    ));

    const nonCampus = testEnvironment.authenticatedContext('outsider', {
      email: 'outsider@example.com',
      firebase: { sign_in_provider: 'google.com' },
    }).firestore();
    await assertFails(setDoc(
      doc(nonCampus, 'vit_campus_interest_requests', 'item-1__outsider'),
      interestData('outsider', 'outsider@example.com')
    ));
  });

  it('allows student with student.vit.ac.in to interact and denies former gmail exception', async () => {
    const studentVit = studentContext('student-vit-user', 'user@student.vit.ac.in');
    const requestRef = doc(studentVit, 'vit_campus_interest_requests', 'item-1__student-vit-user');
    await assertSucceeds(setDoc(
      requestRef,
      interestData('student-vit-user', 'user@student.vit.ac.in')
    ));

    const formerGmail = studentContext('former-exception-user', 'srishtising14012@gmail.com');
    const gmailRequestRef = doc(formerGmail, 'vit_campus_interest_requests', 'item-1__former-exception-user');
    await assertFails(setDoc(
      gmailRequestRef,
      interestData('former-exception-user', 'srishtising14012@gmail.com')
    ));
  });

  it('enforces email domain on vit_campus_members creation and rejects personal gmail', async () => {
    const studentContextWithProfile = studentContext('new-student', 'newstudent@student.vit.ac.in');
    await testEnvironment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'profiles', 'new-student'), {
        userId: 'new-student',
        role: 'receiver',
        roles: ['receiver'],
        status: 'active',
        eco_points: 0,
        resources_recovered: 0,
        successful_exchanges: 0,
      });
      await setDoc(doc(context.firestore(), 'profiles', 'new-gmail-user'), {
        userId: 'new-gmail-user',
        role: 'receiver',
        roles: ['receiver'],
        status: 'active',
        eco_points: 0,
        resources_recovered: 0,
        successful_exchanges: 0,
      });
    });

    await assertSucceeds(setDoc(doc(studentContextWithProfile, 'vit_campus_members', 'new-student'), {
      userId: 'new-student',
      email: 'newstudent@student.vit.ac.in',
      campus: 'VIT Vellore',
      eligible: true,
      verifiedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    }));

    const gmailContext = studentContext('new-gmail-user', 'srishtising14012@gmail.com');
    await assertFails(setDoc(doc(gmailContext, 'vit_campus_members', 'new-gmail-user'), {
      userId: 'new-gmail-user',
      email: 'srishtising14012@gmail.com',
      campus: 'VIT Vellore',
      eligible: true,
      verifiedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    }));
  });

  it('permits email & password authenticated student to read and create vit_campus_members and access campus listings', async () => {
    const passwordStudent = passwordStudentContext('pw-student', 'pwstudent@vitstudent.ac.in');

    // Create profile first
    await testEnvironment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'profiles', 'pw-student'), {
        userId: 'pw-student',
        role: 'receiver',
        roles: ['receiver'],
        status: 'active',
        eco_points: 0,
        resources_recovered: 0,
        successful_exchanges: 0,
      });
      await setDoc(doc(context.firestore(), 'profiles', 'pw-outsider'), {
        userId: 'pw-outsider',
        role: 'receiver',
        roles: ['receiver'],
        status: 'active',
        eco_points: 0,
        resources_recovered: 0,
        successful_exchanges: 0,
      });
    });

    // Create vit_campus_members record with password authentication
    const memberDocRef = doc(passwordStudent, 'vit_campus_members', 'pw-student');
    await assertSucceeds(setDoc(memberDocRef, {
      userId: 'pw-student',
      email: 'pwstudent@vitstudent.ac.in',
      campus: 'VIT Vellore',
      eligible: true,
      verifiedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    }));

    // Read vit_campus_members record with password authentication
    await assertSucceeds(getDoc(memberDocRef));

    // Express interest using password authentication
    const requestRef = doc(passwordStudent, 'vit_campus_interest_requests', 'item-1__pw-student');
    await assertSucceeds(setDoc(
      requestRef,
      interestData('pw-student', 'pwstudent@vitstudent.ac.in')
    ));

    // Reject password-authenticated outsider with non-VIT email domain
    const passwordOutsider = passwordStudentContext('pw-outsider', 'outsider@gmail.com');
    await assertFails(setDoc(doc(passwordOutsider, 'vit_campus_members', 'pw-outsider'), {
      userId: 'pw-outsider',
      email: 'outsider@gmail.com',
      campus: 'VIT Vellore',
      eligible: true,
      verifiedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    }));
  });

  it('allows create with status PENDING and rejects unauthorized status or extra keys', async () => {
    const receiver = studentContext('student-2', 'student2@vitstudent.ac.in');
    const validPendingRef = doc(receiver, 'vit_campus_interest_requests', 'item-1__student-2');
    await assertSucceeds(setDoc(validPendingRef, {
      ...interestData('student-2', 'student2@vitstudent.ac.in'),
      status: 'PENDING',
    }));

    // Should reject non-PENDING status on create
    const approvedOnCreateRef = doc(receiver, 'vit_campus_interest_requests', 'item-1__student-2');
    await assertFails(setDoc(approvedOnCreateRef, {
      ...interestData('student-2', 'student2@vitstudent.ac.in'),
      status: 'APPROVED',
    }));

    // Should reject unapproved keys on create
    await assertFails(setDoc(validPendingRef, {
      ...interestData('student-2', 'student2@vitstudent.ac.in'),
      pickupTime: 'Tomorrow 5pm',
    }));
  });

  it('allows listing owner to approve request and provide pickup details, denying unauthorized updates and deletes', async () => {
    const receiver = studentContext('student-2', 'student2@vitstudent.ac.in');
    const owner = studentContext('student-1', 'student1@vitstudent.ac.in');
    const requestRef = doc(receiver, 'vit_campus_interest_requests', 'item-1__student-2');
    const ownerRequestRef = doc(owner, 'vit_campus_interest_requests', 'item-1__student-2');

    // Create the interest request first
    await assertSucceeds(setDoc(requestRef, interestData('student-2', 'student2@vitstudent.ac.in')));

    // Requester cannot approve or update the request
    await assertFails(updateDoc(requestRef, {
      status: 'APPROVED',
      updatedAt: serverTimestamp(),
    }));

    // Outsider cannot update the request
    const outsider = studentContext('student-vit-user', 'user@student.vit.ac.in');
    await assertFails(updateDoc(doc(outsider, 'vit_campus_interest_requests', 'item-1__student-2'), {
      status: 'APPROVED',
      updatedAt: serverTimestamp(),
    }));

    // Owner can approve and supply pickup details
    await assertSucceeds(updateDoc(ownerRequestRef, {
      status: 'APPROVED',
      pickupTime: 'Tomorrow 5:00 PM',
      pickupLocation: 'Main Gate Security Post',
      pickupNotes: 'Call upon arrival',
      approvedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }));

    // Owner can update to COMPLETED or DECLINED
    await assertSucceeds(updateDoc(ownerRequestRef, {
      status: 'COMPLETED',
      updatedAt: serverTimestamp(),
    }));

    // Owner cannot tamper with immutable identifiers
    await assertFails(updateDoc(ownerRequestRef, {
      ownerId: 'student-2',
      updatedAt: serverTimestamp(),
    }));
    await assertFails(updateDoc(ownerRequestRef, {
      requesterId: 'student-1',
      updatedAt: serverTimestamp(),
    }));

    // Owner cannot supply an invalid status
    await assertFails(updateDoc(ownerRequestRef, {
      status: 'CANCELLED',
      updatedAt: serverTimestamp(),
    }));

    // Owner cannot exceed character limits
    await assertFails(updateDoc(ownerRequestRef, {
      pickupTime: 'x'.repeat(101),
      updatedAt: serverTimestamp(),
    }));
    await assertFails(updateDoc(ownerRequestRef, {
      pickupLocation: 'x'.repeat(201),
      updatedAt: serverTimestamp(),
    }));
    await assertFails(updateDoc(ownerRequestRef, {
      pickupNotes: 'x'.repeat(501),
      updatedAt: serverTimestamp(),
    }));

    // Owner cannot set non-timestamp approvedAt
    await assertFails(updateDoc(ownerRequestRef, {
      approvedAt: 'not-a-timestamp',
      updatedAt: serverTimestamp(),
    }));

    // Deletion is strictly denied for both owner and requester
    await assertFails(deleteDoc(ownerRequestRef));
    await assertFails(deleteDoc(requestRef));
  });
});
