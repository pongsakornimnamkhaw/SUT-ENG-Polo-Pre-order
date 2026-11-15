// ใช้ร่วมกันใน DatePicker / TimePicker / SelectField
// - เปิด/ปิดกล่อง, กดนอกกล่องหรือกด Esc = ปิด
// - ตอนเปิด ดูว่าข้างล่างมีที่พอไหม ถ้าไม่พอแต่ข้างบนพอ ให้เปิดขึ้นข้างบนแทน
"use client";

import { useEffect, useRef, useState } from "react";

const GAP = 8; // ระยะห่างระหว่างช่องกับกล่อง (px)

/** popupHeight = ความสูงโดยประมาณของกล่อง (px) ใช้คำนวณว่าเปิดลงได้ไหม */
export function usePopover(popupHeight: number) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);

  useEffect(() => {
    if (!open) return;
    function handleClick(event: MouseEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  function toggle() {
    if (!open && wrapperRef.current) {
      const box = wrapperRef.current.getBoundingClientRect();
      // หัวเว็บติดอยู่ด้านบนจอ กล่องที่เปิดขึ้นต้องไม่ไปทับหัวเว็บ
      const headerBottom = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
      const spaceBelow = window.innerHeight - box.bottom - GAP;
      const spaceAbove = box.top - Math.max(headerBottom, 0) - GAP;
      setOpenUp(spaceBelow < popupHeight && spaceAbove >= popupHeight);
    }
    setOpen(!open);
  }

  /** class ตำแหน่งของกล่อง: เปิดลง หรือ เปิดขึ้น */
  const placementClass = openUp ? "bottom-full mb-2" : "top-full mt-2";

  return { wrapperRef, open, setOpen, toggle, placementClass };
}
