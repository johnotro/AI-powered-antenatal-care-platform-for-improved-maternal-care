export const motherMock = {
  profile: {
    name: 'Jane Doe',
    id: 'MTH-00145',
    edd: '2026-03-15',
    bloodType: 'O+',
    age: 28,
    phone: '+254712345678',
    address: 'Nairobi, Kenya',
    lmp: '2025-06-08',
    gravida: 1,
    para: 0,
    // Registration form fields
    nationalId: '12345678',
    maritalStatus: 'Married',
    educationLevel: 'University',
    occupation: 'Teacher',
    email: 'jane.doe@example.com',
    height: 165, // cm
    // Next of Kin
    nextOfKin: {
      name: 'John Doe',
      relationship: 'Husband',
      phone: '+254723456789',
    },
    // Medical Information
    medicalConditions: ['Hypertension'],
    allergies: 'None',
  },
  vitals: {
    bp: '112/72',
    weightKg: 68,
    previousBp: '115/75',
    previousWeightKg: 66.5,
    weightHistory: [62, 64, 65.5, 66.5, 68],
  },
  reminders: {
    nextANC: '2025-11-12',
    tips: [
      'Stay hydrated and rest adequately.',
      'Take iron and folate as advised.',
    ],
  },
  ancVisits: [
    { date: '2025-10-15', notes: 'Routine ANC visit, all normal. Gestational age: 18 weeks. Fundal height: 18 cm. Fetal heart rate: 150 bpm. All vitals within normal limits.', type: 'visit', gestationalAge: '18 weeks', fundalHeight: '18 cm', fetalHeartRate: '150 bpm' },
    { date: '2025-09-01', notes: 'Ultrasound performed. Fetal growth on track. Gestational age: 12 weeks. NT scan normal.', type: 'visit', gestationalAge: '12 weeks', fundalHeight: '12 cm', fetalHeartRate: '165 bpm' },
    { date: '2025-08-01', notes: 'Routine ANC visit, all normal. First ANC visit. Initial assessment completed.', type: 'visit', gestationalAge: '8 weeks', fundalHeight: '8 cm', fetalHeartRate: '170 bpm' },
    { date: '2025-07-15', notes: 'Booking visit. Initial registration and counseling.', type: 'visit', gestationalAge: '6 weeks', fundalHeight: '6 cm', fetalHeartRate: '175 bpm' },
  ],
  labTests: [
    { test: 'Complete Blood Count (CBC)', date: '2025-10-15', status: 'Normal', results: 'All parameters within normal range. WBC: 7.2, RBC: 4.5, Platelets: 250', orderedBy: 'Dr. Smith', labName: 'City Lab' },
    { test: 'HIV Test', date: '2025-10-15', status: 'Negative', results: 'HIV negative. Rapid test and confirmatory test both negative.', orderedBy: 'Dr. Smith', labName: 'City Lab' },
    { test: 'Blood Group & Rhesus', date: '2025-08-01', status: 'O+', results: 'Blood type O positive, Rhesus positive', orderedBy: 'Dr. Jones', labName: 'City Lab' },
    { test: 'Hb (Hemoglobin)', date: '2025-10-15', status: '11.5 g/dL', results: 'Within normal range for pregnancy (11.0-12.5 g/dL)', orderedBy: 'Dr. Smith', labName: 'City Lab' },
    { test: 'Urinalysis', date: '2025-10-15', status: 'Normal', results: 'No abnormalities detected. No protein, no sugar, no infection', orderedBy: 'Dr. Smith', labName: 'City Lab' },
    { test: 'Syphilis Test (VDRL)', date: '2025-08-01', status: 'Non-reactive', results: 'Syphilis negative', orderedBy: 'Dr. Jones', labName: 'City Lab' },
    { test: 'Hepatitis B Test', date: '2025-08-01', status: 'Negative', results: 'Hepatitis B surface antigen negative', orderedBy: 'Dr. Jones', labName: 'City Lab' },
    { test: 'Blood Sugar (Fasting)', date: '2025-10-15', status: 'Normal', results: 'Fasting glucose: 4.8 mmol/L (Normal)', orderedBy: 'Dr. Smith', labName: 'City Lab' },
    { test: 'Ultrasound Scan', date: '2025-09-01', status: 'Normal', results: 'Fetal size appropriate for gestational age. No anomalies detected.', orderedBy: 'Dr. Smith', labName: 'Radiology Department' },
  ],
  medications: [
    { name: 'Iron Supplements', dosage: '200mg daily', startDate: '2025-08-01', endDate: null, status: 'Active', notes: 'Continue throughout pregnancy. Take with food to avoid stomach upset.', prescriber: 'Dr. Smith', frequency: 'Once daily' },
    { name: 'Folic Acid', dosage: '400mcg daily', startDate: '2025-08-01', endDate: null, status: 'Active', notes: 'Essential for fetal development. Continue until 12 weeks, then reduce to 200mcg', prescriber: 'Dr. Smith', frequency: 'Once daily' },
    { name: 'Calcium', dosage: '1000mg daily', startDate: '2025-09-01', endDate: null, status: 'Active', notes: 'For bone health. Take in divided doses with meals', prescriber: 'Dr. Smith', frequency: 'Twice daily (500mg each)' },
    { name: 'Vitamin D', dosage: '1000 IU daily', startDate: '2025-09-01', endDate: null, status: 'Active', notes: 'Support calcium absorption and bone health', prescriber: 'Dr. Smith', frequency: 'Once daily' },
    { name: 'Multivitamin', dosage: '1 tablet daily', startDate: '2025-08-01', endDate: null, status: 'Active', notes: 'Prenatal multivitamin supplement', prescriber: 'Dr. Smith', frequency: 'Once daily' },
  ],
  birthPlan: {
    preferredDeliveryMode: 'Natural (Vaginal)',
    painRelief: 'Epidural if needed',
    supportPerson: 'Husband',
    specialRequests: 'Skin-to-skin contact immediately after birth',
    notes: 'Prefer minimal interventions if possible. Open to medical advice as needed.',
  },
  delivery: {
    deliveryDate: '2026-03-12',
    deliveryMode: 'Normal Vaginal Delivery',
    deliveryTime: '08:45 AM',
    birthWeight: 3.4,
    birthLength: 52,
    apgarScore: '9/10',
    apgarScore1min: 9,
    apgarScore5min: 10,
    complications: 'None',
    notes: 'Normal delivery at 39 weeks. Baby delivered by Dr. Smith. Mother and baby in good condition. Skin-to-skin contact initiated immediately.',
    deliveryProvider: 'Dr. Smith',
    deliveryLocation: 'Delivery Room 3',
    episiotomy: 'No',
    bloodLoss: 'Normal (300ml)',
    placentaDelivery: 'Complete',
    cordCutting: 'Delayed (after cord stopped pulsating)',
  },
  postnatalVisits: [
    { date: '2026-03-19', type: '1 week postpartum', status: 'Completed', notes: 'Routine checkup. Mother recovering well. Uterus involuting normally. No complications. Breastfeeding established.', weight: '65 kg', bp: '110/70', fundalHeight: '12 cm' },
    { date: '2026-03-26', type: '2 weeks postpartum', status: 'Completed', notes: 'Postnatal checkup. Healing well. Baby feeding well. Family planning discussion initiated.', weight: '64.5 kg', bp: '108/68', fundalHeight: '8 cm' },
    { date: '2026-04-23', type: '6 weeks postpartum', status: 'Scheduled', notes: 'Routine postnatal checkup including cervical screening and family planning counseling', weight: null, bp: null, fundalHeight: null },
  ],
  familyPlanning: {
    counselingDate: '2026-03-26',
    method: 'Contraceptive Implant (Jadelle)',
    startDate: '2026-04-23',
    insertionDate: null,
    provider: 'Dr. Smith',
    nextReview: '2026-10-23',
    notes: 'Family planning counseling completed. Mother opted for long-acting reversible contraception (LARC). Implant scheduled for 6-week postnatal visit. Method effectiveness: 99.5%.',
    previousMethods: [],
    contraindications: 'None',
  },
  maternalImmunization: [
    { vaccine: 'Tetanus Toxoid (TT)', date: '2025-08-01', dose: 'TT1', status: 'Done', nextDose: '2025-11-01', batch: 'TT-2025-001', site: 'Left deltoid', provider: 'Nurse Mary', adverseReaction: 'None' },
    { vaccine: 'Tetanus Toxoid (TT)', date: '2025-11-01', dose: 'TT2', status: 'Done', nextDose: null, batch: 'TT-2025-002', site: 'Right deltoid', provider: 'Nurse Jane', adverseReaction: 'None' },
    { vaccine: 'Influenza (Flu)', date: '2025-10-15', dose: 'Annual', status: 'Done', nextDose: '2026-10-15', batch: 'FLU-2025-003', site: 'Left arm', provider: 'Dr. Smith', adverseReaction: 'None' },
    { vaccine: 'COVID-19 Booster', date: '2025-09-15', dose: 'Booster', status: 'Done', nextDose: null, batch: 'COVID-2025-B001', site: 'Right arm', provider: 'Nurse Mary', adverseReaction: 'Mild soreness at injection site' },
  ],
  healthEducation: [
    { topic: 'Nutrition During Pregnancy', date: '2025-08-01', summary: 'Balanced diet, importance of folic acid and iron. Recommended foods and foods to avoid.', duration: '30 minutes', educator: 'Nutritionist Sarah', materials: 'Nutrition guide booklet provided' },
    { topic: 'Danger Signs in Pregnancy', date: '2025-09-01', summary: 'When to seek immediate medical care. Danger signs: severe headache, blurred vision, severe abdominal pain, vaginal bleeding, reduced fetal movement.', duration: '20 minutes', educator: 'Midwife Grace', materials: 'Danger signs card provided' },
    { topic: 'Breastfeeding Preparation', date: '2025-10-15', summary: 'Benefits and techniques of exclusive breastfeeding. Positioning, latching, and troubleshooting common issues.', duration: '45 minutes', educator: 'Lactation Counselor Mary', materials: 'Breastfeeding guide and positioning chart' },
    { topic: 'Labor and Delivery Preparation', date: '2025-11-01', summary: 'What to expect during labor, stages of labor, pain management options, and when to come to hospital.', duration: '60 minutes', educator: 'Midwife Grace', materials: 'Birth plan template provided' },
    { topic: 'Newborn Care', date: '2025-12-01', summary: 'Basic newborn care, bathing, cord care, diapering, and recognizing normal vs. abnormal signs.', duration: '40 minutes', educator: 'Pediatric Nurse Lisa', materials: 'Newborn care checklist' },
    { topic: 'Postnatal Recovery', date: '2026-03-26', summary: 'Postnatal recovery expectations, perineal care, postpartum exercises, and emotional well-being.', duration: '30 minutes', educator: 'Midwife Grace', materials: 'Postnatal recovery guide' },
  ],
  alerts: [
    {
      type: 'appointment',
      priority: 'high',
      title: 'Upcoming ANC Visit',
      message: 'Your next appointment is scheduled for November 12, 2025',
      date: '2025-11-12'
    },
    {
      type: 'test',
      priority: 'medium',
      title: 'Test Results Available',
      message: 'Blood test results from last visit are ready for review',
      date: '2025-10-16'
    },
    {
      type: 'vaccination',
      priority: 'high',
      title: 'TT2 Due',
      message: 'Second Tetanus Toxoid vaccination due on November 1, 2025',
      date: '2025-11-01'
    }
  ],
  activities: [
    {
      type: 'visit',
      title: 'ANC Visit',
      date: 'October 15, 2025',
      summary: 'Routine checkup completed',
      details: { BP: '112/72', Weight: '68 kg', Notes: 'All vitals normal, baby active' }
    },
    {
      type: 'vital',
      title: 'Vital Signs Recorded',
      date: 'October 15, 2025',
      summary: 'Blood pressure and weight measurements',
      details: 'BP: 112/72 mmHg, Weight: 68 kg'
    },
    {
      type: 'visit',
      title: 'Ultrasound Scan',
      date: 'September 1, 2025',
      summary: 'Fetal growth assessment',
      details: { 'Gestational Age': '24 weeks', 'Fetal Weight': 'Normal', Position: 'Head down' }
    },
    {
      type: 'vital',
      title: 'Vital Signs Recorded',
      date: 'September 1, 2025',
      summary: 'Blood pressure and weight measurements',
      details: 'BP: 115/75 mmHg, Weight: 66.5 kg'
    },
    {
      type: 'visit',
      title: 'ANC Visit',
      date: 'August 1, 2025',
      summary: 'Routine checkup completed',
      details: { BP: '118/78', Weight: '65.5 kg', Notes: 'All normal' }
    }
  ]
}

export const childMock = {
  profile: {
    name: 'Baby Doe',
    childId: 'CH-00123',
    dob: '2025-07-20',
    gender: 'Female',
    birthWeight: 3.2,
    birthLength: 50,
    motherName: 'Jane Doe',
    motherId: 'MTH-00145',
  },
  birthDetails: {
    deliveryDate: '2025-07-20',
    deliveryTime: '14:30',
    deliveryMode: 'Normal vaginal delivery',
    apgarScore1min: 9,
    apgarScore5min: 10,
    birthWeight: 3.2,
    birthLength: 50,
    headCircumference: 34,
    complications: 'None',
    neonatalStatus: 'Good',
    breastfeedingInitiated: 'Within 1 hour',
  },
  growth: {
    weightKg: [3.2, 4.1, 5.0, 5.8],
    lengthCm: [50, 54, 58, 61],
    months: ['Birth', '1m', '2m', '3m'],
    previousWeight: 5.0,
    previousLength: 58,
    weightHistory: [3.2, 4.1, 5.0, 5.8],
    lengthHistory: [50, 54, 58, 61],
  },
  nutrition: {
    feedingMethod: 'Exclusive breastfeeding',
    feedingFrequency: 'On demand, approximately 8-10 times per day',
    supplements: 'Vitamin D drops started at 1 month',
    concerns: 'None',
    lastAssessment: '2025-10-15',
  },
  vitaminA: [
    { date: null, dose: '100,000 IU', age: '6 months', status: 'Due', nextDate: '2026-01-20', provider: null, batch: null },
    { date: '2024-01-20', dose: '100,000 IU', age: '6 months', status: 'Given', nextDate: '2026-01-20', provider: 'Nurse Mary', batch: 'VITA-2024-001' },
  ],
  deworming: [
    { date: null, medication: 'Albendazole', age: '12 months', status: 'Due', nextDate: '2026-07-20', dose: '200mg', provider: null },
    { date: null, medication: 'Albendazole', age: '18 months', status: 'Due', nextDate: '2027-01-20', dose: '200mg', provider: null },
  ],
  hivEid: {
    exposed: false,
    pcr1Date: null,
    pcr1Result: null,
    pcr2Date: null,
    pcr2Result: null,
    rapidTestDate: null,
    rapidTestResult: null,
    notes: 'Child not HIV exposed. No EID testing required.',
  },
  developmentalMilestones: [
    { milestone: 'Holds head steady', age: '2 months', achieved: true, date: '2025-09-20', assessedBy: 'Dr. Johnson', notes: 'Good head control observed during tummy time' },
    { milestone: 'Social smile', age: '2 months', achieved: true, date: '2025-09-15', assessedBy: 'Mother reported', notes: 'Consistent social smiling observed' },
    { milestone: 'Rolls from tummy to back', age: '3 months', achieved: true, date: '2025-10-18', assessedBy: 'Dr. Johnson', notes: 'Achieved milestone ahead of schedule' },
    { milestone: 'Grasps objects', age: '3 months', achieved: true, date: '2025-10-10', assessedBy: 'Dr. Johnson', notes: 'Good hand-eye coordination, reaches for toys' },
    { milestone: 'Follows moving object with eyes', age: '3 months', achieved: true, date: '2025-10-12', assessedBy: 'Dr. Johnson', notes: 'Eyes track objects smoothly across field of vision' },
    { milestone: 'Lifts head briefly', age: '6 weeks', achieved: true, date: '2025-09-05', assessedBy: 'Nurse Mary', notes: 'Brief head lifting during tummy time' },
    { milestone: 'Babbling sounds', age: '4 months', achieved: false, date: null, assessedBy: null, notes: 'Expected by 4 months' },
    { milestone: 'Sits without support', age: '6 months', achieved: false, date: null, assessedBy: null, notes: 'Expected by 6 months' },
  ],
  illnesses: [
    { date: '2025-09-05', illness: 'Mild cold', treatment: 'Supportive care, increased fluids, nasal saline drops', outcome: 'Recovered', duration: '3 days', diagnosedBy: 'Dr. Johnson', symptoms: 'Runny nose, mild cough, slight fever (37.5°C)' },
    { date: '2025-08-15', illness: 'Diaper rash', treatment: 'Barrier cream, frequent diaper changes', outcome: 'Recovered', duration: '5 days', diagnosedBy: 'Nurse Mary', symptoms: 'Mild redness in diaper area' },
    { date: '2025-07-25', illness: 'Mild jaundice', treatment: 'Phototherapy for 24 hours, increased feeding', outcome: 'Resolved', duration: '2 days', diagnosedBy: 'Dr. Smith', symptoms: 'Yellowing of skin and eyes, bilirubin: 12 mg/dL' },
  ],
  postnatalVisits: [
    { date: '2025-07-27', age: '1 week', weight: '3.4 kg', length: '51 cm', notes: 'Weight gain good, breastfeeding well' },
    { date: '2025-08-10', age: '3 weeks', weight: '3.8 kg', length: '52 cm', notes: 'All normal, continuing exclusive breastfeeding' },
    { date: '2025-08-20', age: '1 month', weight: '4.1 kg', length: '54 cm', notes: 'Growth on track, vaccinations given' },
    { date: '2025-09-20', age: '2 months', weight: '5.0 kg', length: '58 cm', notes: 'Normal growth, developmental milestones on track' },
    { date: '2025-10-15', age: '3 months', weight: '5.8 kg', length: '61 cm', notes: 'Excellent growth, all milestones met' },
  ],
  immunizations: [
    { vaccine: 'BCG', date: '2025-07-20', status: 'Done', batch: 'BCG-2025-001', site: 'Left arm', provider: 'Nurse Mary', adverseReaction: 'None', nextDose: null },
    { vaccine: 'OPV 0', date: '2025-07-20', status: 'Done', batch: 'OPV-2025-001', site: 'Oral', provider: 'Nurse Mary', adverseReaction: 'None', nextDose: '2025-08-20' },
    { vaccine: 'DPT-HepB-Hib 1', date: '2025-08-20', status: 'Done', batch: 'DPT-2025-002', site: 'Right thigh', provider: 'Nurse Jane', adverseReaction: 'Mild fever (37.8°C) resolved within 24 hours', nextDose: '2025-10-20' },
    { vaccine: 'OPV 1', date: '2025-08-20', status: 'Done', batch: 'OPV-2025-002', site: 'Oral', provider: 'Nurse Jane', adverseReaction: 'None', nextDose: '2025-10-20' },
    { vaccine: 'Pneumococcal 1', date: '2025-08-20', status: 'Done', batch: 'PCV-2025-001', site: 'Left thigh', provider: 'Nurse Jane', adverseReaction: 'None', nextDose: '2025-10-20' },
    { vaccine: 'Rotavirus 1', date: '2025-08-20', status: 'Done', batch: 'RV-2025-001', site: 'Oral', provider: 'Nurse Jane', adverseReaction: 'None', nextDose: '2025-10-20' },
    { vaccine: 'DPT-HepB-Hib 2', date: '2025-10-20', status: 'Due', batch: null, site: null, provider: null, adverseReaction: null, nextDose: null },
    { vaccine: 'OPV 2', date: '2025-10-20', status: 'Due', batch: null, site: null, provider: null, adverseReaction: null, nextDose: null },
    { vaccine: 'Pneumococcal 2', date: '2025-10-20', status: 'Due', batch: null, site: null, provider: null, adverseReaction: null, nextDose: null },
    { vaccine: 'Rotavirus 2', date: '2025-10-20', status: 'Due', batch: null, site: null, provider: null, adverseReaction: null, nextDose: null },
  ],
  education: {
    feeding: [
      'Exclusive breastfeeding for 6 months.',
      'Feed on demand, ensure proper latch.',
      'Continue breastfeeding after 6 months with complementary foods.',
    ],
    danger: [
      'High fever, difficulty breathing, or poor feeding: return immediately.',
      'Lethargy or convulsions: seek urgent care.',
      'Dehydration signs (dry mouth, no tears, sunken fontanelle): seek care immediately.',
      'Persistent vomiting or diarrhea: seek medical attention.',
    ],
  },
  alerts: [
    {
      type: 'vaccination',
      priority: 'high',
      title: 'Vaccination Due',
      message: 'DPT-HepB-Hib 2 vaccination is due on October 20, 2025',
      date: '2025-10-20'
    },
    {
      type: 'appointment',
      priority: 'medium',
      title: 'Upcoming Checkup',
      message: 'Next growth monitoring appointment scheduled for November 20, 2025',
      date: '2025-11-20'
    },
    {
      type: 'milestone',
      priority: 'low',
      title: 'Milestone Check',
      message: 'Rolling over milestone expected at 3 months',
      date: '2025-10-20'
    }
  ],
  activities: [
    {
      type: 'visit',
      title: 'Growth Checkup',
      date: 'October 15, 2025',
      summary: 'Weight and length measurements',
      details: { Weight: '5.8 kg', Length: '61 cm', Status: 'Normal growth' }
    },
    {
      type: 'immunization',
      title: 'DPT-HepB-Hib 1',
      date: 'August 20, 2025',
      summary: 'Vaccination administered',
      details: 'DPT-HepB-Hib 1 completed successfully, no adverse reactions'
    },
    {
      type: 'immunization',
      title: 'OPV 1',
      date: 'August 20, 2025',
      summary: 'Oral polio vaccine',
      details: 'OPV 1 administered, all normal'
    },
    {
      type: 'visit',
      title: 'Growth Checkup',
      date: 'September 20, 2025',
      summary: 'Weight and length measurements',
      details: { Weight: '5.0 kg', Length: '58 cm', Status: 'Normal growth' }
    },
    {
      type: 'immunization',
      title: 'BCG & OPV 0',
      date: 'July 20, 2025',
      summary: 'Birth vaccinations',
      details: 'BCG and OPV 0 administered at birth'
    }
  ]
}

// ANC Improvement System Mock Data
export const mockData = {
  mother: {
    name: "Mary Wanjiru",
    location: "Thika, Kiambu",
    ancVisits: {
      total: 8,
      completed: 3,
      nextDate: "2025-11-10",
      lastDate: "2025-10-10",
    },
    badges: ["First Visit Star", "Healthy Mama 🩷"],
  },
  reminders: [
    {
      id: 1,
      title: "ANC Visit",
      description: "Next ANC appointment on 10th Nov 2025 at Thika Level 5 Hospital.",
      date: "2025-11-10",
      type: "ANC",
      status: "upcoming",
    },
    {
      id: 2,
      title: "Immunization Reminder",
      description: "Baby John's DPT vaccine due 12th Nov 2025.",
      date: "2025-11-12",
      type: "Child",
      status: "upcoming",
    },
  ],
  facilities: [
    { id: 1, name: "Thika Level 5 Hospital", distance: "2.3 km" },
    { id: 2, name: "Maryhill Clinic", distance: "3.1 km" },
    { id: 3, name: "Kiandutu Health Center", distance: "5.4 km" },
  ],
};



