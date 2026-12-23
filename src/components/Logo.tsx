/** Le sceau FANG, redessiné en tracé à partir du fichier d'origine : net à toutes les tailles, prend la couleur du texte. */
export const SCEAU = "M0 0H452V452H0ZM69 60H177V168H69ZM277 60H385V168H277ZM69 229H385V391H316V307H265V391H187V307H138V391H69Z";

export function Logo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 452 452" aria-hidden="true" focusable="false">
      <path d={SCEAU} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}
