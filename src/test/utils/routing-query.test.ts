import { describe, expect, it } from "vitest"
import {
    collectQueryNodeIds,
    getQueryNodeAtPath,
    getValidationIssuesForPath,
    validateRoutingQuery
} from "@/utils/validate-routing-query"
import {
    categoryRuleFixture,
    areaRuleFixture,
    referenceDataFixture,
    createQuery,
    questionRuleFixture,
} from "@/test/fixtures/routing-query"

describe("validateRoutingQuery", () => {
    describe("group validation", () => {
        it("returns an error when the root group is empty", () => {
            const query = createQuery([])

            const result = validateRoutingQuery(query, referenceDataFixture)

            expect(result).toEqual([
                {
                    path: [],
                    message: "Voeg minimaal één voorwaarde toe.",
                },
            ])
        })

        it("returns an error for an empty nested group", () => {
            const query = createQuery([
                categoryRuleFixture,
                createQuery([], "or"),
            ])

            const result = validateRoutingQuery(query, referenceDataFixture)

            expect(result).toEqual([
                {
                    path: [1],
                    message: "Voeg minimaal één voorwaarde toe.",
                },
            ])
        })

        it("accepts a valid nested AND/OR structure", () => {
            const query = createQuery([
                createQuery([categoryRuleFixture, areaRuleFixture], "and"),
                createQuery([categoryRuleFixture], "or"),
            ], "or")

            const result = validateRoutingQuery(query, referenceDataFixture)

            expect(result).toEqual([])
        })
    })

    describe("category validation", () => {
        it("returns an error when no categories are selected", () => {
            const query = createQuery([
                {
                    ...categoryRuleFixture,
                    value: { categories: [] },
                },
            ])

            const result = validateRoutingQuery(query, referenceDataFixture)

            expect(result).toEqual([
                {
                    path: [0],
                    message: "Selecteer minimaal één categorie.",
                },
            ])
        })

        it("accepts a category without an additional question", () => {
            const query = createQuery([categoryRuleFixture])

            expect(validateRoutingQuery(query, referenceDataFixture)).toEqual([])
        })

        it("accepts multiple selected categories", () => {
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

            expect(validateRoutingQuery(query, referenceDataFixture)).toEqual([])
        })

        it("requires an answer when an additional question is selected", () => {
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
                                        answer: "",
                                    },
                                ],
                            },
                        ],
                    },
                },
            ])

            const result = validateRoutingQuery(query, referenceDataFixture)

            expect(result).toEqual([
                {
                    path: [0],
                    message: "Vul de aanvullende vraag volledig in bij Afvalbak.",
                },
            ])
        })

        it("accepts an additional question with an answer", () => {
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

            expect(validateRoutingQuery(query, referenceDataFixture)).toEqual([])
        })

        it("reports errors for multiple unanswered questions", () => {
            const query = createQuery([
                {
                    ...categoryRuleFixture,
                    value: {
                        categories: [
                            {
                                category: "1",
                                questions: [
                                    { question: "Vraag_A", answer: "" },
                                ],
                            },
                            {
                                category: "2",
                                questions: [
                                    { question: "Vraag_B", answer: "" },
                                ],
                            },
                        ],
                    },
                },
            ])

            const result = validateRoutingQuery(query, referenceDataFixture)

            expect(result).toEqual([
                {
                    path: [0],
                    message: "Vul de aanvullende vraag volledig in bij Afvalbak.",
                },
                {
                    path: [0],
                    message: "Vul de aanvullende vraag volledig in bij Bank.",
                },
            ])
        })
    })

    describe("area validation", () => {
        it("returns an error when no areas are selected", () => {
            const query = createQuery([
                { ...areaRuleFixture, value: [] },
            ])

            const result = validateRoutingQuery(query, referenceDataFixture)

            expect(result).toEqual([
                {
                    path: [0],
                    message: "Selecteer minimaal één gebied.",
                },
            ])
        })

        it("accepts multiple selected areas", () => {
            const query = createQuery([
                { ...areaRuleFixture, value: [
                        { type: "district", code: "WK199101" },
                        { type: "district", code: "WK199102" },
                    ] },
            ])

            expect(validateRoutingQuery(query, referenceDataFixture)).toEqual([])
        })

        it("accepts an area without requiring a category", () => {
            const query = createQuery([areaRuleFixture])

            expect(validateRoutingQuery(query, referenceDataFixture))
                .toEqual([])
        })
    })

    describe("validation paths", () => {
        it("returns the correct path for a rule in a nested group", () => {
            const query = createQuery([
                categoryRuleFixture,
                createQuery([
                    areaRuleFixture,
                    { ...categoryRuleFixture, value: { categories: [] } },
                ]),
            ])

            const result = validateRoutingQuery(query, referenceDataFixture)

            expect(result).toEqual([
                {
                    path: [1, 1],
                    message: "Selecteer minimaal één categorie.",
                },
            ])
        })
    })

    describe("standalone question validation", () => {
        it("accepts a standalone question with an answer", () => {
            const query = createQuery([questionRuleFixture])

            expect(validateRoutingQuery(query, referenceDataFixture))
                .toEqual([])
        })

        it("requires a question to be selected", () => {
            const query = createQuery([
                {
                    ...questionRuleFixture,
                    value: {
                        question: "",
                        answer: "",
                    },
                },
            ])

            expect(validateRoutingQuery(query, referenceDataFixture))
                .toEqual([
                    {
                        path: [0],
                        message: "Selecteer een aanvullende vraag.",
                    },
                ])
        })

        it("requires an answer to be selected", () => {
            const query = createQuery([
                {
                    ...questionRuleFixture,
                    value: {
                        question: "Vraag_A",
                        answer: "",
                    },
                },
            ])

            expect(validateRoutingQuery(query, referenceDataFixture))
                .toEqual([
                    {
                        path: [0],
                        message: "Selecteer een antwoord.",
                    },
                ])
        })

        it("returns the correct path for an incomplete nested question", () => {
            const query = createQuery([
                categoryRuleFixture,
                createQuery([
                    areaRuleFixture,
                    {
                        ...questionRuleFixture,
                        value: {
                            question: "Vraag_A",
                            answer: "",
                        },
                    },
                ]),
            ])

            expect(validateRoutingQuery(query, referenceDataFixture))
                .toEqual([
                    {
                        path: [1, 1],
                        message: "Selecteer een antwoord.",
                    },
                ])
        })

        it("returns errors for multiple incomplete conditions", () => {
            const query = createQuery([
                {
                    ...categoryRuleFixture,
                    value: { categories: [] },
                },
                {
                    ...questionRuleFixture,
                    value: {
                        question: "Vraag_A",
                        answer: "",
                    },
                },
            ])

            expect(validateRoutingQuery(query, referenceDataFixture))
                .toEqual([
                    {
                        path: [0],
                        message: "Selecteer minimaal één categorie.",
                    },
                    {
                        path: [1],
                        message: "Selecteer een antwoord.",
                    },
                ])
        })
    })

    describe("query validation helpers", () => {
        it("collects node IDs and resolves nested paths", () => {
            const rule = { ...categoryRuleFixture, id: "rule-1" }
            const query = createQuery([
                { ...createQuery([rule]), id: "group-1" },
            ])

            expect(collectQueryNodeIds(query))
                .toEqual(new Set(["group-1", "rule-1"]))

            expect(getQueryNodeAtPath(query, [0, 0])).toEqual(rule)
            expect(getQueryNodeAtPath(query, [0, 1])).toBeUndefined()
        })

        it("only returns issues belonging to the exact path", () => {
            const issues = [
                { path: [0], message: "Group error" },
                { path: [0, 1], message: "Rule error" },
            ]

            expect(getValidationIssuesForPath(issues, [0, 1]))
                .toEqual([issues[1]])
        })
    })
})