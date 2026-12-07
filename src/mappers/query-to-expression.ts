import type { RuleGroupType, RuleType } from "react-querybuilder"
import type {Category, Question} from "@/types/domain/reference-data"
import type {CategoryRuleValue, QuestionRuleValue} from "@/types/forms/create-expression"
import {getQuestionAnswerLabel} from "@/utils/questions.ts";

type ReferenceData = {
    categories: Category[]
    questions: Question[]
}

export function mapRoutingQueryToCode(query: RuleGroupType, data: ReferenceData,): string {
    return mapGroupToCode(query, data)
}

function mapGroupToCode(group: RuleGroupType, data: ReferenceData): string {
    if (group.rules.length === 0) {
        throw new Error("Cannot map an empty group")
    }

    if (group.combinator !== "and" && group.combinator !== "or") {
        throw new Error("Unsupported group combinator")
    }

    const conditions = group.rules.map((rule) => {
        if ("rules" in rule) {
            return mapGroupToCode(rule as RuleGroupType, data)
        }

        return mapRuleToCode(rule as RuleType, data)
    })

    return `(${conditions.join(` ${group.combinator} `)})`
}

function mapRuleToCode(rule: RuleType, data: ReferenceData): string {
    switch (rule.field) {
        case "category":
            return mapCategoryRuleToCode(rule.value, data.categories, data.questions)

        case "area":
            return mapAreaRuleToCode(rule.value)

        case "question":
            return mapQuestionRuleToCode(rule.value, data.questions)

        default:
            throw new Error(`Unsupported field: ${rule.field}`)
    }
}

function mapCategoryRuleToCode(value: unknown, categories: Category[], questions: Question[]): string {
    const categoryValue = value as CategoryRuleValue

    if (!Array.isArray(categoryValue?.categories) ||
        categoryValue.categories.length === 0) {
        throw new Error("No categories selected")
    }

    const conditions = categoryValue.categories.map((condition) => {
        const category = categories.find(
            (item) => String(item.id) === condition.category
        )

        if (!category) {
            throw new Error(`Unknown category: ${condition.category}`)
        }

        const categoryCode = `sub == ${JSON.stringify(category.name)}`

        const questionCodes = condition.questions.map(question => {
            if (!question.question || !question.answer) {
                throw new Error(`Incomplete question condition for ${category.name}`)
            }

            const label = getQuestionAnswerLabel(questions, question.question, question.answer)

            return `${question.question} == ${JSON.stringify(label)}`
        })

        if (questionCodes.length === 0) {
            return categoryCode
        }

        return `(${[categoryCode, ...questionCodes].join(" and ")})`
    })

    return `(${conditions.join(" or ")})`
}

function mapAreaRuleToCode(value: unknown): string {
    if (!Array.isArray(value) || value.length === 0) {
        throw new Error("No areas selected")
    }

    const conditions = value.map((area) => {
        if (
            !area ||
            typeof area.type !== "string" ||
            typeof area.code !== "string" ||
            !area.type.trim() ||
            !area.code.trim()
        ) {
            throw new Error("Invalid area condition")
        }

        return `location in areas.${JSON.stringify(area.type)}.${JSON.stringify(area.code)}`
    })

    return `(${conditions.join(" or ")})`
}

function mapQuestionRuleToCode(value: unknown, questions: Question[]): string {
    const questionValue = value as QuestionRuleValue

    if (!questionValue?.question) {
        throw new Error("No question selected")
    }

    if (!questionValue.answer) {
        throw new Error("No answer selected")
    }

    const label = getQuestionAnswerLabel(
        questions,
        questionValue.question,
        questionValue.answer
    )

    return `${questionValue.question} == ${JSON.stringify(label)}`
}