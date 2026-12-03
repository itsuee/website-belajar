export function AmbientBlushBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      {/* Subtle warm blush wash top-right and bottom-left (soft paper depth, zero glare) */}
      <div
        className="animate-slow-drift-a absolute -top-24 -right-20 w-[380px] h-[380px] rounded-full opacity-55"
        style={{
          background:
            'radial-gradient(circle at center, rgba(232, 184, 198, 0.34) 0%, rgba(253, 247, 248, 0) 70%)',
        }}
      />
      <div
        className="animate-slow-drift-b absolute -bottom-28 -left-24 w-[420px] h-[420px] rounded-full opacity-50"
        style={{
          background:
            'radial-gradient(circle at center, rgba(236, 196, 206, 0.32) 0%, rgba(253, 247, 248, 0) 70%)',
        }}
      />

      {/* Delicate unhurried botanical petal silhouettes along the edges */}
      <svg
        viewBox="0 0 120 120"
        className="animate-slow-drift-a hidden md:block absolute top-28 right-[7%] w-16 h-16 text-[#DFB5C1]/45"
        fill="currentColor"
      >
        <path d="M60 12 C78 24 88 46 76 68 C68 82 52 84 44 70 C34 52 42 26 60 12 Z" />
      </svg>

      <svg
        viewBox="0 0 120 120"
        className="animate-slow-drift-b hidden md:block absolute bottom-24 left-[6%] w-20 h-20 text-[#E5C1CB]/40"
        fill="currentColor"
      >
        <path d="M58 18 C82 28 94 54 80 78 C70 94 46 92 38 74 C28 52 38 28 58 18 Z" />
      </svg>

      <svg
        viewBox="0 0 100 100"
        className="animate-slow-drift-a hidden lg:block absolute top-[54%] right-[4%] w-12 h-12 text-[#DCAAB8]/35"
        fill="currentColor"
      >
        <path d="M50 16 C66 26 74 44 64 62 C56 76 42 74 36 60 C28 42 36 26 50 16 Z" />
      </svg>
    </div>
  );
}
