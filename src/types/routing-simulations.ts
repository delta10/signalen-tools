import type { Expression } from "@/types/domain/routing"

export type RoutingSimulationFormData = {
    category: string
    area: string
    answers: Record<string, string>
}

export type RoutingSimulationData = RoutingSimulationFormData

export type SimulationFormProps = {
    onSimulationComplete: (
        data: RoutingSimulationFormData,
        results: SimulationResult[],
        selected: SimulationResult | null
    ) => void
}

export type SimulationConditionCheck = {
    type: "category" | "area" | "question"
    condition: string
    matches: boolean
}

export type SimulationResult = {
    expression: Expression
    order: number
    matches: boolean
    checks?: SimulationConditionCheck[]
}