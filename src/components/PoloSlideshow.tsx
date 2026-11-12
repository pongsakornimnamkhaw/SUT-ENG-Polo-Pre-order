// รูปเสื้อที่ค่อยๆ สลับ (fade) ระหว่างด้านหน้ากับด้านหลังเอง
// วิธีใช้: วางไว้ในกล่องที่มี className "relative overflow-hidden" และกำหนดขนาดกล่องไว้แล้ว
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";

export type Slide = { src: string; alt: string };

// รูปเริ่มต้น (ข้อความ alt แปลตามภาษาในตัว component)
const POLO_IMAGES = [
  { src: "/FrontPolo.png", altKey: "front" },
  { src: "/BackPolo.png", altKey: "back" },
] as const;

type PoloSlideshowProps = {
  slides?: Slide[];
  /** เวลาที่ค้างแต่ละรูป (มิลลิวินาที) */
  interval?: number;
  /** ขนาดที่รูปแสดงจริง ให้ next/image เลือกไฟล์ขนาดพอดี */
  sizes: string;
  priority?: boolean;
  /** เริ่มที่รูปไหน (0 = หน้า, 1 = หลัง) */
  initialIndex?: number;
  /** ถ้าส่งมา หน้าที่ใช้จะเป็นคนคุมว่าตอนนี้แสดงรูปไหน (เช่น กดรูปย่อ) */
  activeIndex?: number;
  onIndexChange?: (index: number) => void;
};

export default function PoloSlideshow({
  slides: slidesProp,
  interval = 5000,
  sizes,
  priority = false,
  initialIndex = 0,
  activeIndex,
  onIndexChange,
}: PoloSlideshowProps) {
  const t = useTranslations("Polo");
  const slides = slidesProp ?? POLO_IMAGES.map((image) => ({ src: image.src, alt: t(image.altKey) }));
  const [ownIndex, setOwnIndex] = useState(initialIndex);
  const current = activeIndex ?? ownIndex;

  // ตั้งเวลาเปลี่ยนรูปถัดไป ทุกครั้งที่รูปเปลี่ยน (รวมถึงตอนผู้ใช้กดเลือกเอง) จะเริ่มนับเวลาใหม่
  useEffect(() => {
    if (slides.length < 2) return;
    const timer = setTimeout(() => {
      const next = (current + 1) % slides.length;
      if (activeIndex === undefined) setOwnIndex(next);
      onIndexChange?.(next);
    }, interval);
    return () => clearTimeout(timer);
  }, [current, interval, slides.length, activeIndex, onIndexChange]);

  // วิธีจางให้นุ่ม: รูปใหม่ขึ้นมาอยู่ชั้นบน (z-10) แล้วค่อยๆ ชัดขึ้นทับรูปเก่า
  // ส่วนรูปเก่ายังชัดเต็มอยู่ข้างใต้ จนรูปใหม่ชัดครบแล้วค่อยหายไป (delay)
  // ภาพจึงไม่มีจังหวะที่สองรูปจางพร้อมกันจนเห็นพื้นหลังโผล่
  // isolate = ให้ z-index ของรูปมีผลแค่ภายในกล่องนี้ ไม่ไปทับป้าย/ปุ่มอื่นที่วางซ้อนอยู่ข้างนอก
  return (
    <div className="absolute inset-0 isolate">
      {slides.map((slide, index) => (
        <Image
          key={slide.src}
          src={slide.src}
          alt={slide.alt}
          fill
          sizes={sizes}
          priority={priority && index === 0}
          aria-hidden={index !== current}
          className={`object-cover transition-opacity motion-reduce:transition-none ${
            index === current
              ? "z-10 opacity-100 duration-[1600ms] ease-in-out"
              : "z-0 opacity-0 duration-0 delay-[1600ms]"
          }`}
        />
      ))}
    </div>
  );
}
