import { ImagePlus, Save } from "lucide-react";
import StatusBadge from "@/features/franchiseAdmin/components/statusBadge/StatusBadge.jsx";

const InspectorProgressForm = ({
  selectedStore,
  selectedStoreId,
  form,
  saving,
  canSubmit,
  onFieldChange,
  onImageChange,
  onSubmit,
}) => (
  <section className="inspector-stores__panel inspector-stores__panel--form">
    <div className="inspector-stores__panel-head">
      <div>
        <h2>{selectedStore?.storeName || "Select a store"}</h2>
        <p>Save a new construction milestone with a short description and an optional image.</p>
      </div>
    </div>

    <div className="inspector-stores__hero">
      <div className="inspector-stores__hero-card">
        <span>Status</span>
        <StatusBadge status={selectedStore?.status || "Unknown"} className="inspector-stores__status-badge inspector-stores__status-badge--hero" />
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

    <form className="inspector-stores__form" onSubmit={onSubmit}>
      <div className="inspector-stores__form-grid">
        <label className="inspector-stores__field">
          <span>Stage name</span>
          <input
            value={form.stageName}
            onChange={(event) => onFieldChange("stageName", event.target.value)}
            placeholder="Interior completed"
          />
        </label>

        <label className="inspector-stores__field">
          <span>Progress image</span>
          <div className="inspector-stores__upload">
            <input type="file" accept="image/*" onChange={(event) => onImageChange(event.target.files?.[0] || null)} />
            <div className="inspector-stores__upload-copy">
              <ImagePlus size={18} />
              <div>
                <strong>{form.image ? form.image.name : "Choose an image"}</strong>
                <small>
                  {form.image
                    ? "Ready to upload with this progress update."
                    : "PNG, JPG, or any image file supported by your browser."}
                </small>
              </div>
            </div>
          </div>
        </label>
      </div>

      <label className="inspector-stores__field">
        <span>Description</span>
        <textarea
          value={form.description}
          onChange={(event) => onFieldChange("description", event.target.value)}
          placeholder="Describe what was completed, checked, or observed at this stage."
          rows={5}
        />
      </label>

      <label className="inspector-stores__checkbox">
        <input
          type="checkbox"
          checked={form.advanceStoreStage}
          onChange={(event) => onFieldChange("advanceStoreStage", event.target.checked)}
        />
        <div>
          <strong>Advance store stage after saving</strong>
          <small>Use this only when the current milestone is fully completed and the store is ready for the next workflow step.</small>
        </div>
      </label>

      <div className="inspector-stores__actions">
        <button type="submit" disabled={!canSubmit || saving || !selectedStoreId} className="inspector-stores__primary">
          <Save size={16} />
          <span>{saving ? "Saving..." : "Save Progress"}</span>
        </button>
      </div>
    </form>
  </section>
);

export default InspectorProgressForm;
