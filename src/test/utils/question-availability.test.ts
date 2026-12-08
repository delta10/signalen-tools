import { describe, expect, it } from "vitest"
import type { Question } from "@/types/domain/reference-data"
import {
    getAvailableQuestions,
    filterAvailableAnswers,
} from "@/utils/question-dependencies"

const parent: Question = {
    id: 1,
    key: "Vraag_A",
    label: "Hoofdvraag",
    fieldType: "radio_input",
    required: true,
    categoryIds: [1],
    answers: [
        { value: "1", label: "Nee" },
        { value: "2", label: "Ja" },
    ],
}

const followUp: Question = {
    ...parent,
    id: 2,
    key: "Vraag_B",
    label: "Vervolgvraag",
    dependencies: [{
        questionKey: "Vraag_A",
        answerValues: ["2"],
    }],
}

const questions = [parent, followUp]

describe("question availability", () => {
    it("hides follow-up questions without a matching answer", () => {
        expect(getAvailableQuestions(questions, {}))
            .toEqual([parent])
    })

    it("makes follow-up questions available after a matching answer", () => {
        expect(getAvailableQuestions(questions, { Vraag_A: "2" }))
            .toEqual(questions)
    })

    it("removes answers belonging to unavailable questions", () => {
        expect(filterAvailableAnswers(questions, {
            Vraag_A: "1",
            Vraag_B: "2",
        })).toEqual({
            Vraag_A: "1",
        })
    })
})