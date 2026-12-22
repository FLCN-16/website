import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import type { RawPostDoc } from "@/lib/data"

export function PostFaqs({ faqs }: { faqs: RawPostDoc["faqs"] }) {
  if (!faqs?.length) return null

  return (
    <section aria-labelledby="faq" className="mt-12 border-t border-border pt-8">
      <h2 id="faq" className="text-2xl font-semibold tracking-tight mb-4 scroll-mt-24">
        FAQ
      </h2>
      <Accordion type="single" collapsible>
        {faqs.map((faq, i) => (
          <AccordionItem key={faq.id ?? i} value={faq.id ?? String(i)}>
            <AccordionTrigger className="py-4 text-lg font-semibold tracking-tight">{faq.question}</AccordionTrigger>
            {/* forceMount keeps closed answers in the HTML for search engines; CSS hides them.
                Height is auto because Radix measures a hidden panel as 0 and would clip the answer. */}
            <AccordionContent
              forceMount
              containerClassName="data-closed:hidden data-open:animate-none"
              className="h-auto pb-5 text-base leading-relaxed whitespace-pre-line"
            >
              {faq.answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  )
}
