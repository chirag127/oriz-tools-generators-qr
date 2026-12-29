import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@chirag127/oriz-ui/accordion'

export interface FaqItem {
  question: string
  answer: string
}

export default function Faq({ items }: { items: FaqItem[] }) {
  return (
    <Accordion type="single" collapsible className="rounded-lg border bg-card px-4">
      {items.map((faq, i) => (
        <AccordionItem key={faq.question} value={`faq-${i}`}>
          <AccordionTrigger>{faq.question}</AccordionTrigger>
          <AccordionContent className="text-muted-foreground">{faq.answer}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  )
}
