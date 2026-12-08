import { describe, expect, it } from "vitest"
import { createSimulationPrefill } from "@/utils/create-simulation-prefill"
import { categoriesFixture, questionsFixture } from "@/test/fixtures/routing-query"

describe("createSimulationPrefill", () => {
    it("uses the category ID and answer value for a category condition", () => {
        expect(createSimulationPrefill(
            'sub == "Afvalbak" and Vraag_A == "Ja"',
            categoriesFixture,
            [],
            questionsFixture,
        )).toEqual({ category: "1", area: "", answers: { Vraag_A: "1" } })
    })

    it("finds a compatible category ID for a standalone question", () => {
        expect(createSimulationPrefill(
            'Vraag_A == "Ja"',
            categoriesFixture,
            [],
            questionsFixture,
        )).toEqual({ category: "1", area: "", answers: { Vraag_A: "1" } })
    })
})
