import { describe, expect, it } from "vitest"
import { parseRoutingExpression } from "@/utils/parse-routing-expression"
import { mapRoutingQueryToCode } from "@/mappers/query-to-expression"
import {categories} from "@/test/fixtures/parse-routing-expression.ts";
import {questionsFixture} from "@/test/fixtures/routing-query.ts";

/* Verify that parsing and serializing preserve expression behavior */
function roundTrip(code: string) {
    const parsed = parseRoutingExpression(
        code, categories, questionsFixture
    )

    const reconstructed = mapRoutingQueryToCode(parsed, {
        categories,
        questions: questionsFixture,
    })

    return { parsed, reconstructed }
}

describe("parseRoutingExpression", () => {
    describe("Basic conditions", () => {
        it("parses a single category", () => {
            const result = parseRoutingExpression(
                'sub == "Bank"',
                categories,
                questionsFixture
            )

            expect(result).toMatchObject({
                combinator: "and",
                rules: [{
                    field: "category",
                    value: {
                        categories: [{
                            category: "1",
                            questions: [],
                        }],
                    },
                }],
            })
        })

        it("parses a single area", () => {
            const result = parseRoutingExpression(
                'location in areas."district"."WK01"',
                categories,
                questionsFixture
            )

            expect(result.rules[0]).toMatchObject({
                field: "area",
                value: [
                    { type: "district", code: "WK01" },
                ]
            })
        })

        it("parses a category with an additional question", () => {
            const result = parseRoutingExpression(
                '(sub == "Bank" and Testvraag == "Ja")',
                categories,
                questionsFixture
            )

            expect(result.rules[0]).toMatchObject({
                field: "category",
                value: {
                    categories: [{
                        category: "1",
                        questions: [
                            { question: "Testvraag", answer: "1" },
                        ],
                    }],
                },
            })
        })

        it("parses and serializes a standalone question", () => {
            const { parsed, reconstructed } = roundTrip('Testvraag == "Ja"')

            expect(parsed.rules[0]).toMatchObject({
                field: "question",
                operator: "=",
                value: {
                    question: "Testvraag",
                    answer: "1",
                },
            })

            expect(reconstructed).toBe('(Testvraag == "Ja")')
        })
    })

    describe("Multiple conditions", () => {
        it("merges OR categories into one multiselect rule", () => {
            const result = parseRoutingExpression(
                '(sub == "Bank" or sub == "Boom" or sub == "Afval")',
                categories,
                questionsFixture
            )

            expect(result.rules).toHaveLength(1)
            expect(result.rules[0]).toMatchObject({
                field: "category",
                value: {
                    categories: [
                        { category: "1" },
                        { category: "2" },
                        { category: "3" },
                    ],
                },
            })
        })

        it("merges OR areas into one multiselect rule", () => {
            const result = parseRoutingExpression(
                '(location in areas."district"."WK01" or location in areas."district"."WK02")',
                categories,
                questionsFixture
            )

            expect(result.rules[0]).toMatchObject({
                field: "area",
                value: [
                    { type: "district", code: "WK01" },
                    { type: "district", code: "WK02" },
                ]
            })
        })

        it("keeps AND categories as separate rules", () => {
            const result = parseRoutingExpression(
                '(sub == "Bank" and sub == "Boom")',
                categories,
                questionsFixture
            )

            expect(result.combinator).toBe("and")
            expect(result.rules).toHaveLength(2)
        })

        it("keeps mixed OR conditions as a group", () => {
            const result = parseRoutingExpression(
                '(sub == "Bank" or location in areas."district"."WK01")',
                categories,
                questionsFixture
            )

            expect(result.combinator).toBe("or")
            expect(result.rules).toHaveLength(2)
        })

        it.each(["and", "or"] as const)(
            "preserves standalone questions combined with %s",
            (combinator) => {
                const code = `(Vraag_A == "Ja" ${combinator} Vraag_B == "Nee")`
                const { parsed, reconstructed } = roundTrip(code)

                expect(parsed.combinator).toBe(combinator)
                expect(parsed.rules).toHaveLength(2)
                expect(reconstructed).toBe(code)
            }
        )

        it("preserves multiple questions within a category", () => {
            const code = '(((sub == "Bank" and Vraag_A == "Nee" and Vraag_B == "Ja")))'

            const { parsed, reconstructed } = roundTrip(code)

            expect(parsed.rules[0]).toMatchObject({
                field: "category",
                value: {
                    categories: [{
                        category: "1",
                        questions: [
                            { question: "Vraag_A", answer: "2" },
                            { question: "Vraag_B", answer: "1" },
                        ],
                    }],
                },
            })

            expect(reconstructed).toBe(code)
        })
    })

    describe("Nested conditions", () => {
        it("preserves mixed AND/OR nesting", () => {
            const code =
                '((sub == "Bank" or sub == "Boom") and location in areas."district"."WK01")'

            const { parsed, reconstructed } = roundTrip(code)

            expect(parsed.combinator).toBe("and")
            expect(parsed.rules).toHaveLength(2)
            expect(reconstructed).toContain('sub == "Bank"')
            expect(reconstructed).toContain('sub == "Boom"')
            expect(reconstructed).toContain('"WK01"')
        })

        it("preserves deeply nested expressions", () => {
            const code = [
                "(",
                '  (sub == "Bank" or sub == "Boom")',
                "  and",
                "  (",
                '    location in areas."district"."WK01"',
                "    or",
                "    (",
                '      sub == "Afval"',
                "      and",
                '      (sub == "Fiets" or sub == "Straatverlichting")',
                "    )",
                "  )",
                ")",
            ].join(" ")

            const { parsed, reconstructed } = roundTrip(code)

            expect(parsed.combinator).toBe("and")
            expect(parsed.rules).toHaveLength(2)

            // The reconstructed expression must be parseable again
            expect(() =>
                parseRoutingExpression(reconstructed, categories, questionsFixture)
            ).not.toThrow()
        })

        it("preserves questions within nested groups", () => {
            const code =
                '((sub == "Bank" and Testvraag == "Ja") or (sub == "Boom" and AndereVraag == "Nee"))'

            const result = parseRoutingExpression(code, categories, questionsFixture)

            // Both category/question combinations become one multiselect
            expect(result.rules[0]).toMatchObject({
                field: "category",
                value: {
                    categories: [
                        {
                            category: "1",
                            questions: [
                                { question: "Testvraag", answer: "1" },
                            ],
                        },
                        {
                            category: "2",
                            questions: [
                                { question: "AndereVraag", answer: "2" },
                            ],
                        },
                    ],
                },
            })
        })
    })

    describe("Syntax validation", () => {
        it("rejects an empty expression", () => {
            expect(() =>
                parseRoutingExpression("", categories, questionsFixture)
            ).toThrow()
        })

        it("rejects unbalanced parentheses", () => {
            expect(() =>
                parseRoutingExpression(
                    '(sub == "Bank" and sub == "Boom"',
                    categories,
                    questionsFixture
                )
            ).toThrow()
        })

        it("rejects an unknown category", () => {
            expect(() =>
                parseRoutingExpression(
                    'sub == "Onbekend"',
                    categories,
                    questionsFixture
                )
            ).toThrow("Unknown category")
        })

        it("rejects unsupported syntax", () => {
            expect(() =>
                parseRoutingExpression(
                    'sub != "Bank"',
                    categories,
                    questionsFixture
                )
            ).toThrow()
        })

        it("rejects trailing invalid syntax", () => {
            expect(() =>
                parseRoutingExpression(
                    'sub == "Bank" invalid',
                    categories,
                    questionsFixture
                )
            ).toThrow()
        })
    })
})
