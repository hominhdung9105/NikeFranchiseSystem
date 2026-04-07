const InspectorProgressTimeline = ({ progressLoading, progressError, progressList, formatDateTime }) => (
  <section className="inspector-stores__panel inspector-stores__panel--timeline">
    <div className="inspector-stores__panel-head">
      <div>
        <h2>Progress Timeline</h2>
        <p>Read-only history for the selected store, ordered from newest to oldest.</p>
      </div>
    </div>

    {progressLoading ? <div className="inspector-stores__state">Loading construction progress...</div> : null}
    {progressError ? <div className="inspector-stores__state inspector-stores__state--error">{progressError}</div> : null}

    {!progressLoading ? (
      <div className="inspector-stores__timeline">
        {progressList.map((item) => (
          <article key={item.id} className="inspector-stores__timeline-card">
            <div className="inspector-stores__timeline-head">
              <div className="inspector-stores__timeline-head-meta">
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
          </article>
        ))}

        {!progressError && progressList.length === 0 ? (
          <div className="inspector-stores__state">No progress records found for this store.</div>
        ) : null}
      </div>
    ) : null}
  </section>
);

export default InspectorProgressTimeline;
