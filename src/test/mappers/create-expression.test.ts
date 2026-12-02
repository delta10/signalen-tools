import { describe, expect, it } from "vitest"
import { mapCreateExpressionFormToDomain } from "@/mappers/create-expression"
import type { RoutingExpressionFormData } from "@/types/forms/create-expression"

const departments = [{ id: 1, code: "VER", name: "Verlichting", isIntern: true }]
const categories = [{ id: 1, slug: "lamp", name: "Straatverlichting" }]
const values: RoutingExpressionFormData = {
    name: "Test",
    order: 10,
    isActive: true,
    department: "VER",
    user: " user@example.org ",
    inputMode: "visual",
    manualCode: "",
    conditionOperator: "OR",
    conditionGroups: [
        { id: "1", type: "category", operator: "OR", conditions: [], values: ["lamp"], question: "", answer: "" },
        { id: "2", type: "question", operator: "OR", conditions: [], values: [], question: "question", answer: "yes" },
    ],
}

describe("mapCreateExpressionFormToDomain", () => {
    it("preserves manual code and the selected destination", () => {
        const result = mapCreateExpressionFormToDomain(
            { ...values, inputMode: "manual", manualCode: '  sub == "Afvalbak"  ' },
            departments,
            categories,
        )

        expect(result.code).toBe('sub == "Afvalbak"')
        expect(result.routing).toEqual({ department: departments[0], order: 10, user: "user@example.org" })
    })

    it("uses category names and the selected operator for visual conditions", () => {
        const result = mapCreateExpressionFormToDomain(values, departments, categories)

        expect(result.code).toBe('(sub == "Straatverlichting") or ((question == "yes"))')
    })
})
