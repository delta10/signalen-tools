export type ConditionsFormValue = {
    combinator: string
    rules: unknown[]
}

export type CategoryCondition = {
    category: string
    question: string
    answer: string
}

export type CategoryRuleValue = {
    categories: CategoryCondition[]
}

export type AreaCondition = {
    type: string
    code: string
}

export type QuestionRuleValue = {
    question: string
    answer: string
}

export type RoutingExpressionFormData = {
    name: string
    order: number
    isActive: boolean
    department: string
    inputMode: "visual" | "manual"
    manualCode: string
    user: string
    conditions: ConditionsFormValue
}
