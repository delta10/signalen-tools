import type { RuleGroupType, RuleType } from "react-querybuilder"
import type {Category, Question} from "@/types/domain/reference-data"

export const categoriesFixture = [
    { id: 1, slug: "afvalbak", name: "Afvalbak" },
    { id: 2, slug: "bank", name: "Bank" },
] as Category[]

export const questionsFixture: Question[] = [
    "Vraag_A",
    "Vraag_B",
    "Afvalbak_type_melding",
    "Testvraag",
    "AndereVraag",
    "Testvragen_checkbox_2",
].map((key, index) => ({
    id: index + 1,
    key,
    label: key,
    fieldType: "radio_input",
    required: true,
    categoryIds: [1, 2],
    answers: [
        { value: "1", label: "Ja" },
        { value: "2", label: "Nee" },
    ],
}))

export const referenceDataFixture = {
    categories: categoriesFixture,
    questions: questionsFixture,
}

export const categoryRuleFixture: RuleType = {
    field: "category",
    operator: "=",
    value: {
        categories: [
            { category: "1", questions: [] },
        ],
    },
}

export const areaRuleFixture: RuleType = {
    field: "area",
    operator: "=",
    value: [
        { type: "district", code: "WK199101" },
    ],
}

export const questionRuleFixture: RuleType = {
    field: "question",
    operator: "=",
    value: {
        question: "Vraag_A",
        answer: "1",
    },
}

export function createQuery(rules: RuleGroupType["rules"], combinator: "and" | "or" = "and",): RuleGroupType {
    return { combinator, rules }
}