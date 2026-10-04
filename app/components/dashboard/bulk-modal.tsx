import { type ChangeEvent, type MouseEvent, useCallback } from "react";

export function BulkModal({
  addBulkVehicles,
  bulkPlates,
  close,
  setBulkPlates,
}: {
  readonly addBulkVehicles: (event: React.FormEvent<HTMLFormElement>) => void;
  readonly bulkPlates: string;
  readonly close: () => void;
  readonly setBulkPlates: (value: string) => void;
}) {
  const handleMouseDown = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (event.target === event.currentTarget) {
        close();
      }
    },
    [close]
  );

  const handlePlatesChange = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => {
      setBulkPlates(event.target.value);
    },
    [setBulkPlates]
  );

  return (
    <div
      className="modal-backdrop"
      onMouseDown={handleMouseDown}
      role="presentation"
    >
      <section aria-labelledby="bulk-title" aria-modal="true" className="bulk-modal" role="dialog">
        <button aria-label="Close bulk vehicle dialog" className="modal-close" onClick={close} type="button">
          ×
        </button>
        <p className="eyebrow">Fleet import</p>
        <h2 id="bulk-title">Add bulk VRMs</h2>
        <p>Paste registrations separated by commas or one per line. We&apos;ll check each one with DVSA.</p>
        <form onSubmit={addBulkVehicles}>
          <label htmlFor="bulk-registrations">Vehicle registrations</label>
          <textarea
            id="bulk-registrations"
            onChange={handlePlatesChange}
            rows={6}
            value={bulkPlates}
          />
          <div className="modal-actions">
            <button className="secondary-button" onClick={close} type="button">
              Cancel
            </button>
            <button className="primary-button" type="submit">
              Check &amp; add vehicles
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
