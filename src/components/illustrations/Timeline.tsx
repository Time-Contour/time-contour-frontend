export function Timeline() {
  return (
    <div className="timeline-art" aria-hidden="true">
      <div className="timeline-line" />
      {[0, 1, 2].map((n) => (
        <div className={`timeline-row timeline-row-${n}`} key={n}>
          <span className="timeline-node" />
          <span className="timeline-track" />
          <span className="timeline-block" />
          <span className="timeline-end" />
        </div>
      ))}
    </div>
  )
}
