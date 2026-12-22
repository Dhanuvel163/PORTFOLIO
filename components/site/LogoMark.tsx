/**
 * The brand mark, "D_": the heavy D from the hero lettering followed by a violet terminal cursor.
 * Set in type (Archivo, the display face), so it matches the name exactly. The D takes the current
 * text colour and flips with the ground; the cursor is always violet. Styles live in globals.css
 * (.logo-mark, .logo-caret). The favicon and app icons in public/ are this mark on a night tile.
 */
export default function LogoMark({ className = '' }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`logo-mark ${className}`}>
      D<span className="logo-caret" />
    </span>
  )
}
