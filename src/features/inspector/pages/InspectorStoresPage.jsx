import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import InspectorShell from "../components/InspectorShell.jsx";
import InspectorProgressForm from "../components/InspectorProgressForm.jsx";
import InspectorProgressTimeline from "../components/InspectorProgressTimeline.jsx";
import InspectorStoreList from "../components/InspectorStoreList.jsx";
import {
  createConstructionProgress,
  getConstructionProgressByStore,
  getInspectorStores,
} from "../api/inspectorApi.js";
import "./InspectorStoresPage.css";

const createInitialForm = () => ({
  stageName: "",
  description: "",
  image: null,
  advanceStoreStage: false,
});

const formatDateTime = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

const InspectorStoresPage = () => {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedStoreId, setSelectedStoreId] = useState("");
  const [progressList, setProgressList] = useState([]);
  const [progressLoading, setProgressLoading] = useState(false);
  const [progressError, setProgressError] = useState("");
  const [form, setForm] = useState(createInitialForm());
  const [saving, setSaving] = useState(false);

  const selectedStore = useMemo(
    () => stores.find((store) => store.storeId === selectedStoreId) || null,
    [stores, selectedStoreId]
  );

  const canSubmit = useMemo(
    () => Boolean(selectedStoreId && form.stageName.trim() && form.description.trim()),
    [selectedStoreId, form.stageName, form.description]
  );

  const loadStores = async () => {
    const data = await getInspectorStores();
    const normalized = Array.isArray(data) ? data : [];
    setStores(normalized);
    setSelectedStoreId((current) => {
      if (current && normalized.some((store) => store.storeId === current)) {
        return current;
      }
      return normalized[0]?.storeId || "";
    });
    return normalized;
  };

  const loadProgress = async (storeId) => {
    if (!storeId) {
      setProgressList([]);
      setProgressError("");
      return;
    }

    try {
      setProgressLoading(true);
      setProgressError("");
      const data = await getConstructionProgressByStore(storeId);
      setProgressList(Array.isArray(data) ? data : []);
    } catch (apiError) {
      setProgressError(apiError.message || "Unable to load construction progress.");
      setProgressList([]);
    } finally {
      setProgressLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const boot = async () => {
      try {
        setLoading(true);
        setError("");
        const data = await getInspectorStores();

        if (cancelled) return;

        const normalized = Array.isArray(data) ? data : [];
        setStores(normalized);
        setSelectedStoreId(normalized[0]?.storeId || "");
      } catch (apiError) {
        if (!cancelled) {
          setError(apiError.message || "Unable to load stores.");
          setStores([]);
          setSelectedStoreId("");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    boot();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    loadProgress(selectedStoreId);
  }, [selectedStoreId]);

  const handleSelectStore = (storeId) => {
    setSelectedStoreId(storeId);
    setForm(createInitialForm());
  };

  const handleFormFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const refreshAfterMutation = async (storeId) => {
    await loadStores();
    await loadProgress(storeId);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!selectedStoreId || !canSubmit) return;

    try {
      setSaving(true);
      await createConstructionProgress({
        storeId: selectedStoreId,
        stageName: form.stageName,
        description: form.description,
        image: form.image,
        advanceStoreStage: form.advanceStoreStage,
      });

      toast.success(form.advanceStoreStage ? "Progress saved and stage advanced." : "Progress saved successfully.");
      setForm(createInitialForm());
      await refreshAfterMutation(selectedStoreId);
    } catch (apiError) {
      toast.error(apiError.message || "Unable to save progress.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <InspectorShell
      title="Inspector Stores"
      subtitle="Review assigned stores, document construction progress, and prepare each store for its next stage."
    >
      {loading ? <div className="inspector-stores__state">Loading stores...</div> : null}
      {error ? <div className="inspector-stores__state inspector-stores__state--error">{error}</div> : null}

      {!loading ? (
        <section className="inspector-stores">
          <InspectorStoreList
            stores={stores}
            selectedStoreId={selectedStore?.storeId || ""}
            onSelectStore={handleSelectStore}
          />

          <div className="inspector-stores__content">
            <div className="inspector-stores__workspace">
              <InspectorProgressForm
                selectedStore={selectedStore}
                selectedStoreId={selectedStoreId}
                form={form}
                saving={saving}
                canSubmit={canSubmit}
                onFieldChange={handleFormFieldChange}
                onImageChange={(file) => handleFormFieldChange("image", file)}
                onSubmit={handleSubmit}
              />

              <InspectorProgressTimeline
                progressLoading={progressLoading}
                progressError={progressError}
                progressList={progressList}
                formatDateTime={formatDateTime}
              />
            </div>
          </div>
        </section>
      ) : null}
    </InspectorShell>
  );
};

export default InspectorStoresPage;
