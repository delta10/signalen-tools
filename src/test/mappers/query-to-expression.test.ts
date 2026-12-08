import { describe, expect, it } from "vitest"
import { mapRoutingQueryToCode } from "@/mappers/query-to-expression"
import {
    categoryRuleFixture,
    areaRuleFixture,
    referenceDataFixture,
    createQuery,
    questionRuleFixture,
} from "@/test/fixtures/routing-query"

describe("mapRoutingQueryToCode", () => {
    it("maps multiple categories using OR", () => {
        const query = createQuery([
            {
                ...categoryRuleFixture,
                value: {
                    categories: [
                        { category: "1", questions: [] },
                        { category: "2", questions: [] },
                    ],
                },
            },
        ])

        expect(mapRoutingQueryToCode(query, referenceDataFixture))
            .toBe('((sub == "Afvalbak" or sub == "Bank"))')
    })

    it("combines an additional question with its category using AND", () => {
        const query = createQuery([
            {
                ...categoryRuleFixture,
                value: {
                    categories: [
                        {
                            category: "1",
                            questions: [
                                {
                                    question: "Afvalbak_type_melding",
                                    answer: "1",
                                },
                            ],
                        },
                    ],
                },
            },
        ])

        expect(mapRoutingQueryToCode(query, referenceDataFixture))
            .toBe(
                '(((sub == "Afvalbak" and Afvalbak_type_melding == "Ja")))'
            )
    })

    it("maps multiple areas using OR", () => {
        const query = createQuery([
            {
                ...areaRuleFixture,
                value: [
                    { type: "district", code: "WK199101" },
                    { type: "district", code: "WK199102" },
                ],
            },
        ])

        expect(mapRoutingQueryToCode(query, referenceDataFixture))
            .toBe(
                '((location in areas."district"."WK199101" or location in areas."district"."WK199102"))'
            )
    })

    it("preserves nested AND/OR group logic", () => {
        const query = createQuery([
            createQuery([
                categoryRuleFixture,
                areaRuleFixture,
            ], "and"),
            createQuery([
                categoryRuleFixture,
                areaRuleFixture,
            ], "or"),
        ], "or")

        const result = mapRoutingQueryToCode(query, referenceDataFixture)

        expect(result).toBe(
            '(((sub == "Afvalbak") and (location in areas."district"."WK199101")) or ((sub == "Afvalbak") or (location in areas."district"."WK199101")))'
        )
    })

    it("rejects an unknown category instead of generating invalid code", () => {
        const query = createQuery([
            {
                ...categoryRuleFixture,
                value: {
                    categories: [
                        { category: "999", questions: [] },
                    ],
                },
            },
        ])

        expect(() =>
            mapRoutingQueryToCode(query, referenceDataFixture)
        ).toThrow("Unknown category: 999")
    })

    it("maps a standalone additional question", () => {
        const query = createQuery([questionRuleFixture])

        expect(mapRoutingQueryToCode(query, referenceDataFixture))
            .toBe('(Vraag_A == "Ja")')
    })

    it("combines a category with a standalone question", () => {
        const query = createQuery([
            categoryRuleFixture,
            questionRuleFixture,
        ], "and")

        expect(mapRoutingQueryToCode(query, referenceDataFixture))
            .toBe('((sub == "Afvalbak") and Vraag_A == "Ja")')
    })

    it.each(["and", "or"] as const)(
        "combines multiple standalone questions using %s",
        (combinator) => {
            const query = createQuery([
                questionRuleFixture,
                {
                    ...questionRuleFixture,
                    value: {
                        question: "Vraag_B",
                        answer: "2",
                    },
                },
            ], combinator)

            expect(mapRoutingQueryToCode(query, referenceDataFixture))
                .toBe(`(Vraag_A == "Ja" ${combinator} Vraag_B == "Nee")`)
        }
    )

    it("preserves nested groups containing standalone questions", () => {
        const query = createQuery([
            categoryRuleFixture,
            createQuery([
                questionRuleFixture,
                {
                    ...questionRuleFixture,
                    value: {
                        question: "Vraag_B",
                        answer: "2",
                    },
                },
            ], "or"),
        ], "and")

        expect(mapRoutingQueryToCode(query, referenceDataFixture))
            .toBe('((sub == "Afvalbak") and (Vraag_A == "Ja" or Vraag_B == "Nee"))')
    })

    it("rejects a standalone question without a selected question", () => {
        const query = createQuery([
            {
                ...questionRuleFixture,
                value: {
                    question: "",
                    answer: "",
                },
            },
        ])

        expect(() =>
            mapRoutingQueryToCode(query, referenceDataFixture)
        ).toThrow("No question selected")
    })

    it("rejects a standalone question without an answer", () => {
        const query = createQuery([
            {
                ...questionRuleFixture,
                value: {
                    question: "Vraag_A",
                    answer: "",
                },
            },
        ])

        expect(() =>
            mapRoutingQueryToCode(query, referenceDataFixture)
        ).toThrow("No answer selected")
    })

    it("combines multiple questions within a category using AND", () => {
        const query = createQuery([{
            ...categoryRuleFixture,
            value: {
                categories: [{
                    category: "1",
                    questions: [
                        { question: "Vraag_A", answer: "2" },
                        { question: "Vraag_B", answer: "1" },
                    ],
                }],
            },
        }])

        expect(mapRoutingQueryToCode(query, referenceDataFixture))
            .toBe('(((sub == "Afvalbak" and Vraag_A == "Nee" and Vraag_B == "Ja")))')
    })
})