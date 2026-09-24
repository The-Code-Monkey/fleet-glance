export function AddVehicleSection({
  addVehicle,
  plate,
  setPlate,
}: {
  readonly addVehicle: (event: React.FormEvent<HTMLFormElement>) => void;
  readonly plate: string;
  readonly setPlate: (value: string) => void;
}) {
  return (
    <section className="add-section" id="add-vehicle">
      <div>
        <p className="eyebrow">New vehicle</p>
        <h2>Add to your fleet</h2>
        <p>Enter a registration to check its DVSA record.</p>
      </div>
      <form onSubmit={addVehicle}>
        <label htmlFor="registration">Vehicle registration</label>
        <div className="form-row">
          <input
            id="registration"
            onChange={(event) => {
              setPlate(event.target.value);
            }}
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
