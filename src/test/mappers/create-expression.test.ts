import { describe, expect, it } from "vitest"
import { mapCreateExpressionFormToDomain } from "@/mappers/create-expression"
import type { RoutingExpressionFormData } from "@/types/forms/create-expression"

const departments = [{ id: 1, code: "VER", name: "Verlichting", isIntern: true }]
const categories = [{ id: 1, slug: "lamp", name: "Straatverlichting" }]
const questions = [{
    id: 1, key: "question", label: "Vraag", fieldType: "radio_input",
    required: false, categoryIds: [1], answers: [{ value: "yes", label: "Ja" }],
}]
const values: RoutingExpressionFormData = {
    name: "Test",
    order: 10,
    isActive: true,
    department: "VER",
    user: " user@example.org ",
    inputMode: "visual",
    manualCode: "",
    conditions: {
        combinator: "or",
        rules: [
            { id: "1", field: "category", operator: "=", value: { categories: [{ category: "1", questions: [] }] } },
            { id: "2", field: "question", operator: "=", value: { question: "question", answer: "yes" } },
        ],
    },
}

describe("mapCreateExpressionFormToDomain", () => {
    it("preserves manual code and the selected destination", () => {
        const result = mapCreateExpressionFormToDomain(
            { ...values, inputMode: "manual", manualCode: '  sub == "Afvalbak"  ' },
            departments,
            categories,
            questions,
        )

        expect(result.code).toBe('sub == "Afvalbak"')
        expect(result.routing).toEqual({ department: departments[0], order: 10, user: "user@example.org" })
    })

    it("uses category names and the selected operator for visual conditions", () => {
        const result = mapCreateExpressionFormToDomain(values, departments, categories, questions)

        expect(result.code).toBe('((sub == "Straatverlichting") or question == "Ja")')
    })

    it("preserves an existing expression identity when editing manual code", () => {
        const existing = mapCreateExpressionFormToDomain(values, departments, categories, questions)
        const result = mapCreateExpressionFormToDomain(
            { ...values, inputMode: "manual", manualCode: " custom_expression ", conditions: { combinator: "and", rules: [] } },
            departments,
            categories,
            questions,
            existing,
        )

        expect(result.id).toBe(existing.id)
        expect(result.type).toBe(existing.type)
        expect(result.code).toBe("custom_expression")
    })
})
