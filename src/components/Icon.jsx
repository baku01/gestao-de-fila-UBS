/** Ícone do sprite SVG definido em index.html. */
export function Icon({ name, className = 'icon' }) {
  return (
    <svg className={className} aria-hidden="true" focusable="false">
      <use href={`#i-${name}`} />
    </svg>
  );
}
