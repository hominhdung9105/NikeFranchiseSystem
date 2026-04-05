import { useEffect, useMemo, useState } from "react";
import { ImagePlus, PencilLine, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import InspectorShell from "../components/InspectorShell.jsx";
import {
  createConstructionProgress,
  deleteConstructionProgress,
  getConstructionProgressByStore,
  getInspectorStores,
  updateConstructionProgress,
} from "../api/inspectorApi.js";
import "./InspectorStoresPage.css";

const createInitialForm = () => ({
  id: "",
  stageName: "",
  description: "",
  image: null,
  currentImageUrl: "",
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

  const handleEditProgress = (item) => {
    setForm({
      id: item.id,
      stageName: item.stageName || "",
      description: item.description || "",
      image: null,
      currentImageUrl: item.imageUrl || "",
      advanceStoreStage: false,
    });
  };

  const refreshAfterMutation = async (storeId) => {
    await loadStores();
    await loadProgress(storeId);
  };

  const handleDeleteProgress = async (progressId) => {
    try {
      await deleteConstructionProgress(progressId);
      toast.success("Progress deleted successfully.");
      if (form.id === progressId) {
        setForm(createInitialForm());
      }
      await refreshAfterMutation(selectedStoreId);
    } catch (apiError) {
      toast.error(apiError.message || "Unable to delete progress.");
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!selectedStoreId || !canSubmit) return;

    try {
      setSaving(true);

      if (form.id) {
        await updateConstructionProgress(form.id, {
          stageName: form.stageName,
          description: form.description,
          image: form.image,
          advanceStoreStage: form.advanceStoreStage,
        });
        toast.success(form.advanceStoreStage ? "Progress updated and stage advanced." : "Progress updated successfully.");
      } else {
        await createConstructionProgress({
          storeId: selectedStoreId,
          stageName: form.stageName,
          description: form.description,
          image: form.image,
          advanceStoreStage: form.advanceStoreStage,
        });
        toast.success(form.advanceStoreStage ? "Progress saved and stage advanced." : "Progress saved successfully.");
      }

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
          <aside className="inspector-stores__sidebar">
            <div className="inspector-stores__panel">
              <div className="inspector-stores__panel-head">
                <div>
                  <h2>Assigned Stores</h2>
                  <p>Select one store to review progress and save a new update.</p>
                </div>
              </div>

              <div className="inspector-stores__store-list">
                {stores.map((store) => {
                  const isActive = selectedStore?.storeId === store.storeId;
                  return (
                    <button
                      key={store.storeId}
                      type="button"
                      className={`inspector-stores__store-card ${isActive ? "inspector-stores__store-card--active" : ""}`}
                      onClick={() => handleSelectStore(store.storeId)}
                    >
                      <div className="inspector-stores__store-main">
                        <strong>{store.storeName || store.storeId}</strong>
                        <small>{store.region || "-"}</small>
                      </div>
                      <div className="inspector-stores__store-meta">
                        <span>{store.status || "Unknown"}</span>
                        <span>{store.progressUpdates} updates</span>
                      </div>
                    </button>
                  );
                })}

                {stores.length === 0 ? <div className="inspector-stores__state">No stores found.</div> : null}
              </div>
            </div>
          </aside>

          <div className="inspector-stores__content">
            <section className="inspector-stores__panel">
              <div className="inspector-stores__panel-head">
                <div>
                  <h2>{selectedStore?.storeName || "Select a store"}</h2>
                  <p>Fill in a short milestone update, attach an image if needed, and optionally move the store forward.</p>
                </div>
              </div>

              <div className="inspector-stores__hero">
                <div className="inspector-stores__hero-card">
                  <span>Status</span>
                  <strong>{selectedStore?.status || "Unknown"}</strong>
                </div>
                <div className="inspector-stores__hero-card">
                  <span>Region</span>
                  <strong>{selectedStore?.region || "-"}</strong>
                </div>
                <div className="inspector-stores__hero-card">
                  <span>Progress updates</span>
                  <strong>{selectedStore?.progressUpdates ?? 0}</strong>
                </div>
              </div>

              <form className="inspector-stores__form" onSubmit={handleSubmit}>
                <div className="inspector-stores__form-grid">
                  <label className="inspector-stores__field">
                    <span>Stage name</span>
                    <input
                      value={form.stageName}
                      onChange={(event) => setForm((prev) => ({ ...prev, stageName: event.target.value }))}
                      placeholder="Interior completed"
                    />
                  </label>

                  <label className="inspector-stores__field">
                    <span>Progress image</span>
                    <div className="inspector-stores__upload">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(event) => {
                          const nextFile = event.target.files?.[0] || null;
                          setForm((prev) => ({ ...prev, image: nextFile }));
                        }}
                      />
                      <div className="inspector-stores__upload-copy">
                        <ImagePlus size={18} />
                        <div>
                          <strong>{form.image ? form.image.name : form.currentImageUrl ? "Current image attached" : "Choose an image"}</strong>
                          <small>
                            {form.image
                              ? "Ready to upload with this progress update."
                              : form.currentImageUrl
                                ? "Keep the current image or replace it with a new one."
                                : "PNG, JPG, or any image file supported by your browser."}
                          </small>
                        </div>
                      </div>
                    </div>
                    {form.currentImageUrl && !form.image ? (
                      <a className="inspector-stores__link" href={form.currentImageUrl} target="_blank" rel="noreferrer">
                        Open current image
                      </a>
                    ) : null}
                  </label>
                </div>

                <label className="inspector-stores__field">
                  <span>Description</span>
                  <textarea
                    value={form.description}
                    onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
                    placeholder="Describe what was completed, checked, or observed at this stage."
                    rows={5}
                  />
                </label>

                <label className="inspector-stores__checkbox">
                  <input
                    type="checkbox"
                    checked={form.advanceStoreStage}
                    onChange={(event) => setForm((prev) => ({ ...prev, advanceStoreStage: event.target.checked }))}
                  />
                  <div>
                    <strong>Advance store stage after saving</strong>
                    <small>Use this only when the current milestone is fully completed and the store is ready for the next workflow step.</small>
                  </div>
                </label>

                <div className="inspector-stores__actions">
                  <button type="submit" disabled={!canSubmit || saving || !selectedStoreId} className="inspector-stores__primary">
                    <Save size={16} />
                    <span>{saving ? "Saving..." : form.id ? "Update Progress" : "Save Progress"}</span>
                  </button>
                  {form.id ? (
                    <button type="button" className="inspector-stores__secondary" onClick={() => setForm(createInitialForm())}>
                      Reset Form
                    </button>
                  ) : null}
                </div>
              </form>
            </section>

            <section className="inspector-stores__panel">
              <div className="inspector-stores__panel-head">
                <div>
                  <h2>Progress Timeline</h2>
                  <p>Edit the latest entries quickly or remove an entry that was saved by mistake.</p>
                </div>
              </div>

              {progressLoading ? <div className="inspector-stores__state">Loading construction progress...</div> : null}
              {progressError ? <div className="inspector-stores__state inspector-stores__state--error">{progressError}</div> : null}

              {!progressLoading ? (
                <div className="inspector-stores__timeline">
                  {progressList.map((item) => (
                    <article key={item.id} className="inspector-stores__timeline-card">
                      <div className="inspector-stores__timeline-head">
                        <div>
                          <strong>{item.stageName || "Progress"}</strong>
                          <small>{formatDateTime(item.createdAt)}</small>
                        </div>
                        {item.imageUrl ? (
                          <a className="inspector-stores__link" href={item.imageUrl} target="_blank" rel="noreferrer">
                            Open image
                          </a>
                        ) : null}
                      </div>

                      <p>{item.description || "-"}</p>

                      <div className="inspector-stores__timeline-actions">
                        <button type="button" className="inspector-stores__secondary" onClick={() => handleEditProgress(item)}>
                          <PencilLine size={16} />
                          <span>Edit</span>
                        </button>
                        <button type="button" className="inspector-stores__danger" onClick={() => handleDeleteProgress(item.id)}>
                          <Trash2 size={16} />
                          <span>Delete</span>
                        </button>
                      </div>
                    </article>
                  ))}

                  {!progressError && progressList.length === 0 ? (
                    <div className="inspector-stores__state">No progress records found for this store.</div>
                  ) : null}
                </div>
              ) : null}
            </section>
          </div>
        </section>
      ) : null}
    </InspectorShell>
  );
};

export default InspectorStoresPage;
