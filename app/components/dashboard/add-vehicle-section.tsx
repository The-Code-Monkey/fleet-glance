import { type ChangeEvent, useCallback } from "react";

export function AddVehicleSection({
  addVehicle,
  plate,
  setPlate,
}: {
  readonly addVehicle: (event: React.FormEvent<HTMLFormElement>) => void;
  readonly plate: string;
  readonly setPlate: (value: string) => void;
}) {
  const handlePlateChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      setPlate(event.target.value);
    },
    [setPlate]
  );

  return (
    <section className="add-section" id="add-vehicle">
      <p className="eyebrow">New vehicle</p>
        <h2>Add to your fleet</h2>
        <p>Enter a registration to check its DVSA record.</p>
      <form onSubmit={addVehicle}>
        <label htmlFor="registration">Vehicle registration</label>
        <div className="form-row">
          <input
            id="registration"
            onChange={handlePlateChange}
            placeholder="e.g. LK21 XPT"
            value={plate}
          />
          <button className="primary-button" type="submit">
            Check &amp; add vehicle
          </button>
        </div>
      </form>
    </section>
  );
}
