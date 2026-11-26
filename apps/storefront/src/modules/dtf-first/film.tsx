/** An explicitly illustrative film view, never represented as factory photography. */
export default function TransferFilm({ compact = false }: { compact?: boolean }) {
  return (
    <div aria-hidden="true" className={`relative overflow-hidden ${compact ? "h-36" : "h-64 sm:h-80"}`}>
      <div className="absolute inset-5 rounded-lg border border-[#B29460]/40 bg-[#FAF9F6]/95 shadow-xl" style={{ backgroundImage: "repeating-conic-gradient(#dedbd5 0% 25%, #faf9f6 0% 50%)", backgroundSize: "16px 16px", transform: "rotate(-6deg)" }}>
        <div className="grid h-full grid-cols-2 place-items-center gap-3 p-5 text-[#49372E]">
          <span className="text-3xl sm:text-5xl font-black tracking-tighter">N/Z</span>
          <span className="border-2 border-[#B29460] rounded-full p-3 text-xs font-bold">ATELIER</span>
          <span className="text-xs font-bold tracking-widest">CREATE<br />YOUR OWN</span>
          <span className="text-4xl font-black text-[#B29460]">N.</span>
        </div>
      </div>
      <div className="absolute bottom-4 inset-x-4 h-8 rounded-full border border-[#B29460]/40 bg-gradient-to-b from-[#FAF9F6] via-[#dedbd5] to-[#aaa69e] shadow-md" />
    </div>
  )
}
