"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useStore } from "@/components/providers";

export function FaqAccordion({ entries }: { entries: { question: string; answer: string }[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const { locale } = useStore();
  if (!entries.length) return null;
  return (
    <section className="faq-section">
      <span className="section-kicker">{locale === "bn" ? "প্রশ্নোত্তর" : "GOOD TO KNOW"}</span>
      <h2>{locale === "bn" ? "সাধারণ প্রশ্ন" : "Frequently asked questions"}</h2>
      {entries.map((entry, index) => (
        <div className="faq-item" key={`${index}-${entry.question}`}>
          <button type="button" aria-expanded={open === index} aria-controls={`faq-answer-${index}`} onClick={() => setOpen(open === index ? null : index)}>
            <span>{entry.question}</span><ChevronDown size={17} className={open === index ? "open" : ""} />
          </button>
          <div id={`faq-answer-${index}`} hidden={open !== index}><p>{entry.answer}</p></div>
        </div>
      ))}
    </section>
  );
}
