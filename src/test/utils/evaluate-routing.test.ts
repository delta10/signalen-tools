import { describe, expect, it } from "vitest"
import { evaluateRoutingExpression } from "@/utils/evaluate-routing-expression"
import type { RoutingSimulationData } from "@/types/routing-simulations"
import {
    expressionCodeFixture,
    categoriesFixture,
} from "@/test/fixtures/evaluate-expression"
import { questionsFixture } from "@/test/fixtures/routing-query"

function createSimulation(
    overrides: Partial<RoutingSimulationData> = {},
): RoutingSimulationData {
    return {
        category: "bank",
        area: "WK199101",
        answers: {},
        ...overrides,
    }
}

describe("evaluateRoutingExpression", () => {
    it("matches a category without requiring another category's additional question", () => {
        const simulation = createSimulation()

        const result = evaluateRoutingExpression(expressionCodeFixture, {
            simulation,
            categories: categoriesFixture,
            questions: questionsFixture,
        })

        expect(result).toBe(true)
    })

    it("matches a category with the correct additional question and answer", () => {
        const simulation = createSimulation({
            category: "straatverlichting",
            area: "WK194804",
            answers: {
                Testvragen_checkbox_2: "1",
            },
        })

        const result = evaluateRoutingExpression(expressionCodeFixture, {
            simulation,
            categories: categoriesFixture,
            questions: questionsFixture,
        })

        expect(result).toBe(true)
    })

    it("does not match when the additional question has an incorrect answer", () => {
        const simulation = createSimulation({
            category: "straatverlichting",
            answers: {
                Testvragen_checkbox_2: "2",
            },
        })

        const result = evaluateRoutingExpression(expressionCodeFixture, {
            simulation,
            categories: categoriesFixture,
            questions: questionsFixture,
        })

        expect(result).toBe(false)
    })

    it("does not match when the area is outside the selected areas", () => {
        const simulation = createSimulation({
            area: "WK999999",
        })

        const result = evaluateRoutingExpression(expressionCodeFixture, {
            simulation,
            categories: categoriesFixture,
            questions: questionsFixture,
        })

        expect(result).toBe(false)
    })

    it.each([
        'location in areas."district"."Heusden"',
        'location in areas. "district"."Heusden"',
        'location in areas."district". "Heusden"',
        'location in areas. "district". "Heusden"',
    ])("supports area reference syntax: %s", (code) => {
        const simulation = createSimulation({
            area: "Heusden",
        })

        expect(
            evaluateRoutingExpression(code, {
                simulation,
                categories: categoriesFixture,
                questions: questionsFixture,
            })
        ).toBe(true)
    })

    it("does not match an incorrect area in a reference containing whitespace", () => {
        const simulation = createSimulation({
            area: "WK999999",
        })

        expect(
            evaluateRoutingExpression(
                'location in areas. "district". "Heusden"',
                {
                    simulation,
                    categories: categoriesFixture,
                    questions: questionsFixture,
                }
            )
        ).toBe(false)
    })

    it.each([
        ["and", { Vraag_A: "1", Vraag_B: "2" }, true],
        ["and", { Vraag_A: "1", Vraag_B: "3" }, false],
        ["and", { Vraag_A: "1" }, false],
        ["or", { Vraag_A: "1" }, true],
        ["or", { Vraag_B: "2" }, true],
        ["or", {}, false],
    ] as const)(
        "evaluates multiple questions using %s with answers %j",
        (combinator, answers, expected) => {
            expect(
                evaluateRoutingExpression(
                    `Vraag_A == "1" ${combinator} Vraag_B == "2"`,
                    {
                        simulation: createSimulation({ answers }),
                        categories: categoriesFixture,
                        questions: questionsFixture,
                    }
                )
            ).toBe(expected)
        }
    )

    it("matches a standalone question independently of category and area", () => {
        expect(
            evaluateRoutingExpression('Vraag_A == "1"', {
                simulation: createSimulation({
                    category: "",
                    area: "",
                    answers: { Vraag_A: "1" },
                }),
                categories: categoriesFixture,
                questions: questionsFixture,
            })
        ).toBe(true)
    })
})