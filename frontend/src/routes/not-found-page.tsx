import { Link } from "@tanstack/react-router"
import { PageHeader } from "@/components/app/page-header"
import { Panel } from "@/components/app/panel"
import { Button } from "@/components/ui/button"

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <PageHeader
        title="Pagina nu există"
        subtitle="Adresa cerută nu corespunde niciunei secțiuni din StudyPlanner."
      />
      <Panel title="Răspuns 404">
        <Button asChild variant="primary">
          <Link to="/">Înapoi la panou</Link>
        </Button>
      </Panel>
    </div>
  )
}
