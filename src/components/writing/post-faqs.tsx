import type { RawPostDoc } from "@/lib/data"

export function PostFaqs({ faqs }: { faqs: RawPostDoc["faqs"] }) {
  if (!faqs?.length) return null

  return (
    <section aria-labelledby="faq" className="mt-12 border-t border-border pt-8">
      <h2 id="faq" className="text-2xl font-semibold tracking-tight mb-4 scroll-mt-24">
        FAQ
      </h2>
      {faqs.map((faq, i) => (
        <div key={faq.id ?? i} className="mt-8">
          <h3 className="text-xl font-semibold tracking-tight mb-3">{faq.question}</h3>
          <p className="text-base leading-relaxed whitespace-pre-line">{faq.answer}</p>
        </div>
      ))}
    </section>
  )
}
