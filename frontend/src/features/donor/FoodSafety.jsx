export default function FoodSafety() {
  return <fieldset className="space-y-4 border-y border-line py-5">
    <legend className="text-xl">Quantity and handling</legend>
    <label className="block">Quantity and unit<input className="control" name="quantity" placeholder="e.g. 4 trays or 12 kg" maxLength={80} required pattern=".*\S.*" /></label>
    <div className="grid sm:grid-cols-2 gap-3">
      <label>Prepared at<input className="control" name="prepared" type="datetime-local" required /></label>
      <label>Pickup deadline<input className="control" name="deadline" type="datetime-local" required /></label>
    </div>
    <p className="text-sm text-muted">Use local time. Set the deadline using your kitchen's food safety procedures.</p>
    <label className="block">Storage conditions<input className="control" name="storage" maxLength={200} required placeholder="Storage method and temperature if known" /></label>
    <label className="block">Allergens and handling instructions<textarea className="control" name="safety" required maxLength={500} placeholder="Include known allergens and any uncertainty" /></label>
  </fieldset>;
}
