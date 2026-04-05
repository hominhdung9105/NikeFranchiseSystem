import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import InspectorShell from "../components/InspectorShell.jsx";
import {
  createConstructionProgress,
  deleteConstructionProgress,
  getConstructionProgressByStore,
  getInspectorStores,
  updateConstructionProgress,
} from "../api/inspectorApi.js";

const cardStyle = {
  padding: 24,
  borderRadius: 24,
  background: "linear-gradient(180deg, rgba(11, 16, 29, 0.92), rgba(7, 12, 21, 0.94))",
  border: "1px solid rgba(255, 255, 255, 0.08)",
  boxShadow: "0 20px 44px rgba(0, 0, 0, 0.28)",
};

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

  const canSubmit = useMemo(
    () => Boolean(selectedStoreId && form.stageName.trim() && form.description.trim()),
    [selectedStoreId, form.stageName, form.description]
  );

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
        toast.success(form.advanceStoreStage ? "Progress updated and store stage advanced." : "Progress updated successfully.");
      } else {
        await createConstructionProgress({
          storeId: selectedStoreId,
          stageName: form.stageName,
          description: form.description,
          image: form.image,
          advanceStoreStage: form.advanceStoreStage,
        });
        toast.success(form.advanceStoreStage ? "Progress saved and store stage advanced." : "Progress saved successfully.");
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
      subtitle="Review assigned stores and update construction progress with the inspector endpoints."
    >
      {loading ? <div style={{ padding: 14, borderRadius: 14, background: "rgba(19, 25, 38, 0.86)" }}>Loading stores...</div> : null}
      {error ? <div style={{ padding: 14, borderRadius: 14, background: "rgba(19, 25, 38, 0.86)", color: "#ffb3b3" }}>{error}</div> : null}

      {!loading ? (
        <section style={{ display: "grid", gap: 20, gridTemplateColumns: "minmax(320px, 420px) minmax(0, 1fr)" }}>
          <div style={cardStyle}>
            <h2 style={{ marginTop: 0 }}>Assigned Stores</h2>
            <div style={{ display: "grid", gap: 12 }}>
              {stores.map((store) => {
                const isActive = selectedStore?.storeId === store.storeId;
                return (
                  <button
                    key={store.storeId}
                    type="button"
                    onClick={() => handleSelectStore(store.storeId)}
                    style={{
                      width: "100%",
                      textAlign: "left",
                      padding: "16px 18px",
                      borderRadius: 18,
                      border: isActive ? "1px solid rgba(255, 161, 74, 0.48)" : "1px solid rgba(255, 255, 255, 0.08)",
                      background: "rgba(8, 14, 26, 0.74)",
                      color: "#f6f7fb",
                      cursor: "pointer",
                      boxShadow: isActive ? "0 0 0 1px rgba(255, 161, 74, 0.3), 0 20px 36px rgba(0, 0, 0, 0.22)" : "none",
                    }}
                  >
                    <strong>{store.storeName || store.storeId}</strong>
                    <small style={{ display: "block", marginTop: 6, color: "var(--text-secondary, #b7bfcc)" }}>
                      Region: {store.region || "-"}
                    </small>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
                      <span style={{ display: "inline-flex", padding: "8px 12px", borderRadius: 999, background: "rgba(255,255,255,0.06)" }}>
                        {store.status || "Unknown"}
                      </span>
                      <span style={{ display: "inline-flex", padding: "8px 12px", borderRadius: 999, background: "rgba(255,255,255,0.06)" }}>
                        Updates: {store.progressUpdates}
                      </span>
                    </div>
                  </button>
                );
              })}

              {stores.length === 0 ? <div>No stores found.</div> : null}
            </div>
          </div>

          <div style={{ display: "grid", gap: 18 }}>
            <section style={cardStyle}>
              <h2 style={{ marginTop: 0 }}>{selectedStore?.storeName || "Select a store"}</h2>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 12, marginBottom: 18 }}>
                <span style={{ display: "inline-flex", padding: "8px 12px", borderRadius: 999, background: "rgba(255,255,255,0.06)" }}>
                  Status: {selectedStore?.status || "Unknown"}
                </span>
                <span style={{ display: "inline-flex", padding: "8px 12px", borderRadius: 999, background: "rgba(255,255,255,0.06)" }}>
                  Region: {selectedStore?.region || "-"}
                </span>
                <span style={{ display: "inline-flex", padding: "8px 12px", borderRadius: 999, background: "rgba(255,255,255,0.06)" }}>
                  Progress updates: {selectedStore?.progressUpdates ?? 0}
                </span>
              </div>

              <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14 }}>
                <div style={{ display: "grid", gap: 14, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
                  <label style={{ display: "grid", gap: 8 }}>
                    <span>Stage Name</span>
                    <input
                      value={form.stageName}
                      onChange={(event) => setForm((prev) => ({ ...prev, stageName: event.target.value }))}
                      placeholder="e.g. Interior completed"
                      style={{ width: "100%", padding: "12px 14px", borderRadius: 14, border: "1px solid rgba(255,255,255,0.1)", background: "rgba(8, 14, 26, 0.78)", color: "#f6f7fb" }}
                    />
                  </label>
                  <label style={{ display: "grid", gap: 8 }}>
                    <span>{form.id ? "Upload New Image" : "Upload Image"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(event) => {
                        const nextFile = event.target.files?.[0] || null;
                        setForm((prev) => ({ ...prev, image: nextFile }));
                      }}
                      style={{ width: "100%", padding: "12px 14px", borderRadius: 14, border: "1px solid rgba(255,255,255,0.1)", background: "rgba(8, 14, 26, 0.78)", color: "#f6f7fb" }}
                    />
                    {form.image ? (
                      <small style={{ color: "var(--text-secondary, #b7bfcc)" }}>Selected file: {form.image.name}</small>
                    ) : form.currentImageUrl ? (
                      <a href={form.currentImageUrl} target="_blank" rel="noreferrer" style={{ color: "#ffbe73" }}>
                        Open current image
                      </a>
                    ) : (
                      <small style={{ color: "var(--text-secondary, #b7bfcc)" }}>No image selected.</small>
                    )}
                  </label>
                </div>

                <label style={{ display: "grid", gap: 8 }}>
                  <span>Description</span>
                  <textarea
                    value={form.description}
                    onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
                    placeholder="Describe what was completed or checked"
                    rows={5}
                    style={{ width: "100%", padding: "12px 14px", borderRadius: 14, border: "1px solid rgba(255,255,255,0.1)", background: "rgba(8, 14, 26, 0.78)", color: "#f6f7fb", resize: "vertical" }}
                  />
                </label>

                <label style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                  <input
                    type="checkbox"
                    checked={form.advanceStoreStage}
                    onChange={(event) => setForm((prev) => ({ ...prev, advanceStoreStage: event.target.checked }))}
                  />
                  <span>Advance store stage after saving this progress</span>
                </label>

                <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                  <button
                    type="submit"
                    disabled={!canSubmit || saving || !selectedStoreId}
                    style={{ padding: "12px 18px", borderRadius: 14, border: "none", cursor: "pointer", fontWeight: 700, background: "linear-gradient(135deg, #ff9f43, #ff6b35)", color: "#111" }}
                  >
                    {saving ? "Saving..." : form.id ? "Update Progress" : "Save Progress"}
                  </button>
                  {form.id ? (
                    <button
                      type="button"
                      onClick={() => setForm(createInitialForm())}
                      style={{ padding: "12px 18px", borderRadius: 14, border: "none", cursor: "pointer", fontWeight: 700, background: "rgba(255,255,255,0.08)", color: "#f6f7fb" }}
                    >
                      Cancel Edit
                    </button>
                  ) : null}
                </div>
              </form>
            </section>

            <section style={cardStyle}>
              <h3 style={{ marginTop: 0 }}>Progress Timeline</h3>
              {progressLoading ? <div>Loading construction progress...</div> : null}
              {progressError ? <div style={{ color: "#ffb3b3" }}>{progressError}</div> : null}

              {!progressLoading ? (
                <div style={{ display: "grid", gap: 12 }}>
                  {progressList.map((item) => (
                    <article
                      key={item.id}
                      style={{
                        padding: "16px 18px",
                        borderRadius: 18,
                        background: "rgba(8, 14, 26, 0.72)",
                        border: "1px solid rgba(255, 255, 255, 0.08)",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", color: "var(--text-secondary, #b7bfcc)", fontSize: "0.9rem" }}>
                        <span>{item.stageName || "Progress"}</span>
                        <span>{formatDateTime(item.createdAt)}</span>
                      </div>
                      <p style={{ marginTop: 10, marginBottom: 0 }}>{item.description || "-"}</p>
                      {item.imageUrl ? (
                        <a href={item.imageUrl} target="_blank" rel="noreferrer" style={{ display: "inline-block", marginTop: 10 }}>
                          Open image
                        </a>
                      ) : null}
                      <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                        <button
                          type="button"
                          onClick={() => handleEditProgress(item)}
                          style={{ padding: "10px 14px", borderRadius: 12, border: "none", cursor: "pointer", fontWeight: 700, background: "rgba(255,255,255,0.08)", color: "#f6f7fb" }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProgress(item.id)}
                          style={{ padding: "10px 14px", borderRadius: 12, border: "none", cursor: "pointer", fontWeight: 700, background: "rgba(255,107,107,0.18)", color: "#ffb3b3" }}
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  ))}

                  {!progressError && progressList.length === 0 ? <div>No progress records found for this store.</div> : null}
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



