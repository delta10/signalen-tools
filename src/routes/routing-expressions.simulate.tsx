import { createFileRoute } from '@tanstack/react-router'
import {RoutingExpressionsSimulationPage} from "@/routes/-components/routing-expressions-simulation-page.tsx";

type SimulationSearch = {
    expressionId?: string
}

export const Route = createFileRoute('/routing-expressions/simulate')({
    validateSearch: (search: Record<string, unknown>): SimulationSearch => ({
        expressionId:
            typeof search.expressionId === "string"
                ? search.expressionId
                : undefined,
    }),
    staticData: {
        breadcrumb: {
            label: "Simulatie",
            to: "/routing-expressions/simulate",
        },
    },
    component: RoutingExpressionsSimulationPage,
})
