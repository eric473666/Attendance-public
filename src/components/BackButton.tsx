"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

export function BackButton({ label = "返回" }: { label?: string }) {
  const router = useRouter();

  return (
    <button className="back-button" type="button" onClick={() => router.back()}>
      <ArrowLeft size={18} />
      <span>{label}</span>
    </button>
  );
}
