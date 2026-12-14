import printer from "./images/industrial-dtf-printer.webp?inline"
import styles from "./film.module.css"

/** Product visualization, not a photograph of the production facility. */
export default function TransferFilm({ compact = false }: { compact?: boolean }) {

  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden ${compact ? "h-36" : "h-64 sm:h-80"}`}
    >
      <div className={`${styles.machine} ${compact ? styles.compact : ""}`}>
        <img
          src={printer}
          alt=""
          className="absolute inset-0 w-full h-full object-contain"
        />
      </div>
    </div>
  )
}
