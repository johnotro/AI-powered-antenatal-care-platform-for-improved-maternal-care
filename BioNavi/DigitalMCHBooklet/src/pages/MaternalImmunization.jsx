import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useSearchParams } from "react-router-dom";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Edit,
  FileText,
  Loader2,
  Plus,
  Sparkles,
  Syringe,
} from "lucide-react";
import { db } from "../config/firebase";
import Header from "../components/Header";
import Footer from "../components/Footer";
import MamaAI from "../components/MamaAI";
import { useMockAuth } from "../context/MockAuthContext";
import { useUser } from "../context/UserContext";

const statusOptions = ["Scheduled", "Pending", "Completed"];

const formatDateInput = (value) => {
  if (!value) return "";
  if (value instanceof Date) {
    return value.toISOString().split("T")[0];
  }
  if (value?.toDate) {
    try {
      return value.toDate().toISOString().split("T")[0];
    } catch (error) {
      console.warn("Unable to convert Firestore timestamp:", error);
      return "";
    }
  }
  if (typeof value === "string") {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return value;
    }
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().split("T")[0];
    }
  }
  return "";
};

const formatDateDisplay = (value) => {
  if (!value) return "Not recorded";
  let parsedDate = null;

  if (value instanceof Date) {
    parsedDate = value;
  } else if (value?.toDate) {
    try {
      parsedDate = value.toDate();
    } catch (error) {
      console.warn("Unable to convert Firestore timestamp:", error);
    }
  } else if (typeof value === "string") {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      parsedDate = new Date(`${value}T00:00:00`);
    } else {
      const temp = new Date(value);
      if (!Number.isNaN(temp.getTime())) {
        parsedDate = temp;
      }
    }
  }

  if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
    return value?.toString?.() || "Not recorded";
  }

  return parsedDate.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const defaultFormState = {
  vaccine: "",
  dose: "",
  dateAdministered: "",
  batchNumber: "",
  status: statusOptions[0],
  site: "",
  provider: "",
  nextDoseDate: "",
  notes: "",
};

export default function MaternalImmunization() {
  const [searchParams] = useSearchParams();
  const { user, loading: authLoading } = useMockAuth();
  const { currentDoctor } = useUser();

  const [motherId, setMotherId] = useState("");
  const [motherProfile, setMotherProfile] = useState(null);
  const [resolvingMother, setResolvingMother] = useState(false);

  const [immunizations, setImmunizations] = useState([]);
  const [loadingImmunizations, setLoadingImmunizations] = useState(false);
  const [immunizationError, setImmunizationError] = useState(null);

  const [educationTips, setEducationTips] = useState([]);
  const [loadingTips, setLoadingTips] = useState(false);
  const [tipsError, setTipsError] = useState(null);

  const [feedback, setFeedback] = useState(null);
  const [saving, setSaving] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [formState, setFormState] = useState(defaultFormState);
  const [editingId, setEditingId] = useState(null);

  const motherIdParam = searchParams.get("motherId")?.trim();
  const patientIdParam = searchParams.get("patientId")?.trim();

  const resolvedMotherName = useMemo(() => {
    if (!motherProfile?.profile && !motherProfile?.name) return null;
    return (
      motherProfile?.profile?.name ||
      motherProfile?.profile?.fullName ||
      motherProfile?.name ||
      null
    );
  }, [motherProfile]);

  const mapImmunizationDoc = useCallback((docSnap) => {
    const data = docSnap.data() || {};
    const dateAdministeredRaw =
      data.dateAdministered ||
      data.administeredOn ||
      data.date ||
      data.completedOn ||
      null;
    const nextDoseRaw =
      data.nextDoseDate || data.nextDose || data.scheduledDate || null;

    return {
      id: docSnap.id,
      vaccine: data.vaccine || data.vaccineName || "Vaccine",
      dose: data.dose || data.doseNumber || "Dose",
      status: data.status || data.state || "Pending",
      batchNumber: data.batchNumber || data.lotNumber || "",
      site: data.administrationSite || data.site || "",
      provider: data.administeredBy || data.provider || "",
      notes: data.notes || "",
      dateAdministeredRaw,
      dateAdministeredLabel: formatDateDisplay(dateAdministeredRaw),
      nextDoseRaw,
      nextDoseLabel: formatDateDisplay(nextDoseRaw),
    };
  }, []);

  const fetchMotherDetails = useCallback(
    async (targetMotherId) => {
      if (!targetMotherId) {
        setMotherProfile(null);
        return;
      }
      try {
        const motherRef = doc(db, "mothers", targetMotherId);
        const motherSnap = await getDoc(motherRef);
        if (motherSnap.exists()) {
          setMotherProfile(motherSnap.data());
        } else {
          setMotherProfile(null);
        }
      } catch (error) {
        console.error("Error fetching mother profile:", error);
        setMotherProfile(null);
      }
    },
    []
  );

  const fetchImmunizations = useCallback(
    async (targetMotherId) => {
      if (!targetMotherId) {
        setImmunizations([]);
        return;
      }

      setLoadingImmunizations(true);
      setImmunizationError(null);

      try {
        const collectionRef = collection(db, "immunizations");
        let immunizationQuery = query(
          collectionRef,
          where("motherId", "==", targetMotherId),
          orderBy("dateAdministered", "desc")
        );

        let snapshot;
        try {
          snapshot = await getDocs(immunizationQuery);
        } catch (orderError) {
          if (orderError.code === "failed-precondition") {
            immunizationQuery = query(
              collectionRef,
              where("motherId", "==", targetMotherId)
            );
            snapshot = await getDocs(immunizationQuery);
          } else {
            throw orderError;
          }
        }

        const records = snapshot.docs.map(mapImmunizationDoc);
        setImmunizations(records);
      } catch (error) {
        console.error("Error fetching immunizations:", error);
        setImmunizationError(
          error.code === "permission-denied"
            ? "You do not have permission to view immunization records. Please check Firestore rules."
            : error.message || "Unable to load immunization records."
        );
        setImmunizations([]);
      } finally {
        setLoadingImmunizations(false);
      }
    },
    [mapImmunizationDoc]
  );

  const fetchEducationTips = useCallback(async () => {
    setLoadingTips(true);
    setTipsError(null);

    const candidateCollections = [
      {
        name: "educationTips",
        filter: where("category", "==", "maternal-immunization"),
      },
      { name: "maternalEducationTips" },
      { name: "healthEducationTips" },
    ];

    let gatheredTips = [];
    for (const candidate of candidateCollections) {
      try {
        const tipsRef = collection(db, candidate.name);
        const tipsSnapshot = candidate.filter
          ? await getDocs(query(tipsRef, candidate.filter))
          : await getDocs(tipsRef);
        if (!tipsSnapshot.empty) {
          gatheredTips = tipsSnapshot.docs.map((docSnap) => {
            const data = docSnap.data() || {};
            return {
              id: docSnap.id,
              title: data.title || data.heading || "Maternal Immunization Tip",
              content:
                data.content ||
                data.summary ||
                data.description ||
                "Remember to keep your vaccination card safe after every visit.",
              source: data.source || data.author || "",
              createdAt: formatDateDisplay(
                data.createdAt || data.date || data.publishedAt
              ),
            };
          });
          break;
        }
      } catch (error) {
        console.warn(
          `Unable to fetch tips from collection ${candidate.name}:`,
          error
        );
      }
    }

    if (gatheredTips.length === 0) {
      setTipsError(
        "No educational tips available yet. Add tips in Firestore under the education collections."
      );
    }

    setEducationTips(gatheredTips);
    setLoadingTips(false);
  }, []);

  useEffect(() => {
    let isMounted = true;

    const resolveMotherId = async () => {
      if (motherIdParam) {
        setMotherId(motherIdParam);
        return;
      }

      if (user?.motherId) {
        setMotherId(user.motherId);
        return;
      }

      if (patientIdParam) {
        setResolvingMother(true);
        try {
          const mothersRef = collection(db, "mothers");
          const querySnapshot = await getDocs(
            query(mothersRef, where("profile.id", "==", patientIdParam))
          );
          if (!isMounted) return;
          if (!querySnapshot.empty) {
            setMotherId(querySnapshot.docs[0].id);
          } else {
            setMotherId("");
          }
        } catch (error) {
          console.error("Error resolving mother by patientId:", error);
          if (isMounted) {
            setMotherId("");
          }
        } finally {
          if (isMounted) {
            setResolvingMother(false);
          }
        }
        return;
      }

      setMotherId("");
    };

    resolveMotherId();

    return () => {
      isMounted = false;
    };
  }, [motherIdParam, patientIdParam, user]);

  useEffect(() => {
    if (!motherId || authLoading) return;
    fetchMotherDetails(motherId);
    fetchImmunizations(motherId);
  }, [motherId, authLoading, fetchImmunizations, fetchMotherDetails]);

  useEffect(() => {
    fetchEducationTips();
  }, [fetchEducationTips]);

  useEffect(() => {
    if (!feedback) return;
    const timeout = setTimeout(() => setFeedback(null), 4000);
    return () => clearTimeout(timeout);
  }, [feedback]);

  const openAddModal = () => {
    setEditingId(null);
    setFormState({
      ...defaultFormState,
      provider: currentDoctor?.name || "",
    });
    setShowForm(true);
  };

  const openEditModal = (record) => {
    setEditingId(record.id);
    setFormState({
      vaccine: record.vaccine || "",
      dose: record.dose || "",
      dateAdministered: formatDateInput(record.dateAdministeredRaw),
      batchNumber: record.batchNumber || "",
      status: record.status || statusOptions[0],
      site: record.site || "",
      provider: record.provider || currentDoctor?.name || "",
      nextDoseDate: formatDateInput(record.nextDoseRaw),
      notes: record.notes || "",
    });
    setShowForm(true);
  };

  const closeModal = () => {
    setShowForm(false);
    setFormState(defaultFormState);
    setEditingId(null);
  };

  const inputClass =
    "w-full rounded-lg border border-teal-100 bg-white px-4 py-2.5 text-sm text-gray-700 focus:border-pink-400 focus:outline-none focus:ring-2 focus:ring-pink-200 transition-shadow";
  const labelClass = "block text-sm font-semibold text-gray-700 mb-1";
  const textareaClass = `${inputClass} min-h-[120px] resize-none`;
  const primaryButtonClass =
    "rounded-lg bg-pink-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-pink-700 focus:outline-none focus:ring-2 focus:ring-pink-300 disabled:cursor-not-allowed disabled:opacity-60";
  const secondaryButtonClass =
    "rounded-lg border border-teal-200 bg-white px-5 py-2 text-sm font-semibold text-teal-600 transition hover:bg-teal-50 focus:outline-none focus:ring-2 focus:ring-teal-200";

  const handleChange = (field, value) => {
    setFormState((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const parseDateToTimestamp = (value) => {
    if (!value) return null;
    try {
      const parsed = new Date(value);
      if (Number.isNaN(parsed.getTime())) return null;
      return Timestamp.fromDate(parsed);
    } catch (error) {
      console.warn("Unable to convert date to timestamp:", error);
      return null;
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!motherId) {
      setFeedback(
        "Select a mother to record immunizations. Provide a motherId or patientId in the URL."
      );
      return;
    }

    const payload = {
      motherId,
      vaccine: formState.vaccine.trim(),
      dose: formState.dose.trim(),
      status: formState.status,
      batchNumber: formState.batchNumber.trim() || null,
      administrationSite: formState.site.trim() || null,
      administeredBy:
        formState.provider.trim() || currentDoctor?.name || "Healthcare Team",
      notes: formState.notes.trim() || null,
      dateAdministered: parseDateToTimestamp(formState.dateAdministered),
      nextDoseDate: parseDateToTimestamp(formState.nextDoseDate),
      updatedAt: serverTimestamp(),
    };

    if (!payload.vaccine) {
      setFeedback("Vaccine name is required.");
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        const recordRef = doc(db, "immunizations", editingId);
        await updateDoc(recordRef, payload);
        setFeedback("Immunization record updated successfully.");
      } else {
        const newRecord = {
          ...payload,
          createdAt: serverTimestamp(),
          recordedBy: currentDoctor?.name || null,
          recordedById: currentDoctor?.id || currentDoctor?.uid || null,
        };
        await addDoc(collection(db, "immunizations"), newRecord);
        setFeedback("Immunization record added successfully.");
      }
      closeModal();
      fetchImmunizations(motherId);
    } catch (error) {
      console.error("Error saving immunization:", error);
      setFeedback(
        error.code === "permission-denied"
          ? "You do not have permission to modify immunization records."
          : error.message || "Failed to save immunization. Try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const stats = useMemo(() => {
    const total = immunizations.length;
    const completed = immunizations.filter((item) =>
      ["completed", "done"].includes(item.status?.toLowerCase?.() || "")
    ).length;
    const upcoming = immunizations.filter((item) => {
      if (!item.nextDoseRaw) return false;
      const dateString = formatDateInput(item.nextDoseRaw);
      if (!dateString) return false;
      const date = new Date(dateString);
      const now = new Date();
      const diff = date.getTime() - now.getTime();
      const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
      return days >= 0 && days <= 30;
    }).length;

    const nextDue = immunizations
      .filter((item) => !!item.nextDoseRaw)
      .map((item) => ({
        label: item.vaccine,
        date: formatDateInput(item.nextDoseRaw),
      }))
      .filter((entry) => entry.date)
      .sort((a, b) => new Date(a.date) - new Date(b.date))[0];

    return {
      total,
      completed,
      upcoming,
      nextDue,
    };
  }, [immunizations]);

  const mamaAiReminder = useMemo(() => {
    if (stats.nextDue) {
      const formatted = formatDateDisplay(stats.nextDue.date);
      return `Mama AI reminder: ${stats.nextDue.label} is coming up on ${formatted}. Ensure the mother is scheduled and the vaccine stock is available.`;
    }
    if (immunizations.length === 0) {
      return "Mama AI reminder: No maternal immunizations recorded yet. Add the first vaccine to start tracking.";
    }
    return "Mama AI reminder: All recorded maternal immunizations are up to date. Keep monitoring for new schedules.";
  }, [stats.nextDue, immunizations.length]);

  const renderImmunizationTable = () => {
    if (loadingImmunizations) {
      return (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="size-6 animate-spin text-primary" />
          <span className="ml-3 text-gray-600">Loading immunization data...</span>
        </div>
      );
    }

    if (immunizationError) {
      return (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3">
          <AlertCircle className="size-5" />
          <p>{immunizationError}</p>
        </div>
      );
    }

    if (immunizations.length === 0) {
      return (
        <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-8 text-center text-gray-500">
          No maternal immunization records found. Use the button above to add the first record.
        </div>
      );
    }

    return (
      <div className="overflow-x-auto bg-white border border-gray-100 rounded-2xl shadow-sm">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">
                Vaccine
              </th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">
                Dose
              </th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">
                Date Given
              </th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">
                Next Dose
              </th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">
                Batch
              </th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">
                Site
              </th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">
                Provider
              </th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">
                Status
              </th>
              <th className="px-4 py-3 text-right font-semibold text-gray-700">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {immunizations.map((record) => (
              <tr key={record.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3 font-medium text-gray-900">
                  {record.vaccine}
                </td>
                <td className="px-4 py-3 text-gray-600">{record.dose}</td>
                <td className="px-4 py-3 text-gray-600">
                  {record.dateAdministeredLabel}
                </td>
                <td className="px-4 py-3 text-gray-600">
                  {record.nextDoseLabel}
                </td>
                <td className="px-4 py-3 text-gray-600">
                  {record.batchNumber || "—"}
                </td>
                <td className="px-4 py-3 text-gray-600">
                  {record.site || "—"}
                </td>
                <td className="px-4 py-3 text-gray-600">
                  {record.provider || "—"}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                      record.status === "Completed" || record.status === "Done"
                        ? "bg-green-100 text-green-700"
                        : record.status === "Scheduled"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    <CheckCircle2 className="size-3.5" />
                    {record.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => openEditModal(record)}
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold border border-primary/30 text-primary hover:bg-primary/10 transition-colors"
                  >
                    <Edit className="size-3.5" />
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-teal-100 via-pink-50 to-white dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
      <Header />
      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="bg-white/90 backdrop-blur-sm border border-teal-100 shadow-xl rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col gap-6">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-2xl bg-gradient-to-br from-[#0891B2] via-[#3FBBC0] to-[#FF7B9C] text-white shadow-lg">
                    <Syringe className="size-8" />
                  </div>
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                      Maternal Immunization
                    </h1>
                    <p className="text-sm sm:text-base text-gray-600 mt-2">
                      Record, track, and educate mothers on pregnancy vaccines.{" "}
                      {resolvedMotherName
                        ? `Currently viewing records for ${resolvedMotherName}.`
                        : motherId
                        ? "Mother profile details unavailable."
                        : "Provide a motherId or patientId to load records."}
                    </p>
                    {motherId && (
                      <p className="mt-1 text-xs text-gray-500">
                        Mother ID: {motherId}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <button
                    type="button"
                    onClick={openAddModal}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-[#0891B2] via-[#3FBBC0] to-[#FF7B9C] text-white font-semibold shadow-lg hover:shadow-2xl transition-all duration-200"
                    disabled={!motherId || saving}
                  >
                    <Plus className="size-5" />
                    Add Immunization
                  </button>
                  <div className="rounded-2xl border border-teal-100 bg-teal-50 px-4 py-3 text-sm text-teal-800">
                    <p className="font-semibold flex items-center gap-2">
                      <Clock className="size-4" />
                      Latest update
                    </p>
                    <p>
                      {stats.nextDue
                        ? `Next dose: ${stats.nextDue.label} on ${formatDateDisplay(
                            stats.nextDue.date
                          )}`
                        : "No upcoming doses in the next 30 days."}
                    </p>
                  </div>
                </div>
              </div>

              {feedback && (
                <div className="flex items-center gap-3 bg-teal-50 border border-teal-200 text-teal-800 rounded-2xl px-4 py-3">
                  <Sparkles className="size-5" />
                  <p>{feedback}</p>
                </div>
              )}

              {resolvingMother && (
                <div className="flex items-center gap-3 bg-blue-50 border border-blue-200 text-blue-700 rounded-2xl px-4 py-3">
                  <Loader2 className="size-5 animate-spin" />
                  <p>Resolving patient details...</p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-[#0891B2]/20 bg-[#0891B2]/10 px-5 py-4">
                  <p className="text-xs font-semibold text-[#0891B2]/80 uppercase tracking-wide">
                    Total Vaccines
                  </p>
                  <p className="text-3xl font-bold text-[#0891B2]">
                    {stats.total}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#22C55E]/20 bg-[#22C55E]/10 px-5 py-4">
                  <p className="text-xs font-semibold text-[#15803D]/80 uppercase tracking-wide">
                    Completed
                  </p>
                  <p className="text-3xl font-bold text-[#15803D]">
                    {stats.completed}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#F59E0B]/20 bg-[#F59E0B]/10 px-5 py-4">
                  <p className="text-xs font-semibold text-[#B45309]/80 uppercase tracking-wide">
                    Due Soon
                  </p>
                  <p className="text-3xl font-bold text-[#B45309]">
                    {stats.upcoming}
                  </p>
                </div>
              </div>

              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-gray-900">
                    Immunization Records
                  </h2>
                  <p className="text-xs text-gray-500">
                    Updates sync instantly with Firestore
                  </p>
                </div>
                {renderImmunizationTable()}
              </section>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 bg-white border border-pink-100 rounded-3xl shadow-lg p-6 sm:p-8 space-y-4">
              <div className="flex items-center gap-3">
                <FileText className="size-6 text-[#EC4899]" />
                <h2 className="text-xl font-semibold text-gray-900">
                  Educational Tips
                </h2>
              </div>
              {loadingTips ? (
                <div className="flex items-center gap-3 text-gray-600">
                  <Loader2 className="size-5 animate-spin" />
                  Loading maternal education tips...
                </div>
              ) : tipsError ? (
                <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 text-amber-700 rounded-2xl px-4 py-3">
                  <AlertCircle className="size-5" />
                  <p>{tipsError}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {educationTips.map((tip) => (
                    <article
                      key={tip.id}
                      className="rounded-2xl border border-pink-100 bg-pink-50/60 px-4 py-5"
                    >
                      <h3 className="text-base font-semibold text-gray-900">
                        {tip.title}
                      </h3>
                      <p className="text-sm text-gray-600 mt-2">{tip.content}</p>
                      <div className="mt-3 text-xs text-gray-500 flex items-center justify-between">
                        <span>{tip.createdAt || "Updated recently"}</span>
                        {tip.source && (
                          <span className="text-gray-400">Source: {tip.source}</span>
                        )}
                      </div>
                    </article>
                  ))}
                  {educationTips.length === 0 && (
                    <div className="border border-dashed border-pink-200 rounded-2xl px-4 py-6 text-center text-sm text-pink-600">
                      No maternal immunization tips found. Add the first tip in Firestore to display it here.
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="bg-white border border-teal-100 rounded-3xl shadow-lg p-6 sm:p-8 space-y-4">
              <div className="flex items-center gap-3">
                <Calendar className="size-6 text-[#0891B2]" />
                <h2 className="text-xl font-semibold text-gray-900">
                  Mama AI Reminder
                </h2>
              </div>
              <div className="rounded-2xl border border-teal-100 bg-teal-50/60 px-4 py-5 text-sm text-gray-700 space-y-3">
                <p>{mamaAiReminder}</p>
                <p className="text-xs text-gray-500">
                  Tip: Use the chat assistant below to generate personalised guidance.
                </p>
              </div>
              <div className="h-[420px]">
                <MamaAI type="mother" />
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full border border-gray-100">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <Syringe className="size-5 text-primary" />
                <h3 className="text-lg font-semibold text-gray-900">
                  {editingId ? "Update Maternal Immunization" : "Add Maternal Immunization"}
                </h3>
              </div>
            </div>
            <form onSubmit={handleSubmit} className="px-6 py-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className={labelClass}>Vaccine *</label>
                  <input
                    type="text"
                    required
                    value={formState.vaccine}
                    onChange={(event) => handleChange("vaccine", event.target.value)}
                    placeholder="e.g., Tetanus (TT)"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Dose</label>
                  <input
                    type="text"
                    value={formState.dose}
                    onChange={(event) => handleChange("dose", event.target.value)}
                    placeholder="e.g., Dose 2"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Date Administered</label>
                  <input
                    type="date"
                    value={formState.dateAdministered}
                    onChange={(event) => handleChange("dateAdministered", event.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Next Dose Date</label>
                  <input
                    type="date"
                    value={formState.nextDoseDate}
                    onChange={(event) => handleChange("nextDoseDate", event.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Batch / Lot Number</label>
                  <input
                    type="text"
                    value={formState.batchNumber}
                    onChange={(event) => handleChange("batchNumber", event.target.value)}
                    placeholder="e.g., BATCH-12345"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Administration Site</label>
                  <input
                    type="text"
                    value={formState.site}
                    onChange={(event) => handleChange("site", event.target.value)}
                    placeholder="e.g., Left arm"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Provider</label>
                  <input
                    type="text"
                    value={formState.provider}
                    onChange={(event) => handleChange("provider", event.target.value)}
                    placeholder="e.g., Nurse Amina"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Status</label>
                  <select
                    value={formState.status}
                    onChange={(event) => handleChange("status", event.target.value)}
                    className={inputClass}
                  >
                    {statusOptions.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className={labelClass}>Notes</label>
                  <textarea
                    rows={4}
                    value={formState.notes}
                    onChange={(event) => handleChange("notes", event.target.value)}
                    placeholder="Add dosing notes, reactions, or follow-up instructions..."
                    className={textareaClass}
                  />
                </div>

                <div className="col-span-full flex justify-end gap-3 pt-2">
                  <button type="button" onClick={closeModal} className={secondaryButtonClass} disabled={saving}>
                    Cancel
                  </button>
                  <button type="submit" disabled={saving} className={primaryButtonClass}>
                    {saving ? "Saving..." : editingId ? "Update Record" : "Save Record"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}


