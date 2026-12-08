import type { RuleGroupType, RuleType } from "react-querybuilder"
import type { Area, Category, Question } from "@/types/domain/reference-data"
import type { RoutingSimulationFormData } from "@/types/routing-simulations"
import type {AreaCondition, CategoryRuleValue, QuestionRuleValue,} from "@/types/forms/create-expression"
import { parseRoutingExpression } from "@/utils/parse-routing-expression"
import { evaluateRoutingExpression } from "@/utils/evaluate-routing-expression"
import { getQuestionsForCategories } from "@/utils/questions"
import { filterAvailableAnswers } from "@/utils/question-dependencies"

const MAX_CANDIDATES = 1000

function emptySimulation(): RoutingSimulationFormData {
    return {
        category: "",
        area: "",
        answers: {},
    }
}

/* Combine two compatible sets of simulation conditions */
function mergeConditions(first: RoutingSimulationFormData, second: RoutingSimulationFormData): RoutingSimulationFormData | null {
    if (
        first.category &&
        second.category &&
        first.category !== second.category
    ) {
        return null
    }

    if (first.area && second.area && first.area !== second.area) {
        return null
    }

    for (const [key, value] of Object.entries(second.answers)) {
        if (
            Object.hasOwn(first.answers, key) &&
            first.answers[key] !== value
        ) {
            return null
        }
    }

    return {
        category: first.category || second.category,
        area: first.area || second.area,
        answers: {
            ...first.answers,
            ...second.answers,
        },
    }
}

/* Generate possible simulation inputs from the stored expression */
export function createSimulationPrefill(
    code: string,
    categories: Category[],
    areas: Area[],
    questions: Question[]
): RoutingSimulationFormData | null {
    try {
        const query = parseRoutingExpression(
            code,
            categories,
            questions
        )

        function collectCandidates(node: RuleGroupType | RuleType): RoutingSimulationFormData[] {
            if ("rules" in node) {
                if (node.combinator === "or") {
                    return node.rules
                        .flatMap(rule => collectCandidates(rule))
                        .slice(0, MAX_CANDIDATES)
                }

                let candidates = [emptySimulation()]

                for (const rule of node.rules) {
                    const options = collectCandidates(rule)
                    const combined: RoutingSimulationFormData[] = []

                    for (const candidate of candidates) {
                        for (const option of options) {
                            const merged = mergeConditions(
                                candidate,
                                option
                            )

                            if (merged) combined.push(merged)

                            if (combined.length >= MAX_CANDIDATES) {
                                break
                            }
                        }

                        if (combined.length >= MAX_CANDIDATES) {
                            break
                        }
                    }

                    candidates = combined
                }

                return candidates
            }

            switch (node.field) {
                case "category": {
                    const value = node.value as CategoryRuleValue

                    return value.categories.flatMap(condition => {
                        const category = categories.find(
                            item => String(item.id) === condition.category
                        )

                        if (!category) return []

                        const answers = Object.fromEntries(
                            condition.questions.map(question => [
                                question.question,
                                question.answer,
                            ])
                        )

                        return [{
                            ...emptySimulation(),
                            category: category.slug,
                            answers,
                        }]
                    })
                }

                case "area": {
                    const value = node.value as AreaCondition[]

                    return value
                        .filter(condition =>
                            areas.some(area =>
                                area.code === condition.code &&
                                area.type.code === condition.type
                            )
                        )
                        .map(condition => ({
                            ...emptySimulation(),
                            area: condition.code,
                        }))
                }

                case "question": {
                    const value = node.value as QuestionRuleValue

                    return [{
                        ...emptySimulation(),
                        answers: {
                            [value.question]: value.answer,
                        },
                    }]
                }

                default:
                    return []
            }
        }

        for (const candidate of collectCandidates(query)) {
            const possibleCategories = candidate.category
                ? [candidate.category]
                : Object.keys(candidate.answers).length > 0
                    ? categories.map(category => category.slug)
                    : [""]

            for (const category of possibleCategories) {
                const relevantQuestions = getQuestionsForCategories(
                    questions,
                    categories,
                    [category]
                )

                const validAnswers = Object.entries(candidate.answers)
                    .every(([key, value]) =>
                        relevantQuestions.some(question =>
                            question.key === key &&
                            question.answers.some(
                                answer => answer.value === value
                            )
                        )
                    )

                if (!validAnswers) continue

                const simulation = {
                    ...candidate,
                    category,
                    answers: filterAvailableAnswers(
                        relevantQuestions,
                        candidate.answers
                    ),
                }

                if (evaluateRoutingExpression(code, {
                    simulation,
                    categories,
                    questions,
                })) {
                    return simulation
                }
            }
        }

        return null
    } catch {
        return null
    }
}