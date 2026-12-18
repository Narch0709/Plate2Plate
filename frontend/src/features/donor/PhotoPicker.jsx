import {useRef, useState} from "react";
import {Camera, Trash2} from "lucide-react";
import {PRESET_OPTIONS} from "../../lib/images";
import Icon from "../../components/Icon";


export default function PhotoPicker({photo,setPhoto}) {
  const [expanded, toggle] = useState(() => !window.matchMedia("(max-width: 900px)").matches);
  const fileInputRef = useRef(null);
  const [error, notify] = useState("");

  // Handle donor camera click / photo upload
  function handlePhotoSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    notify("");
    const reader = new FileReader();
    reader.onerror = () => notify("Could not read that file.");
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => notify("Choose a supported image file.");
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxDim = 800;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxDim) {
            height *= maxDim / width;
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width *= maxDim / height;
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        // Compressed base64 JPEG
        const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.78);
        setPhoto(compressedDataUrl);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  }

  return (
        <div className="photography">
          <div className="rounded-lg border border-line bg-white p-4 shadow-xs">
            <button className="photo-toggle" type="button" onClick={()=>toggle(!expanded)} aria-expanded={expanded}>
              <Icon glyph={Camera}/> Food photograph <small>{expanded ? "Hide" : photo ? "Edit" : "Add photo"}</small>
            </button>
            <div className={expanded ? "photo-options" : "hidden"}>
            {error && <p role="alert">{error}</p>}
            <p className="mt-0.5 text-xs text-muted">
              Photograph your food or choose a representative image.
            </p>

            {/* Photo Preview Box */}
            <div className="mt-3 relative h-56 w-full rounded-md border-2 border-dashed border-gray-300 bg-paper overflow-hidden flex items-center justify-center">
              {photo ? (
                <>
                  <img src={photo} alt="Food donation preview" className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-black/30 opacity-100 sm:opacity-0 hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded bg-white/90 backdrop-blur-sm px-3 py-1.5 text-xs font-semibold text-ink hover:bg-white shadow-xs"
                    >
                      <Icon glyph={Camera} /> Retake Photo
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhoto("")}
                      className="rounded bg-danger backdrop-blur-sm px-3 py-1.5 text-xs font-semibold text-white hover:bg-danger shadow-xs"
                    >
                      <Icon glyph={Trash2} /> Remove
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-center p-4">
                  <Icon glyph={Camera} size={40} className="text-brand" />
                  <p className="mt-2 text-xs font-semibold text-ink">No picture added yet</p>
                  <p className="text-[11px] text-muted">Snap with camera or select a photo</p>
                </div>
              )}
            </div>

            {/* Camera / Upload Action Button */}
            <input
              aria-label="Choose a food photograph" id="photo" type="file"
              accept="image/*"
              capture="environment"
              ref={fileInputRef}
              onChange={handlePhotoSelect}
              className="hidden"
            />

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 rounded-md bg-paper border border-brand py-2 text-xs font-semibold text-brand hover:bg-brand hover:text-white transition-colors flex items-center justify-center gap-1.5"
              >
                <span><Icon glyph={Camera} /></span>
                <span>Choose a photo</span>
              </button>
            </div>

            {/* Quick Web Presets */}
            <div className="mt-4 pt-3 border-t border-line">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-muted">
                Or choose a representative photo
              </span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {PRESET_OPTIONS.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setPhoto(opt.url)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium border transition-colors ${
                      photo === opt.url
                        ? "border-brand bg-brand text-white font-semibold"
                        : "border-line bg-paper text-ink hover:border-gray-400"
                    }`}
                  >
                    <Icon glyph={opt.icon} /> {opt.label}
                  </button>
                ))}
              </div>
            </div>
            </div>
          </div>
        </div>
  );
}
