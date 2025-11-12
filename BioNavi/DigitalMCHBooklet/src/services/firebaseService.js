import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  addDoc,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';

// Collection names
const COLLECTIONS = {
  MOTHERS: 'mothers',
  CHILDREN: 'children',
  DOCTORS: 'doctors',
  ANC_VISITS: 'ancVisits',
  POSTNATAL_VISITS: 'postnatalVisits',
  LAB_TESTS: 'labTests',
  MEDICATIONS: 'medications',
  IMMUNIZATIONS: 'immunizations',
  CHILD_VISITS: 'childVisits',
  CHILD_IMMUNIZATIONS: 'childImmunizations',
  VITALS: 'vitals',
  GROWTH_RECORDS: 'growthRecords',
  MILESTONES: 'milestones',
  ILLNESSES: 'illnesses'
};

const SUBCOLLECTIONS = {
  ANC_VISITS: 'anc_visits',
  REMINDERS: 'reminders'
};

// ==================== MOTHER OPERATIONS ====================

/**
 * Create or update a mother profile
 */
export const saveMotherProfile = async (motherId, motherData) => {
  try {
    const motherRef = doc(db, COLLECTIONS.MOTHERS, motherId);
    await setDoc(motherRef, {
      ...motherData,
      updatedAt: serverTimestamp(),
      createdAt: motherData.createdAt || serverTimestamp()
    }, { merge: true });
    return { success: true, id: motherId };
  } catch (error) {
    console.error('Error saving mother profile:', error);
    throw error;
  }
};

/**
 * Get a mother profile by ID
 */
export const getMotherProfile = async (motherId) => {
  try {
    const motherRef = doc(db, COLLECTIONS.MOTHERS, motherId);
    const docSnap = await getDoc(motherRef);
    
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() };
    }
    return null;
  } catch (error) {
    console.error('Error getting mother profile:', error);
    throw error;
  }
};

/**
 * Deprecated: listing mothers is disabled for manual entry workflows.
 * Retained for backwards compatibility to avoid breaking imports.
 */
export const listMothers = async () => {
  console.warn('listMothers is deprecated; manual mother entry is now required.');
  return [];
};

/**
 * Get a mother profile by email
 */
export const getMotherByEmail = async (email) => {
  try {
    const q = query(
      collection(db, COLLECTIONS.MOTHERS),
      where('profile.email', '==', email)
    );
    const querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
      const doc = querySnapshot.docs[0];
      return { id: doc.id, ...doc.data() };
    }
    return null;
  } catch (error) {
    console.error('Error getting mother by email:', error);
    throw error;
  }
};

/**
 * Get a mother profile by patient ID
 */
export const getMotherByPatientId = async (patientId) => {
  try {
    const q = query(
      collection(db, COLLECTIONS.MOTHERS),
      where('profile.id', '==', patientId)
    );
    const querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
      const doc = querySnapshot.docs[0];
      return { id: doc.id, ...doc.data() };
    }
    return null;
  } catch (error) {
    console.error('Error getting mother by patient ID:', error);
    throw error;
  }
};

// ==================== CHILD OPERATIONS ====================

/**
 * Create or update a child profile
 */
export const saveChildProfile = async (childId, childData) => {
  try {
    const now = serverTimestamp();
    const payload = {
      ...childData,
      updatedAt: now,
      createdAt: childData.createdAt || now
    };

    if (childId) {
      const childRef = doc(db, COLLECTIONS.CHILDREN, childId);
      await setDoc(childRef, payload, { merge: true });
      return { success: true, id: childId };
    }

    const docRef = await addDoc(collection(db, COLLECTIONS.CHILDREN), payload);
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('Error saving child profile:', error);
    throw error;
  }
};

/**
 * Get a child profile by ID
 */
export const getChildProfile = async (childId) => {
  try {
    const childRef = doc(db, COLLECTIONS.CHILDREN, childId);
    const docSnap = await getDoc(childRef);
    
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() };
    }
    return null;
  } catch (error) {
    console.error('Error getting child profile:', error);
    throw error;
  }
};

/**
 * Get children by mother ID
 */
export const getChildrenByMotherId = async (motherId) => {
  try {
    const q = query(
      collection(db, COLLECTIONS.CHILDREN),
      where('profile.motherId', '==', motherId)
    );
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error getting children by mother ID:', error);
    throw error;
  }
};

/**
 * Get a child profile by child ID (patient ID)
 */
export const getChildByChildId = async (childPatientId) => {
  try {
    const q = query(
      collection(db, COLLECTIONS.CHILDREN),
      where('profile.childId', '==', childPatientId)
    );
    const querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
      const doc = querySnapshot.docs[0];
      return { id: doc.id, ...doc.data() };
    }
    return null;
  } catch (error) {
    console.error('Error getting child by child ID:', error);
    throw error;
  }
};

// ==================== ANC VISITS ====================

/**
 * Add an ANC visit
 */
export const addANCVisit = async (motherId, visitData) => {
  try {
    const visitsRef = collection(db, COLLECTIONS.MOTHERS, motherId, SUBCOLLECTIONS.ANC_VISITS);
    const visitDocRef = doc(visitsRef);

    const visitDateString = visitData.visitDate || (visitData.date && timestampToDate(visitData.date)) || new Date().toISOString().split('T')[0];
    const nextVisitString = visitData.nextVisit || visitData.nextVisitDate || null;

    const payload = {
      motherId,
      ...visitData,
      visitDate: visitDateString,
      visitDateTimestamp: visitData.visitDate ? dateToTimestamp(visitData.visitDate) : serverTimestamp(),
      nextVisit: nextVisitString,
      nextVisitTimestamp: nextVisitString ? dateToTimestamp(nextVisitString) : null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    await setDoc(visitDocRef, payload);

    // Backwards compatibility: optionally mirror to legacy collection if needed
    // Remove when legacy data migration is complete
    try {
      const legacyRef = doc(collection(db, COLLECTIONS.ANC_VISITS));
      await setDoc(legacyRef, {
        motherId,
        ...visitData,
        date: visitData.visitDate ? dateToTimestamp(visitData.visitDate) : serverTimestamp(),
        visitDate: visitDateString,
        nextVisit: nextVisitString,
      createdAt: serverTimestamp()
    });
    } catch (legacyError) {
      console.warn('Legacy ANC visit mirror failed (safe to ignore if legacy data not required):', legacyError);
    }

    return { success: true, id: visitDocRef.id };
  } catch (error) {
    console.error('Error adding ANC visit:', error);
    throw error;
  }
};

/**
 * Get ANC visits for a mother
 */
export const getANCVisits = async (motherId) => {
  try {
    const subcollectionRef = collection(db, COLLECTIONS.MOTHERS, motherId, SUBCOLLECTIONS.ANC_VISITS);
    const subcollectionSnapshot = await getDocs(subcollectionRef);

    let visits = subcollectionSnapshot.docs.map(docSnap => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        visitDate: data.visitDate || timestampToDate(data.visitDateTimestamp) || timestampToDate(data.date),
        nextVisit: data.nextVisit || timestampToDate(data.nextVisitTimestamp),
        createdAt: timestampToDate(data.createdAt),
        updatedAt: timestampToDate(data.updatedAt)
      };
    });

    if (visits.length === 0) {
      const legacyQuery = query(
      collection(db, COLLECTIONS.ANC_VISITS),
      where('motherId', '==', motherId),
      orderBy('date', 'desc')
    );
      const legacySnapshot = await getDocs(legacyQuery);
      visits = legacySnapshot.docs.map(docSnap => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          ...data,
          visitDate: data.visitDate || timestampToDate(data.date),
          nextVisit: data.nextVisit || null,
          createdAt: timestampToDate(data.createdAt),
          updatedAt: timestampToDate(data.updatedAt)
        };
      });
    }

    return visits.sort((a, b) => {
      const dateA = new Date(a.visitDate || a.createdAt || 0);
      const dateB = new Date(b.visitDate || b.createdAt || 0);
      return dateB - dateA;
    });
  } catch (error) {
    console.error('Error getting ANC visits:', error);
    throw error;
  }
};
 
export const addReminder = async (motherId, reminderData) => {
  try {
    const remindersRef = collection(db, COLLECTIONS.MOTHERS, motherId, SUBCOLLECTIONS.REMINDERS);
    const payload = {
      ...reminderData,
      dueDate: reminderData.dueDate,
      dueDateTimestamp: reminderData.dueDate ? dateToTimestamp(reminderData.dueDate) : serverTimestamp(),
      status: reminderData.status || 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    const reminderDoc = await addDoc(remindersRef, payload);
    return { success: true, id: reminderDoc.id };
  } catch (error) {
    console.error('Error adding reminder:', error);
    throw error;
  }
};

export const getReminders = async (motherId) => {
  try {
    const remindersRef = collection(db, COLLECTIONS.MOTHERS, motherId, SUBCOLLECTIONS.REMINDERS);
    const snapshot = await getDocs(remindersRef);
    const reminders = snapshot.docs.map(docSnap => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        dueDate: data.dueDate || timestampToDate(data.dueDateTimestamp),
        createdAt: timestampToDate(data.createdAt),
        updatedAt: timestampToDate(data.updatedAt)
      };
    });

    return reminders.sort((a, b) => {
      const dateA = new Date(a.dueDate || a.createdAt || 0);
      const dateB = new Date(b.dueDate || b.createdAt || 0);
      return dateA - dateB;
    });
  } catch (error) {
    console.error('Error getting reminders:', error);
    throw error;
  }
};

/**
 * Update a reminder
 */
export const updateReminder = async (motherId, reminderId, updateData) => {
  try {
    const reminderRef = doc(db, COLLECTIONS.MOTHERS, motherId, SUBCOLLECTIONS.REMINDERS, reminderId);
    await updateDoc(reminderRef, {
      ...updateData,
      updatedAt: serverTimestamp()
    });
    return { success: true };
  } catch (error) {
    console.error('Error updating reminder:', error);
    throw error;
  }
};

/**
 * Get all medication reminders across all mothers (for agent processing)
 * Gets both pending and sent reminders (sent reminders can be sent again daily)
 */
export const getAllMedicationReminders = async () => {
  try {
    const mothersRef = collection(db, COLLECTIONS.MOTHERS);
    const mothersSnapshot = await getDocs(mothersRef);
    
    const allReminders = [];
    
    for (const motherDoc of mothersSnapshot.docs) {
      const motherId = motherDoc.id;
      const remindersRef = collection(db, COLLECTIONS.MOTHERS, motherId, SUBCOLLECTIONS.REMINDERS);
      // Get all medication reminders (pending and sent, but not completed)
      const remindersSnapshot = await getDocs(
        query(remindersRef, where('category', '==', 'Medication'))
      );
      
      remindersSnapshot.docs.forEach(reminderDoc => {
        const data = reminderDoc.data();
        // Only include pending or sent reminders (exclude completed)
        if (data.status !== 'completed') {
          allReminders.push({
            id: reminderDoc.id,
            motherId: motherId,
            ...data,
            dueDate: data.dueDate || timestampToDate(data.dueDateTimestamp),
            lastSentDate: data.lastSentDate || null,
          });
        }
      });
    }
    
    return allReminders;
  } catch (error) {
    console.error('Error getting all medication reminders:', error);
    throw error;
  }
};

// ==================== VITALS ====================

/**
 * Add vitals record
 */
export const addVitals = async (motherId, vitalsData) => {
  try {
    const vitalsRef = doc(collection(db, COLLECTIONS.VITALS));
    await setDoc(vitalsRef, {
      motherId,
      ...vitalsData,
      recordedAt: serverTimestamp(),
      createdAt: serverTimestamp()
    });
    return { success: true, id: vitalsRef.id };
  } catch (error) {
    console.error('Error adding vitals:', error);
    throw error;
  }
};

/**
 * Get vitals for a mother
 */
export const getVitals = async (motherId) => {
  try {
    const q = query(
      collection(db, COLLECTIONS.VITALS),
      where('motherId', '==', motherId),
      orderBy('recordedAt', 'desc')
    );
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error getting vitals:', error);
    throw error;
  }
};

// ==================== LAB TESTS ====================

/**
 * Add a lab test
 */
export const addLabTest = async (motherId, testData) => {
  try {
    const testRef = doc(collection(db, COLLECTIONS.LAB_TESTS));
    await setDoc(testRef, {
      motherId,
      ...testData,
      date: testData.date || serverTimestamp(),
      createdAt: serverTimestamp()
    });
    return { success: true, id: testRef.id };
  } catch (error) {
    console.error('Error adding lab test:', error);
    throw error;
  }
};

/**
 * Get lab tests for a mother
 */
export const getLabTests = async (motherId) => {
  try {
    const q = query(
      collection(db, COLLECTIONS.LAB_TESTS),
      where('motherId', '==', motherId),
      orderBy('date', 'desc')
    );
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error getting lab tests:', error);
    throw error;
  }
};

// ==================== MEDICATIONS ====================

/**
 * Add a medication
 */
export const addMedication = async (motherId, medicationData) => {
  try {
    const medRef = doc(collection(db, COLLECTIONS.MEDICATIONS));
    await setDoc(medRef, {
      motherId,
      ...medicationData,
      startDate: medicationData.startDate || serverTimestamp(),
      createdAt: serverTimestamp()
    });
    return { success: true, id: medRef.id };
  } catch (error) {
    console.error('Error adding medication:', error);
    throw error;
  }
};

/**
 * Get medications for a mother
 */
export const getMedications = async (motherId) => {
  try {
    const q = query(
      collection(db, COLLECTIONS.MEDICATIONS),
      where('motherId', '==', motherId),
      orderBy('startDate', 'desc')
    );
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error getting medications:', error);
    throw error;
  }
};

// ==================== POSTNATAL VISITS ====================

/**
 * Add a postnatal visit
 */
export const addPostnatalVisit = async (motherId, visitData) => {
  try {
    const visitRef = doc(collection(db, COLLECTIONS.POSTNATAL_VISITS));
    await setDoc(visitRef, {
      motherId,
      ...visitData,
      date: visitData.date || serverTimestamp(),
      createdAt: serverTimestamp()
    });
    return { success: true, id: visitRef.id };
  } catch (error) {
    console.error('Error adding postnatal visit:', error);
    throw error;
  }
};

/**
 * Get postnatal visits for a mother
 */
export const getPostnatalVisits = async (motherId) => {
  try {
    const q = query(
      collection(db, COLLECTIONS.POSTNATAL_VISITS),
      where('motherId', '==', motherId),
      orderBy('date', 'desc')
    );
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error getting postnatal visits:', error);
    throw error;
  }
};

// ==================== CHILD VISITS ====================

/**
 * Add a child visit
 */
export const addChildVisit = async (childId, visitData) => {
  try {
    const visitRef = doc(collection(db, COLLECTIONS.CHILD_VISITS));
    await setDoc(visitRef, {
      childId,
      ...visitData,
      date: visitData.date || serverTimestamp(),
      createdAt: serverTimestamp()
    });
    return { success: true, id: visitRef.id };
  } catch (error) {
    console.error('Error adding child visit:', error);
    throw error;
  }
};

/**
 * Get child visits
 */
export const getChildVisits = async (childId) => {
  try {
    const q = query(
      collection(db, COLLECTIONS.CHILD_VISITS),
      where('childId', '==', childId),
      orderBy('date', 'desc')
    );
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error getting child visits:', error);
    throw error;
  }
};

// ==================== CHILD GROWTH RECORDS ====================

/**
 * Add a growth record
 */
export const addGrowthRecord = async (childId, growthData) => {
  try {
    const growthRef = doc(collection(db, COLLECTIONS.GROWTH_RECORDS));
    await setDoc(growthRef, {
      childId,
      ...growthData,
      recordedAt: serverTimestamp(),
      createdAt: serverTimestamp()
    });
    return { success: true, id: growthRef.id };
  } catch (error) {
    console.error('Error adding growth record:', error);
    throw error;
  }
};

/**
 * Get growth records for a child
 */
export const getGrowthRecords = async (childId) => {
  try {
    const q = query(
      collection(db, COLLECTIONS.GROWTH_RECORDS),
      where('childId', '==', childId),
      orderBy('recordedAt', 'desc')
    );
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error getting growth records:', error);
    throw error;
  }
};

// ==================== CHILD IMMUNIZATIONS ====================

/**
 * Add a child immunization
 */
export const addChildImmunization = async (childId, immunizationData) => {
  try {
    const immRef = doc(collection(db, COLLECTIONS.CHILD_IMMUNIZATIONS));
    await setDoc(immRef, {
      childId,
      ...immunizationData,
      date: immunizationData.date || serverTimestamp(),
      createdAt: serverTimestamp()
    });
    return { success: true, id: immRef.id };
  } catch (error) {
    console.error('Error adding child immunization:', error);
    throw error;
  }
};

/**
 * Get child immunizations
 */
export const getChildImmunizations = async (childId) => {
  try {
    const q = query(
      collection(db, COLLECTIONS.CHILD_IMMUNIZATIONS),
      where('childId', '==', childId),
      orderBy('date', 'desc')
    );
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error getting child immunizations:', error);
    throw error;
  }
};

// ==================== DOCTOR OPERATIONS ====================

/**
 * Create or update a doctor profile
 */
export const saveDoctorProfile = async (doctorId, doctorData) => {
  try {
    const doctorRef = doc(db, COLLECTIONS.DOCTORS, doctorId);
    await setDoc(doctorRef, {
      ...doctorData,
      updatedAt: serverTimestamp(),
      createdAt: doctorData.createdAt || serverTimestamp()
    }, { merge: true });
    return { success: true, id: doctorId };
  } catch (error) {
    console.error('Error saving doctor profile:', error);
    throw error;
  }
};

/**
 * Get a doctor profile by ID
 */
export const getDoctorProfile = async (doctorId) => {
  try {
    const doctorRef = doc(db, COLLECTIONS.DOCTORS, doctorId);
    const docSnap = await getDoc(doctorRef);
    
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() };
    }
    return null;
  } catch (error) {
    console.error('Error getting doctor profile:', error);
    throw error;
  }
};

/**
 * Get a doctor by email
 */
export const getDoctorByEmail = async (email) => {
  try {
    const q = query(
      collection(db, COLLECTIONS.DOCTORS),
      where('email', '==', email)
    );
    const querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
      const doc = querySnapshot.docs[0];
      return { id: doc.id, ...doc.data() };
    }
    return null;
  } catch (error) {
    console.error('Error getting doctor by email:', error);
    throw error;
  }
};

// ==================== UTILITY FUNCTIONS ====================

/**
 * Convert Firestore timestamp to date string
 */
export const timestampToDate = (timestamp) => {
  if (!timestamp) return null;
  if (timestamp.toDate) {
    return timestamp.toDate().toISOString().split('T')[0];
  }
  if (timestamp instanceof Date) {
    return timestamp.toISOString().split('T')[0];
  }
  return timestamp;
};

/**
 * Convert date string to Firestore timestamp
 */
export const dateToTimestamp = (dateString) => {
  if (!dateString) return null;
  return Timestamp.fromDate(new Date(dateString));
};

// ==================== REMINDERS & NOTIFICATIONS ====================

/**
 * Save reminders for a mother
 */
export const saveReminders = async (motherId, reminders) => {
  try {
    const motherRef = doc(db, COLLECTIONS.MOTHERS, motherId);
    await updateDoc(motherRef, {
      reminders: reminders,
      updatedAt: serverTimestamp()
    });
    return { success: true };
  } catch (error) {
    console.error('Error saving reminders:', error);
    throw error;
  }
};

/**
 * Update mother profile fields
 */
export const updateMotherProfile = async (motherId, updates) => {
  try {
    const motherRef = doc(db, COLLECTIONS.MOTHERS, motherId);
    await updateDoc(motherRef, {
      ...updates,
      updatedAt: serverTimestamp()
    });
    return { success: true };
  } catch (error) {
    console.error('Error updating mother profile:', error);
    throw error;
  }
};

/**
 * Update child profile fields
 */
export const updateChildProfile = async (childId, updates) => {
  try {
    const childRef = doc(db, COLLECTIONS.CHILDREN, childId);
    await updateDoc(childRef, {
      ...updates,
      updatedAt: serverTimestamp()
    });
    return { success: true };
  } catch (error) {
    console.error('Error updating child profile:', error);
    throw error;
  }
};

