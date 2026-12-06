import React from "react";

export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 animate-pulse space-y-6">
      <div className="h-8 w-56 rounded-lg" style={{ backgroundColor: "var(--bg-surface)" }} />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="h-72 rounded-xl border"
            style={{
              borderColor: "var(--border-color)",
              backgroundColor: "var(--bg-surface)",
            }}
          />
        ))}
      </div>
    </div>
  );
}
