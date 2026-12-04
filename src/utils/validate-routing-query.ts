import type {RuleGroupType, RuleType} from "react-querybuilder"
import type {CategoryRuleValue, QuestionRuleValue} from "@/types/forms/create-expression"
import type { Category } from "@/types/domain/reference-data"

export type ValidationIssue = {
    path: number[]
    message: string
}

type ReferenceData = {
    categories: Category[]
}

export function validateRoutingQuery(query: RuleGroupType, data: ReferenceData,): ValidationIssue[] {
    return validateGroup(query, data, [])
}

function validateGroup(group: RuleGroupType, data: ReferenceData, path: number[],): ValidationIssue[] {
    const issues: ValidationIssue[] = []

    if (group.rules.length === 0) {
        issues.push({
            path,
            message: "Voeg minimaal één voorwaarde toe.",
        })
    }

    group.rules.forEach((rule, index) => {
        const rulePath = [...path, index]

        if ("rules" in rule) {
            issues.push(
                ...validateGroup(rule as RuleGroupType, data, rulePath)
            )
            return
        }

        switch (rule.field) {
            case "category":
                issues.push(...validateCategoryRule(rule.value, data.categories, rulePath))
                break

            case "area":
                issues.push(...validateAreaRule(rule.value, rulePath))
                break

            case "question":
                issues.push(
                    ...validateQuestionRule(rule.value, rulePath)
                )
                break
        }
    })

    return issues
}

function validateCategoryRule(value: unknown, categories: Category[], path: number[],): ValidationIssue[] {
    const categoryValue = value as CategoryRuleValue

    if (!categoryValue?.categories?.length) {
        return [{
            path,
            message: "Selecteer minimaal één categorie.",
        }]
    }

    const issues: ValidationIssue[] = []

    for (const condition of categoryValue.categories) {
        const category = categories.find(
            item => String(item.id) === condition.category
        )

        for (const question of condition.questions) {
            if (!question.question || !question.answer) {
                issues.push({
                    path,
                    message: `Vul de aanvullende vraag volledig in bij ${category?.name ?? "de categorie"}.`,
                })
            }
        }
    }

    return issues
}

function validateAreaRule(value: unknown, path: number[],): ValidationIssue[] {
    if (!Array.isArray(value) || value.length === 0) {
        return [{
            path,
            message: "Selecteer minimaal één gebied.",
        }]
    }

    if (value.some((area) =>
        !area ||
        typeof area.type !== "string" ||
        typeof area.code !== "string" ||
        !area.type.trim() ||
        !area.code.trim()
    )) {
        return [{
            path,
            message: "Selecteer een geldig gebied.",
        }]
    }

    return []
}

function validateQuestionRule(value: unknown, path: number[],): ValidationIssue[] {
    const questionValue = value as QuestionRuleValue

    if (!questionValue?.question) {
        return [{
            path,
            message: "Selecteer een aanvullende vraag.",
        }]
    }

    if (!questionValue.answer) {
        return [{
            path,
            message: "Selecteer een antwoord.",
        }]
    }

    return []
}

export function getValidationIssuesForPath(issues: ValidationIssue[], path: number[],): ValidationIssue[] {
    return issues.filter(
        (issue) =>
            issue.path.length === path.length &&
            issue.path.every(
                (index, position) => index === path[position]
            )
    )
}

export function collectQueryNodeIds(query: RuleGroupType,): Set<string> {
    const ids = new Set<string>()

    function collect(node: RuleGroupType | RuleType) {
        if (node.id) {
            ids.add(node.id)
        }

        if ("rules" in node) {
            node.rules.forEach(collect)
        }
    }

    collect(query)
    return ids
}

export function getQueryNodeAtPath(query: RuleGroupType, path: number[],): RuleGroupType | RuleType | undefined {
    let node: RuleGroupType | RuleType = query

    for (const index of path) {
        if (!("rules" in node)) {
            return undefined
        }

        const child: RuleGroupType | RuleType | undefined = node.rules[index]
        if (!child) {
            return undefined
        }

        node = child
    }

    return node
}