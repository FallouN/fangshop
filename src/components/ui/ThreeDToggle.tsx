import { use3DOptIn } from "@/hooks/use3DOptIn";
import { useWebGLSupport } from "@/hooks/useWebGLSupport";

export function ThreeDToggle() {
  const { enabled, toggle } = use3DOptIn();
  const webgl = useWebGLSupport();
  if (!webgl) return null;
  return (
    <button
      type="button"
      className={`three-toggle${enabled ? " three-toggle--on" : ""}`}
      onClick={toggle}
      aria-pressed={enabled}
      aria-label={enabled ? "Couper la 3D" : "Activer la 3D"}
      title={enabled ? "Couper la 3D" : "Activer la 3D"}
    >
      <span aria-hidden="true" className="three-toggle__cube" />
      <span>3D</span>
    </button>
  );
}
