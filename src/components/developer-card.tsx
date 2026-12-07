"use client";

import { ArrowUpRight, Code2, Mail, Send } from "lucide-react";
import { useStore } from "@/components/providers";
import { DEVELOPER_EMAIL, DEVELOPER_NAME, DEVELOPER_TELEGRAM } from "@/lib/brand";

export function DeveloperCard({ variant = "home" }: { variant?: "home" | "profile" }) {
  const { locale } = useStore();
  const bn = locale === "bn";
  return (
    <section className={`developer-card developer-card-${variant}`} aria-label={bn ? "ডেভেলপার যোগাযোগ" : "Developer contact"}>
      <div className="developer-intro">
        <span className="developer-avatar"><Code2 size={23} strokeWidth={1.8} /></span>
        <div>
          <span className="developer-kicker">{bn ? "যাঁর তৈরি" : "THE PERSON BEHIND TK STORE"}</span>
          <h2>{bn ? "ডেভেলপার" : "Developer"} <span>:</span> {DEVELOPER_NAME}</h2>
          <p>{bn ? "যোগাযোগ করতে নিচের যেকোনো একটি মাধ্যম বেছে নিন।" : "Have a question or an idea? Get in touch."}</p>
        </div>
      </div>
      <div className="developer-contacts">
        <a className="developer-contact" href={`mailto:${DEVELOPER_EMAIL}`}>
          <span className="developer-contact-icon"><Mail size={17} /></span>
          <span><strong>{bn ? "ইমেইল" : "Email"}</strong><small>{DEVELOPER_EMAIL}</small></span>
          <ArrowUpRight size={15} />
        </a>
        <a className="developer-contact" href={DEVELOPER_TELEGRAM} target="_blank" rel="noopener noreferrer">
          <span className="developer-contact-icon telegram"><Send size={17} /></span>
          <span><strong>{bn ? "টেলিগ্রাম" : "Telegram"}</strong><small>{bn ? "সরাসরি বার্তা পাঠান" : "Message directly"}</small></span>
          <ArrowUpRight size={15} />
        </a>
      </div>
    </section>
  );
}
